from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables.

    All OpenAI model names are intentionally configurable here and NEVER
    hardcoded in business logic (TZ section 5.1 & 12).
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "English for Medical Students"
    APP_ENV: str = "development"
    API_V1_PREFIX: str = "/api/v1"
    SECRET_KEY: str = "dev-only-secret-key-change-in-production-min-32-chars"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    CORS_ORIGINS: str = "http://localhost:3000"

    # Database & Redis
    DATABASE_URL: str = "sqlite+aiosqlite:///./efms_dev.db"
    REDIS_URL: str = "redis://localhost:6379/0"

    # Storage & audio privacy (TZ section 8)
    S3_ENDPOINT_URL: str = "http://localhost:9000"
    S3_BUCKET_NAME: str = "efms-media"
    AUDIO_RETENTION_DAYS: int = 30
    STORE_AUDIO_BY_DEFAULT: bool = False

    # AI Gateway configuration (TZ section 5.1)
    AI_PROVIDER_MODE: Literal["mock", "openai"] = "mock"
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    AI_REQUEST_TIMEOUT_SECONDS: int = 45
    AI_MAX_RETRIES: int = 3

    AI_MODEL_FAST: str = "gpt-6-luna"
    AI_MODEL_QUALITY: str = "gpt-6.1-sol"
    AI_MODEL_FALLBACK: str = "gpt-6-luna"
    AI_MODEL_VOICE: str = "gpt-live-1.2"
    AI_MODEL_TRANSCRIBE: str = "gpt-transcribe"
    AI_MODEL_LIVE_TRANSCRIBE: str = "gpt-live-transcribe"
    AI_MODEL_MODERATION: str = "omni-moderation-latest"
    AI_MODEL_EMBEDDINGS: str = "text-embedding-3-small"

    # Limits & cost controls (TZ section 9.2)
    DAILY_TOKEN_LIMIT_PER_STUDENT: int = 50_000
    MONTHLY_TOKEN_LIMIT_PER_STUDENT: int = 400_000
    MONTHLY_VOICE_MINUTES_PER_STUDENT: int = 60
    MONTHLY_PROJECT_BUDGET_USD: float = 2330.0
    COST_ALERT_THRESHOLD_PERCENT: float = 80.0

    PRICE_VOICE_PER_MINUTE_USD: float = 0.05
    PRICE_FAST_INPUT_PER_1M_USD: float = 0.20
    PRICE_FAST_OUTPUT_PER_1M_USD: float = 0.20
    PRICE_QUALITY_INPUT_PER_1M_USD: float = 3.00
    PRICE_QUALITY_OUTPUT_PER_1M_USD: float = 6.67

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def effective_ai_mode(self) -> Literal["mock", "openai"]:
        """Never crash if openai mode is selected without an API key."""
        if self.AI_PROVIDER_MODE == "openai" and self.OPENAI_API_KEY.strip():
            return "openai"
        return "mock"

    def estimate_text_cost_usd(
        self, model: str, input_tokens: int, output_tokens: int
    ) -> float:
        if model == self.AI_MODEL_QUALITY:
            return (
                input_tokens * self.PRICE_QUALITY_INPUT_PER_1M_USD
                + output_tokens * self.PRICE_QUALITY_OUTPUT_PER_1M_USD
            ) / 1_000_000
        return (
            input_tokens * self.PRICE_FAST_INPUT_PER_1M_USD
            + output_tokens * self.PRICE_FAST_OUTPUT_PER_1M_USD
        ) / 1_000_000


@lru_cache
def get_settings() -> Settings:
    return Settings()
