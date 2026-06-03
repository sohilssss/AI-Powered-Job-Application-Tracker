import os
# pyrefly: ignore [missing-import]
from dotenv import load_dotenv

# Load local environment variables from .env if present
load_dotenv()

class Settings:
    PROJECT_NAME: str = "AI-Powered Job Application Tracker API"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./jobs.db")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

settings = Settings()
