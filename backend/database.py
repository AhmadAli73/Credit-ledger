"""
Database connection setup using SQLAlchemy and PyMySQL.
Reads DATABASE_URL from backend/.env and provides the get_db dependency.
"""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables from .env in the backend folder
load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+pymysql://root:@localhost:3306/shop_ledger",
)

# Create SQLAlchemy engine (pool_pre_ping avoids stale MySQL connections)
engine = create_engine(DATABASE_URL, pool_pre_ping=True)

# Session factory for database requests
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for all ORM models
Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a database session and closes it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
