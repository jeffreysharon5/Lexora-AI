from pydantic_settings import BaseSettings
from typing import Dict
from pathlib import Path

class Settings(BaseSettings):
    PROJECT_NAME: str = "LEXORA Legal Intelligence"
    API_V1_STR: str = "/api"
    OLLAMA_BASE_URL: str = "http://127.0.0.1:11434"
    
    # Model routing
    MODEL_PRIMARY_LEGAL: str = "hf.co/GSMS-B/Indian-Legal-Llama-3.2-3B-GGUF:latest"
    MODEL_FAST: str = "qwen3:1.7b"
    MODEL_REASONING_QWEN: str = "qwen2.5:7b"
    MODEL_REASONING_DEEPSEEK: str = "deepseek-r1:8b"
    
    # Paths
    BASE_DIR: Path = Path(__file__).resolve().parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    UPLOADS_DIR: Path = DATA_DIR / "uploads"
    KNOWLEDGE_BASE_DIR: Path = DATA_DIR / "knowledge_base"
    CHROMA_DIR: Path = DATA_DIR / "chroma"
    DB_PATH: Path = DATA_DIR / "lexora.db"
    
    class Config:
        env_file = ".env"

settings = Settings()

# Ensure directories exist
settings.DATA_DIR.mkdir(parents=True, exist_ok=True)
settings.UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
settings.KNOWLEDGE_BASE_DIR.mkdir(parents=True, exist_ok=True)
settings.CHROMA_DIR.mkdir(parents=True, exist_ok=True)
