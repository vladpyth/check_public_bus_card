from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://buscart:buscart@db:5432/buscart"
    secret_key: str = "change-me-in-production-use-long-random-string"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7
    metro_ajax_url: str = (
        "https://metropoliten.by/local/components/vosko/application/templates/.default/ajax/application.php"
    )
    cors_origins: str = "http://localhost:5173,http://localhost:3000,http://localhost"


settings = Settings()
