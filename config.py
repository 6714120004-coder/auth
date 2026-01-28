"""
Application configuration settings.
Loads environment variables with sensible defaults.
"""
import os
import json
from dotenv import load_dotenv

load_dotenv()


class Settings:
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production")
    ALGORITHM: str = os.getenv("ALGORITHM", "HS256")

    # Token expiration
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15"))
    REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))

    # Database - default to file-based SQLite for persistent storage
    # For testing, set DATABASE_URL=sqlite+aiosqlite:///:memory:
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./auth.db")

    # CORS
    CORS_ORIGINS: list = json.loads(
        os.getenv("CORS_ORIGINS", '["http://localhost:3000","http://localhost:5173"]')
    )

    # Rate limiting
    RATE_LIMIT_PER_MINUTE: int = int(os.getenv("RATE_LIMIT_PER_MINUTE", "5"))

    # Password requirements
    MIN_PASSWORD_LENGTH: int = 8


settings = Settings()
