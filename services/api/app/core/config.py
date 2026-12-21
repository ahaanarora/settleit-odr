import os
from pathlib import Path

# Resolve base project directory
PROJECT_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_DB_PATH = (PROJECT_ROOT / "settleit.db").as_posix()
DEFAULT_STORAGE_PATH = (PROJECT_ROOT / "storage" / "evidence").as_posix()

class Settings:
    PROJECT_NAME: str = "SettleIt ODR Platform"
    PROJECT_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "settleit-secure-secret-key-super-random-2026-university-odr")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # Database (SQLite by default, Postgres-ready via DATABASE_URL)
    DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")
    
    # Storage
    STORAGE_DIR: str = os.getenv("STORAGE_DIR", DEFAULT_STORAGE_PATH)
    
    # AI Engine Settings
    OFFLINE_AI_ONLY: bool = os.getenv("OFFLINE_AI_ONLY", "true").lower() == "true"
    USE_EXTERNAL_LLM: bool = os.getenv("USE_EXTERNAL_LLM", "false").lower() == "true"
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "")

    # Deployment Mode: True enables 1-click demo persona switching; set False in production
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "true").lower() == "true"
    
    # Baseline comparison metrics (Configurable academic assumptions)
    TRADITIONAL_AVG_DAYS: int = int(os.getenv("TRADITIONAL_AVG_DAYS", "180"))
    TRADITIONAL_AVG_COST_INR: int = int(os.getenv("TRADITIONAL_AVG_COST_INR", "25000"))
    TRADITIONAL_ACCEPTANCE_RATE: float = float(os.getenv("TRADITIONAL_ACCEPTANCE_RATE", "0.42"))

settings = Settings()
