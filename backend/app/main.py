from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .database import Base, SessionLocal, engine
from .routers import auth, extra_work, jobs, owner, parts, payments, public, vehicles
from .seed import seed_database


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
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


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "patil-auto-care"}
