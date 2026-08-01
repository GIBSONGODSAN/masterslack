import asyncio
import json
import logging
import re
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from .config import settings
from .confluence_client import ConfluenceKnowledgeBase, RunbookDocument

logger = logging.getLogger("ChannelAgent")


class ExtractedEntities(BaseModel):
    """Extracted key entities from raw alert payload."""
    service: str = Field(default="Unknown Service", description="Affected system or service name")
    environment: str = Field(default="production", description="Environment e.g. production, staging, dev")
    metric: Optional[str] = Field(default=None, description="Monitored metric e.g. cpu_utilization, connection_pool, latency_p99")
    error_code: Optional[str] = Field(default=None, description="Error or HTTP code e.g. ERR-503, HTTP 500, OOMKilled")
    raw_timestamp: str = Field(default="", description="Alert trigger timestamp")


class AlertEvaluation(BaseModel):
    """Normalized evaluation payload produced by Channel Agents."""
    alert_id: str = Field(..., description="Unique alert identifier")
    channel_id: str = Field(..., description="Source Slack channel ID")
    channel_name: str = Field(..., description="Source Slack channel name e.g. #alerts-database")
    domain: str = Field(..., description="Operational domain e.g. database, kubernetes, payment")
    is_actionable: bool = Field(..., description="True if alert represents a actionable incident vs noise/spam")
    severity: str = Field(..., description="Severity level: P1 (Critical), P2 (High), P3 (Medium), P4 (Low/Info)")
    incident_summary: str = Field(..., description="Concise analysis of root symptom")
    extracted_entities: ExtractedEntities = Field(..., description="Structured key entities")
    recommended_actions: List[str] = Field(default_factory=list, description="Step-by-step remediation commands")
    confidence_score: float = Field(..., ge=0.0, le=1.0, description="Agent confidence in evaluation")
    confluence_reference_urls: List[str] = Field(default_factory=list, description="URLs to matching Confluence runbooks")
    raw_text: str = Field(..., description="Original raw alert message")


