from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # 数据库
    DATABASE_URL: str = "mysql+pymysql://root:password@localhost:3306/exam_db"
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24小时

    # AI
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""

    # 应用
    DEBUG: bool = False
    ALLOWED_ORIGINS: str = "http://localhost:5273,http://localhost:3000"

    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/2"

    # 前端 URL（用于分享链接、二维码、邮件中的链接）
    FRONTEND_URL: str = "http://localhost:5273"

    @property
    def allowed_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.ALLOWED_ORIGINS.split(",")]

    def validate(self):
        if not self.SECRET_KEY:
            raise ValueError("SECRET_KEY must be set in environment variables")
        if "change-in-production" in self.SECRET_KEY:
            raise ValueError("SECRET_KEY must be changed from default value")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()