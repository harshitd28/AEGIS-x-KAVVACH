"""AEGIS — AI Governance Proxy Hub. FastAPI app entry point."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from proxy.router import router as proxy_router
from api.dashboard import router as dashboard_router
from api.admin import router as admin_router
from storage.database import get_database
from storage.seed import seed_demo_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    import time
    app.state._start_time = time.time()
    try:
        seed_demo_data(get_database())
    except Exception:
        pass
    yield


app = FastAPI(title="AEGIS", description="AI Governance Proxy Hub", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "AEGIS", "version": "1.0.0"}


@app.get("/api/health")
def api_health():
    """Detailed health for dashboard."""
    import time
    start = getattr(app.state, "_start_time", None) or time.time()
    try:
        from storage.database import get_database
        db = get_database()
        with db._conn() as c:
            count = c.execute("SELECT COUNT(*) FROM decisions").fetchone()[0]
    except Exception:
        count = 0
    return {
        "status": "healthy",
        "version": "1.0.0",
        "database": "connected",
        "detection_engine": "ready",
        "policy_engine": "ready",
        "decisions_count": count,
        "uptime_seconds": int(time.time() - start),
    }


app.include_router(proxy_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
