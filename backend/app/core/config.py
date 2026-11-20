from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    mongo_uri: str
    mongo_db: str = "cloud_storage"
    cloudinary_cloud_name: str
    cloudinary_api_key: str
    cloudinary_api_secret: str
    firebase_credentials_path: str = "firebase-service-account.json"
    cors_origins: str = "http://localhost:5173"
    max_file_size_mb: int = 10
    user_quota_mb: int = 100
    signed_url_ttl_seconds: int = 300

    @property
    def max_file_size(self) -> int:
        return self.max_file_size_mb * 1024 * 1024

    @property
    def user_quota(self) -> int:
        return self.user_quota_mb * 1024 * 1024

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
