from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://user:password@localhost:5432/product_intelligence"
    REDIS_URL: str = "redis://localhost:6379"

    # JWT
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Google AI (Gemini)
    GOOGLE_API_KEY: str = ""

    # App
    APP_NAME: str = "Product Intelligence Engine"
    DEBUG: bool = False
    CORS_ORIGINS: str = "http://localhost:3000,http://localhost:3001"

    # Embedding model
    EMBEDDING_MODEL: str = "all-mpnet-base-v2"
    EMBEDDING_DIM: int = 768

    # Clustering
    HDBSCAN_MIN_CLUSTER_SIZE: int = 3
    HDBSCAN_MIN_SAMPLES: int = 2

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
