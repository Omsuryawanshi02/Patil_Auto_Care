from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from .config import get_settings
from .database import Base, SessionLocal, engine
from .routers import accounting, auth, bookings, chat, extra_work, jobs, loyalty, owner, parts, payments, public, vehicles
from .seed import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    # Ensure Phase 2 column exists on pre-existing Phase 1 databases
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    for tbl in ("users", "customers"):
        if tbl in tables:
            cols = {c["name"] for c in inspector.get_columns(tbl)}
            if "supabase_uid" not in cols:
                with engine.begin() as conn:
                    conn.execute(text(f"ALTER TABLE {tbl} ADD COLUMN supabase_uid VARCHAR(36)"))
    # Ensure SQLite users table CHECK constraint allows 'customer' role
    if engine.dialect.name == "sqlite" and "users" in tables:
        with engine.begin() as conn:
            ddl = conn.execute(text("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'")).scalar() or ""
            if "'customer'" not in ddl:
                conn.execute(text("PRAGMA foreign_keys=OFF"))
                conn.execute(text(
                    "CREATE TABLE users_new ("
                    "id VARCHAR(36) PRIMARY KEY, "
                    "supabase_uid VARCHAR(36) UNIQUE, "
                    "name VARCHAR(120) NOT NULL, "
                    "username VARCHAR(60) NOT NULL UNIQUE, "
                    "password_hash VARCHAR(255) NOT NULL, "
                    "role VARCHAR(30) NOT NULL CHECK (role IN ('owner','advisor','head_mechanic','mechanic','customer')), "
                    "is_active BOOLEAN NOT NULL DEFAULT 1, "
                    "created_at DATETIME NOT NULL)"
                ))
                conn.execute(text(
                    "INSERT INTO users_new (id, supabase_uid, name, username, password_hash, role, is_active, created_at) "
                    "SELECT id, supabase_uid, name, username, password_hash, role, is_active, created_at FROM users"
                ))
                conn.execute(text("DROP TABLE users"))
                conn.execute(text("ALTER TABLE users_new RENAME TO users"))
                conn.execute(text("PRAGMA foreign_keys=ON"))
    with SessionLocal() as db:
        seed_database(db)
    yield


settings = get_settings()

app = FastAPI(
    title="Patil Auto Care API",
    description="Two-wheeler service centre workflow, approvals, inventory, and reporting API.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(vehicles.router)
app.include_router(jobs.router)
app.include_router(extra_work.router)
app.include_router(public.router)
app.include_router(parts.router)
app.include_router(payments.router)
app.include_router(owner.router)
app.include_router(bookings.router)
app.include_router(loyalty.router)
app.include_router(chat.router)
app.include_router(accounting.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "patil-auto-care"}
