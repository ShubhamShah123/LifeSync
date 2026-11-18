import os, json

import psycopg
from dotenv import load_dotenv

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

load_dotenv()

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

load_dotenv(os.path.join(BASE_DIR, ".env"))

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is not configured")

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgres://",
        "postgresql+psycopg://",
        1
    )
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1
    )

FIREBASE_CONFIG_RAW = os.getenv("FIREBASE_CONFIG")
FIREBASE_CONFIG = (
    json.loads(FIREBASE_CONFIG_RAW)
    if FIREBASE_CONFIG_RAW
    else None
)

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


def get_connection():
    psycopg_url = DATABASE_URL.replace(
        "postgresql+psycopg://",
        "postgresql://"
    )
    return psycopg.connect(psycopg_url)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()