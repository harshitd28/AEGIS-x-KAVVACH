"""AEGIS configuration loaded from environment."""
from pydantic_settings import BaseSettings


# Claude model ID when using Anthropic-only (common model name)
DEFAULT_CLAUDE_MODEL = "claude-sonnet-4-20250514"


class Settings(BaseSettings):
    """Settings loaded from .env file."""

    openai_api_key: str = ""
    anthropic_api_key: str = ""
    target_llm_base_url: str = "https://api.openai.com/v1"
    default_model: str = "gpt-4o-mini"
    port: int = 8000
    frontend_url: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

    @property
    def effective_default_model(self) -> str:
        """Use Claude as default when only Anthropic key is set."""
        has_openai = bool((self.openai_api_key or "").strip())
        has_anthropic = bool((self.anthropic_api_key or "").strip())
        if not has_openai and has_anthropic:
            return DEFAULT_CLAUDE_MODEL
        return self.default_model or "gpt-4o-mini"


settings = Settings()
