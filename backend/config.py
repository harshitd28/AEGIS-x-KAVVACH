"""AEGIS configuration loaded from environment."""
from pathlib import Path
from pydantic_settings import BaseSettings


# Claude model ID when using Anthropic-only (Claude 3 Sonnet)
DEFAULT_CLAUDE_MODEL = "claude-3-sonnet-20240229"


class Settings(BaseSettings):
    """Settings loaded from .env file."""

    openai_api_key: str = ""
    anthropic_api_key: str = ""
    gemini_api_key: str = ""
    target_llm_base_url: str = "https://api.openai.com/v1"
    default_model: str = "gpt-4o-mini"
    port: int = 8000
    frontend_url: str = "http://localhost:3000"

    class Config:
        # Always load .env from the backend package directory,
        # regardless of current working directory when the server starts.
        env_file = str(Path(__file__).resolve().parent / ".env")
        env_file_encoding = "utf-8"
        extra = "ignore"

    @property
    def effective_default_model(self) -> str:
        """Pick a sensible default model based on which provider keys exist."""
        has_openai = bool((self.openai_api_key or "").strip())
        has_anthropic = bool((self.anthropic_api_key or "").strip())
        has_gemini = bool((self.gemini_api_key or "").strip())

        # Prefer Claude when only Anthropic is configured
        if not has_openai and has_anthropic and not has_gemini:
            return DEFAULT_CLAUDE_MODEL

        # Prefer Gemini when only Gemini is configured
        if not has_openai and not has_anthropic and has_gemini:
            return "gemini-flash-latest"

        return self.default_model or "gpt-4o-mini"


settings = Settings()
