import asyncio
import logging
import signal
import sys
import time
from typing import Dict

from slack_bolt.async_app import AsyncApp
from slack_bolt.adapter.socket_mode.async_handler import AsyncSocketModeHandler
from .config import settings
from .confluence_client import ConfluenceKnowledgeBase
from .channel_agent import ChannelAgent
from .master_agent import MasterOrchestratorAgent

# Configure Structured Logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s"
)
logger = logging.getLogger("SlackAutomationArchitectMain")


async def main():
    """
    Production Multi-Agent Initialization Entrypoint.
    1. Instantiates Confluence Knowledge Base Client.
    2. Instantiates AsyncIO Queue and Master Orchestrator Agent.
    3. Dynamically registers Channel Agents for configured Slack channels.
    4. Boots Slack Bolt Async App in Socket Mode.
    5. Manages graceful shutdown signal handling.
    """
    logger.info("==========================================================================")
    logger.info("⚡ Starting Slack Multi-Agent Incident Automation Architect System")
    logger.info(f"Environment: {settings.ENVIRONMENT} | Log Level: {settings.LOG_LEVEL}")
    logger.info("==========================================================================")

    # 1. Initialize Confluence & Rovo Context Engine
    knowledge_base = ConfluenceKnowledgeBase()
    logger.info(f"Initialized Confluence Knowledge Base for domain: {settings.ATLASSIAN_DOMAIN}")

    # 2. Async Communication Queue between Channel Agents -> Master Orchestrator
    alert_queue: asyncio.Queue = asyncio.Queue(maxsize=100)

    # 3. Initialize Slack Async App & Master Orchestrator
    bot_token = settings.SLACK_BOT_TOKEN.get_secret_value()
    app_token = settings.SLACK_APP_TOKEN.get_secret_value()

    # Initialize Async Slack Bolt App
    app = AsyncApp(token=bot_token if bot_token != "xoxb-dummy-slack-bot-token" else "xoxb-placeholder")
    
    # Initialize Master Orchestrator Agent
    master_agent = MasterOrchestratorAgent(
        alert_queue=alert_queue,
        slack_client=app.client if bot_token != "xoxb-dummy-slack-bot-token" else None
    )

    # Start Master Orchestrator Task in background
    master_task = asyncio.create_task(master_agent.start())

    # 4. Instantiate Channel Agents dynamically per monitored channel
    channel_agents: Dict[str, ChannelAgent] = {}

    for channel_id, domain in settings.MONITORED_CHANNELS.items():
        channel_name = f"#alerts-{domain}"
        agent = ChannelAgent(
            channel_id=channel_id,
            channel_name=channel_name,
            domain=domain,
            knowledge_base=knowledge_base
        )
        channel_agents[channel_id] = agent
        logger.info(f"Registered Worker Agent for Channel: {channel_name} [{channel_id}] -> Domain: {domain}")

    # 5. Register Generic Slack Message Event Listener for Monitored Channels
    @app.event("message")
    async def handle_slack_alert_message(event, say, logger_bolt):
        """Slack Event handler triggered when bot receives message in monitored channels."""
        channel_id = event.get("channel")
        text = event.get("text", "")
        bot_id = event.get("bot_id") or event.get("user")
        ts = event.get("ts", str(time.time()))

        # Check if message is from a monitored channel
        if channel_id in channel_agents:
            agent = channel_agents[channel_id]
            alert_id = f"ALT-{ts.replace('.', '')[-6:]}"
            logger.info(f"Received raw message in {agent.channel_name} from sender {bot_id}")

            # Process alert asynchronously in channel worker agent
            evaluation = await agent.process_alert(
                alert_id=alert_id,
                raw_text=text,
                event_time=ts
            )

            # Put evaluation payload onto Master Queue
            await alert_queue.put(evaluation)

    # 6. Graceful Shutdown Handler
    loop = asyncio.get_running_loop()
    stop_event = asyncio.Event()

    def signal_handler():
        logger.info("Shutdown signal received. Initiating graceful termination...")
        stop_event.set()

    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, signal_handler)
        except NotImplementedError:
            # Signal handling on Windows / non-main threads
            pass

    # 7. Start Socket Mode Handler or Simulation Mode
    if app_token != "xapp-dummy-slack-app-token" and "xapp-" in app_token:
        logger.info("Connecting to Slack via Socket Mode (AsyncSocketModeHandler)...")
        handler = AsyncSocketModeHandler(app, app_token)
        
        handler_task = asyncio.create_task(handler.start_async())
        await stop_event.wait()
        
        logger.info("Stopping Slack Socket Mode handler...")
        await handler.close_async()
    else:
        logger.warning(
            "⚠️ No real SLACK_APP_TOKEN provided (using dummy tokens). Running in SIMULATION MODE. "
            "System is ready to accept alerts via REST API / Simulator Dashboard."
        )
        await stop_event.wait()

    # Clean shutdown
    await master_agent.stop()
    await master_task
    logger.info("Shutdown complete. All agent tasks terminated cleanly.")


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Application interrupted by user.")
