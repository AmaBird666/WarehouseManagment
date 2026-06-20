from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "Warehouse Management API"
    database_url: str = "sqlite:///./warehouse.db"
    api_prefix: str = "/api"
    allow_origins: list[str] = ["*"]

    # Настройки авторизации
    secret_key: str = "change_me_in_production"
    algorithm: str = "HS256"
    access_token_expires_minutes: int = 60


settings = Settings()

