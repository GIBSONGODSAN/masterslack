import os
from typing import List, Dict
from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Production Application Configuration using Pydantic Settings.
    Reads environment variables with type coercion and validation.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Environment
    ENVIRONMENT: str = Field(default="production", description="Runtime environment: development, staging, production")
    LOG_LEVEL: str = Field(default="INFO", description="Logging level: DEBUG, INFO, WARNING, ERROR")

    # Slack Configuration
    SLACK_BOT_TOKEN: SecretStr = Field(..., description="Slack Bot User OAuth Token (xoxb-...)")
    SLACK_APP_TOKEN: SecretStr = Field(..., description="Slack App-Level Token for Socket Mode (xapp-...)")
    SLACK_ONCALL_CHANNEL: str = Field(default="#shift-engineer-oncall", description="Channel for escalated Shift Engineer briefings")
    
    # Monitored Slack Channels -> Domain mapping
    MONITORED_CHANNELS: Dict[str, str] = Field(
        default={
            "C0801DB_ALERTS": "database",      # #alerts-database
            "C0802K8S_ALERTS": "kubernetes",   # #alerts-k8s
            "C0803PAY_ALERTS": "payment",      # #alerts-payment
            "C0804AUTH_ALERTS": "auth",        # #alerts-auth
        },
        description="Slack Channel IDs mapped to operational domains"
    )

    # Atlassian Confluence & Rovo Configuration
    ATLASSIAN_DOMAIN: str = Field(default="company.atlassian.net", description="Atlassian Cloud Domain")
    ATLASSIAN_USER_EMAIL: str = Field(default="shift-ops@company.com", description="Service Account email for Atlassian API")
    ATLASSIAN_API_TOKEN: SecretStr = Field(default=SecretStr("mock-atlassian-token"), description="API Token for Atlassian Confluence/Rovo")
    ATLASSIAN_SPACE_KEYS: List[str] = Field(default=["OPS", "INC", "RUNBOOKS"], description="Confluence Space Keys to search")

    # Cache & Rate Limiting Settings
    CONFLUENCE_CACHE_TTL_SECONDS: int = Field(default=900, description="In-memory runbook cache TTL in seconds (15 mins)")
    CONFLUENCE_CACHE_MAX_SIZE: int = Field(default=500, description="Max entries in LRU cache")
    CONFLUENCE_TIMEOUT_SECONDS: float = Field(default=10.0, description="Timeout for Confluence HTTP requests")
    CONFLUENCE_MAX_RETRIES: int = Field(default=3, description="Max retries on HTTP 429/5xx errors")

    # Deduplication & Correlation Window
    CORRELATION_WINDOW_SECONDS: int = Field(default=180, description="Time window in seconds to correlate cascading alerts")
    
    # AI Engine Model Config
    GEMINI_API_KEY: SecretStr = Field(default=SecretStr(""), description="Gemini API key for agent evaluation")
    MODEL_NAME: str = Field(default="gemini-3.6-flash", description="LLM model used for agent evaluations")


# Global Settings Instance
settings = Settings(
    SLACK_BOT_TOKEN=SecretStr(os.getenv("SLACK_BOT_TOKEN", "xoxb-dummy-slack-bot-token")),
    SLACK_APP_TOKEN=SecretStr(os.getenv("SLACK_APP_TOKEN", "xapp-dummy-slack-app-token")),
    GEMINI_API_KEY=SecretStr(os.getenv("GEMINI_API_KEY", ""))
)