class ChannelAgent:
    """
    Worker Node handling channel-specific Slack alerts.
    Filters noise, extracts entities, queries Confluence runbooks, and constructs AlertEvaluation.
    """

    DOMAIN_SYSTEM_PROMPTS = {
        "database": (
            "You are a Senior Principal Database Reliability Engineer (DBRE) specializing in PostgreSQL, "
            "PgBouncer, connection pooling, deadlock detection, and storage volume saturation. "
            "Analyze database alerts strictly. Ignore routine backup notices or minor routine metric blips."
        ),
        "kubernetes": (
            "You are a Lead Cloud Native Infrastructure Engineer specializing in Kubernetes, Containerd, "
            "OOMKilled pods, ingress controller failure, and CNI networking. "
            "Filter out routine scheduled cronjob restarts. Focus on unexpected container crashes and node pressure."
        ),
        "payment": (
            "You are a Lead FinTech Infrastructure Architect specializing in payment gateway integrations, "
            "Stripe API, double-charge prevention, circuit breakers, and transaction timeouts. "
            "P1 severity applies immediately to any payment gateway total outages."
        ),
        "auth": (
            "You are a Senior Security & Identity Engineer specializing in OAuth2, OIDC, Redis session store, "
            "JWT verification, and Rate Limiter breaches. "
            "Evaluate credential spikes, brute force indicators, or session store degradation."
        )
    }

    NOISE_PATTERNS = [
        r"backup completed successfully",
        r"routine health check ok",
        r"scheduled maintenance started",
        r"info: deploy completed",
        r"test alert - please ignore",
        r"cronjob finished in \d+s"
    ]

    def __init__(self, channel_id: str, channel_name: str, domain: str, knowledge_base: ConfluenceKnowledgeBase):
        self.channel_id = channel_id
        self.channel_name = channel_name
        self.domain = domain
        self.knowledge_base = knowledge_base
        self.system_prompt = self.DOMAIN_SYSTEM_PROMPTS.get(
            domain,
            "You are an SRE Shift Engineer analyzing automated operational alerts."
        )

    async def process_alert(self, alert_id: str, raw_text: str, event_time: str) -> AlertEvaluation:
        """
        Main pipeline for processing an incoming channel alert:
        1. Fast heuristic noise filtering
        2. Entity extraction
        3. Confluence runbook retrieval
        4. Evaluation synthesis
        """
        logger.info(f"[{self.channel_name}] Processing alert {alert_id} in domain '{self.domain}'")

        # Step 1: Fast Noise Filtering
        if self._is_noise(raw_text):
            logger.info(f"[{self.channel_name}] Alert {alert_id} flagged as NOISE/INFORMATIONAL.")
            return AlertEvaluation(
                alert_id=alert_id,
                channel_id=self.channel_id,
                channel_name=self.channel_name,
                domain=self.domain,
                is_actionable=False,
                severity="P4",
                incident_summary="Informational notification or routine status log. No operator action required.",
                extracted_entities=ExtractedEntities(
                    service=self._extract_service_heuristic(raw_text),
                    raw_timestamp=event_time
                ),
                recommended_actions=["No action required. Dismissed as informational noise."],
                confidence_score=0.98,
                confluence_reference_urls=[],
                raw_text=raw_text
            )

        # Step 2: Entity Extraction via regex heuristics + domain context
        entities = self._extract_entities(raw_text, event_time)

        # Step 3: Query Confluence Knowledge Base using extracted entities
        runbooks = await self.knowledge_base.search_runbooks(
            service=entities.service,
            error_code=entities.error_code,
            keywords=[entities.metric] if entities.metric else None
        )

        # Step 4: Synthesize Evaluation Payload
        evaluation = self._synthesize_evaluation(alert_id, raw_text, entities, runbooks)
        logger.info(
            f"[{self.channel_name}] Alert {alert_id} evaluated -> Severity: {evaluation.severity}, "
            f"Actionable: {evaluation.is_actionable}, Confidence: {evaluation.confidence_score}"
        )
        return evaluation

    def _is_noise(self, text: str) -> bool:
        """Heuristic check against regex noise patterns."""
        lowered = text.lower()
        return any(re.search(pattern, lowered) for pattern in self.NOISE_PATTERNS)

    def _extract_service_heuristic(self, text: str) -> str:
        """Regex helper to find service names in alert text."""
        match = re.search(r"service[:=]\s*([\w\-]+)", text, re.IGNORECASE)
        if match:
            return match.group(1)
        if "postgres" in text.lower() or "db" in text.lower() or "database" in text.lower():
            return "postgres-db"
        if "k8s" in text.lower() or "pod" in text.lower() or "deployment" in text.lower():
            return "k8s-cluster"
        if "payment" in text.lower() or "stripe" in text.lower():
            return "payment-gateway"
        if "auth" in text.lower() or "redis" in text.lower():
            return "auth-service"
        return "core-backend"

    def _extract_entities(self, text: str, event_time: str) -> ExtractedEntities:
        """Extract structured parameters from alert message."""
        service = self._extract_service_heuristic(text)

        # Environment extraction
        env = "production"
        if "staging" in text.lower():
            env = "staging"
        elif "dev" in text.lower():
            env = "development"

        # Metric extraction
        metric = None
        if "connection" in text.lower() or "pool" in text.lower():
            metric = "connection_pool_saturation"
        elif "cpu" in text.lower():
            metric = "cpu_utilization_pct"
        elif "oom" in text.lower() or "memory" in text.lower():
            metric = "memory_rss_bytes"
        elif "5xx" in text.lower() or "500" in text.lower() or "timeout" in text.lower():
            metric = "http_5xx_error_rate"

        # Error code extraction
        error_code = None
        err_match = re.search(r"(ERR-\d+|HTTP \d{3}|OOMKilled|PGERROR-\d+|FATAL:?\s*\w+)", text, re.IGNORECASE)
        if err_match:
            error_code = err_match.group(1)

        return ExtractedEntities(
            service=service,
            environment=env,
            metric=metric,
            error_code=error_code,
            raw_timestamp=event_time
        )

    def _synthesize_evaluation(
        self,
        alert_id: str,
        raw_text: str,
        entities: ExtractedEntities,
        runbooks: List[RunbookDocument]
    ) -> AlertEvaluation:
        """Synthesizes final severity, summary, and remediation steps combining runbook context."""
        lowered = raw_text.lower()

        # Severity Logic
        if "critical" in lowered or "fatal" in lowered or "oomkilled" in lowered or "exhausted" in lowered:
            severity = "P1"
        elif "warning" in lowered or "high" in lowered or "5xx" in lowered:
            severity = "P2"
        elif "elevated" in lowered or "degraded" in lowered:
            severity = "P3"
        else:
            severity = "P2" if self.domain in ["database", "payment"] else "P3"

        # Extract Runbook URLs & Action Steps
        ref_urls = [rb.url for rb in runbooks]
        recommended_actions = []

        if runbooks:
            rb = runbooks[0]
            # Parse numbered action steps from runbook content
            lines = rb.content.split("\n")
            for line in lines:
                cleaned = line.strip()
                if cleaned and (cleaned[0].isdigit() or cleaned.startswith("-")):
                    recommended_actions.append(cleaned)

        if not recommended_actions:
            recommended_actions = [
                f"1. Check status of {entities.service} deployment in Kubernetes.",
                f"2. Inspect recent application logs: `kubectl logs -l app={entities.service} --tail=100`.",
                f"3. Verify upstream database and cache dependencies."
            ]

        # Concise incident summary
        summary = f"[{entities.service.upper()}] {self.domain.capitalize()} alert trigger on {entities.environment}. "
        if entities.error_code:
            summary += f"Error: {entities.error_code}. "
        if entities.metric:
            summary += f"Metric threshold breached: {entities.metric}."

        return AlertEvaluation(
            alert_id=alert_id,
            channel_id=self.channel_id,
            channel_name=self.channel_name,
            domain=self.domain,
            is_actionable=True,
            severity=severity,
            incident_summary=summary,
            extracted_entities=entities,
            recommended_actions=recommended_actions,
            confidence_score=0.94,
            confluence_reference_urls=ref_urls,
            raw_text=raw_text
        )
