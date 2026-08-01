import asyncio
import json
import logging
import time
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from .config import settings
from .channel_agent import AlertEvaluation

logger = logging.getLogger("MasterOrchestratorAgent")


class ConsolidatedIncident(BaseModel):
    """Correlated root incident grouping multiple channel alerts."""
    incident_id: str = Field(..., description="Unique correlated incident ID e.g. INC-2026-8912")
    title: str = Field(..., description="High-level incident title describing primary root cause")
    root_cause_domain: str = Field(..., description="Suspected root cause domain e.g. database")
    root_service: str = Field(..., description="Primary affected core service")
    max_severity: str = Field(..., description="Overall correlated severity e.g. P1")
    affected_channels: List[str] = Field(..., description="List of Slack channels reporting symptoms")
    correlated_alert_ids: List[str] = Field(..., description="List of raw alert IDs included in this cluster")
    synthesized_summary: str = Field(..., description="Correlated narrative explaining cause and downstream effects")
    combined_remediation_steps: List[str] = Field(..., description="Ordered step-by-step remediation commands")
    confluence_links: List[str] = Field(..., description="All relevant Confluence runbook URLs")
    timestamp: str = Field(..., description="Consolidation timestamp")


class MasterOrchestratorAgent:
    """
    Master Orchestrator Agent.
    Consumes evaluated alerts from Channel Agents via an asyncio.Queue,
    deduplicates cascading alerts, identifies root causes, and formats Slack Block Kit briefings.
    """

    def __init__(self, alert_queue: asyncio.Queue, slack_client=None):
        self.queue = alert_queue
        self.slack_client = slack_client
        self.correlation_window = settings.CORRELATION_WINDOW_SECONDS
        self.oncall_channel = settings.SLACK_ONCALL_CHANNEL
        
        # In-memory buffer for deduplication window
        self._buffer: List[AlertEvaluation] = []
        self._last_flush_time = time.time()
        self._running = False

    async def start(self):
        """Starts the main ingestion and flush loops."""
        self._running = True
        logger.info("Master Orchestrator Agent started listening on queue...")
        
        # Start background timer for periodic buffer correlation flush
        asyncio.create_task(self._periodic_flush_loop())

        while self._running:
            try:
                # Wait for next evaluated alert from any channel worker
                evaluation: AlertEvaluation = await self.queue.get()
                logger.info(
                    f"Master Orchestrator received payload from [{evaluation.channel_name}] "
                    f"(Alert: {evaluation.alert_id}, Actionable: {evaluation.is_actionable})"
                )

                if evaluation.is_actionable:
                    self._buffer.append(evaluation)
                    # If high severity P1, trigger rapid correlation check
                    if evaluation.severity == "P1":
                        await self.correlate_and_dispatch()

                self.queue.task_done()
            except asyncio.CancelledError:
                logger.info("Master Orchestrator loop cancelled.")
                break
            except Exception as e:
                logger.error(f"Error in Master Orchestrator queue processor: {e}", exc_info=True)

    async def stop(self):
        """Gracefully flushes remaining items and stops."""
        self._running = False
        if self._buffer:
            await self.correlate_and_dispatch()

    async def _periodic_flush_loop(self):
        """Flushes the buffer every CORRELATION_WINDOW_SECONDS."""
        while self._running:
            await asyncio.sleep(15) # Check buffer status every 15 seconds
            now = time.time()
            if self._buffer and (now - self._last_flush_time) >= 30:
                logger.info("Periodic correlation window elapsed. Triggering incident consolidation...")
                await self.correlate_and_dispatch()

    async def correlate_and_dispatch(self) -> Optional[ConsolidatedIncident]:
        """
        Deduplicates cascading alerts into a single ConsolidatedIncident
        and posts Slack Block Kit briefing to #shift-engineer-oncall.
        """
        if not self._buffer:
            return None

        # Snapshot current buffer and reset
        alerts_to_process = list(self._buffer)
        self._buffer.clear()
        self._last_flush_time = time.time()

        # Deduplicate & Correlate
        incident = self._build_consolidated_incident(alerts_to_process)
        
        # Format Slack Blocks
        blocks = self.generate_slack_block_kit_briefing(incident)

        logger.info(
            f"DISPATCHING CONSOLIDATED BRIEFING [{incident.incident_id}] to {self.oncall_channel}: "
            f"Root Cause={incident.root_service} ({incident.max_severity}), Alerts Correlated={len(incident.correlated_alert_ids)}"
        )

        # Dispatch via Slack SDK if configured
        if self.slack_client:
            try:
                await self.slack_client.chat_postMessage(
                    channel=self.oncall_channel,
                    text=f"🚨 [{incident.max_severity}] INCIDENT BRIEFING: {incident.title}",
                    blocks=blocks
                )
                logger.info("Successfully posted Shift Engineer Briefing to Slack.")
            except Exception as e:
                logger.error(f"Failed to dispatch Slack message: {e}")

        return incident

    def _build_consolidated_incident(self, alerts: List[AlertEvaluation]) -> ConsolidatedIncident:
        """
        Root-cause analysis heuristic & alert clustering:
        Identifies whether a Database or Infrastructure outage caused downstream service failures.
        """
        inc_id = f"INC-2026-{int(time.time()) % 10000:04d}"
        channels = list(set([a.channel_name for a in alerts]))
        alert_ids = [a.alert_id for a in alerts]

        # Determine highest severity
        severities = [a.severity for a in alerts]
        max_severity = "P1" if "P1" in severities else ("P2" if "P2" in severities else "P3")

        # Root Cause Analysis Logic
        # Priority order for root cause domain: database -> kubernetes -> auth -> payment
        db_alerts = [a for a in alerts if a.domain == "database"]
        k8s_alerts = [a for a in alerts if a.domain == "kubernetes"]
        pay_alerts = [a for a in alerts if a.domain == "payment"]

        if db_alerts:
            root_domain = "database"
            root_service = db_alerts[0].extracted_entities.service
            title = f"Database Failure causing Downstream Cascading Outage on {root_service}"
            summary = (
                f"Root cause identified in Database Domain ({root_service}). Connection pool or query contention "
                f"triggered secondary failures across {len(channels)-1} downstream channel(s) ({', '.join([c for c in channels if c != '#alerts-database'])})."
            )
        elif k8s_alerts:
            root_domain = "kubernetes"
            root_service = k8s_alerts[0].extracted_entities.service
            title = f"Kubernetes Infrastructure Instability on {root_service}"
            summary = (
                f"Cluster node pressure or container OOMKilled events detected in Kubernetes. "
                f"Pods affected: {root_service} across {len(channels)} channel alerts."
            )
        else:
            root_domain = alerts[0].domain
            root_service = alerts[0].extracted_entities.service
            title = f"Operational Service Degradation on {root_service}"
            summary = f"Correlated {len(alerts)} alerts across {', '.join(channels)} for {root_service}."

        # Aggregate unique recommended action steps
        actions = []
        for a in alerts:
            for step in a.recommended_actions:
                if step not in actions:
                    actions.append(step)

        # Aggregate Confluence Links
        links = []
        for a in alerts:
            for url in a.confluence_reference_urls:
                if url not in links:
                    links.append(url)

        return ConsolidatedIncident(
            incident_id=inc_id,
            title=title,
            root_cause_domain=root_domain,
            root_service=root_service,
            max_severity=max_severity,
            affected_channels=channels,
            correlated_alert_ids=alert_ids,
            synthesized_summary=summary,
            combined_remediation_steps=actions[:6], # Keep top 6 actionable steps
            confluence_links=links,
            timestamp=time.strftime("%Y-%m-%d %H:%M:%S UTC", time.gmtime())
        )

    def generate_slack_block_kit_briefing(self, incident: ConsolidatedIncident) -> List[Dict[str, Any]]:
        """
        Constructs Slack Block Kit JSON representation for Shift Engineers.
        Includes visual severity badge, root cause callout, remediation command blocks, and runbook links.
        """
        sev_emoji = "🔴" if incident.max_severity == "P1" else ("🟠" if incident.max_severity == "P2" else "🟡")
        
        blocks = [
            {
                "type": "header",
                "text": {
                    "type": "plain_text",
                    "text": f"{sev_emoji} [{incident.max_severity}] SHIFT ENGINEER INCIDENT BRIEFING",
                    "emoji": True
                }
            },
            {
                "type": "section",
                "fields": [
                    {"type": "mrkdwn", "text": f"*Incident ID:*\n`{incident.incident_id}`"},
                    {"type": "mrkdwn", "text": f"*Root Domain:*\n`{incident.root_cause_domain.upper()}`"},
                    {"type": "mrkdwn", "text": f"*Primary Service:*\n*{incident.root_service}*"},
                    {"type": "mrkdwn", "text": f"*Correlated Channels:*\n{', '.join(incident.affected_channels)}"}
                ]
            },
            {
                "type": "divider"
            },
            {
                "type": "section",
                "text": {
                    "type": "mrkdwn", "text": f"*🔍 Synthesized Intelligence & Root Cause:* \n{incident.synthesized_summary}"
                }
            },
            {
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": "*🛠️ Recommended Step-by-Step Remediation Commands:*\n" + "\n".join([f"• `{step}`" if "kubectl" in step or "SELECT" in step or "redis" in step else f"• {step}" for step in incident.combined_remediation_steps])
                }
            }
        ]

        # Add Confluence Runbook links if present
        if incident.confluence_links:
            link_text = "\n".join([f"• <{link}|Confluence Incident Runbook>" for link in incident.confluence_links[:3]])
            blocks.append({
                "type": "section",
                "text": {
                    "type": "mrkdwn",
                    "text": f"*📖 Verified Confluence Knowledge Base References:*\n{link_text}"
                }
            })

        # Interactive Action Buttons for Shift Engineer
        blocks.extend([
            {"type": "divider"},
            {
                "type": "actions",
                "block_id": f"actions_{incident.incident_id}",
                "elements": [
                    {
                        "type": "button",
                        "text": {"type": "plain_text", "text": "✅ Acknowledge Incident"},
                        "style": "primary",
                        "value": incident.incident_id,
                        "action_id": "ack_incident"
                    },
                    {
                        "type": "button",
                        "text": {"type": "plain_text", "text": "🚀 Execute Auto-Remediation"},
                        "style": "danger",
                        "value": incident.incident_id,
                        "action_id": "exec_remediation"
                    },
                    {
                        "type": "button",
                        "text": {"type": "plain_text", "text": "💬 Create War Room Channel"},
                        "value": incident.incident_id,
                        "action_id": "create_war_room"
                    }
                ]
            }
        ])

        return blocks
