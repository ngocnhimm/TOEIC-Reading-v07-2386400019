from pathlib import Path
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ROOT / ".env",
        extra="ignore"
    )

    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "TOEIC Reading v07"
    FRONTEND_HOST: str = "http://localhost:5173"

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    SECRET_KEY: str

    SQL_HOST: str = "127.0.0.1"
    SQL_PORT: int = 14331
    SQL_DATABASE: str = "TOEIC_2386400019"
    SQL_USER: str = "sa"
    SQL_PASSWORD: SecretStr


settings = Settings()