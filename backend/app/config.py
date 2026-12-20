from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """App settings, read from environment variables or backend/.env."""

    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    database_url: str = "postgresql+psycopg://campus:campus@localhost:5432/campus"
    test_database_url: str = "postgresql+psycopg://campus:campus@localhost:5432/campus_test"
    cors_origins: str = "http://localhost:5173"
    demo_otp: str = "1234"  # simulated college-email verification code


@lru_cache
def get_settings() -> Settings:
    return Settings()
