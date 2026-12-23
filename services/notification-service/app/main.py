"""HTTP API entrypoint (health only): uvicorn app.main:app --port 3004

The queue consumer runs separately (python -m app.worker), so the API and the
worker can scale and restart independently.
"""

from contextlib import asynccontextmanager

import asyncpg
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from redis.asyncio import Redis

from app import config, tracing


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = await asyncpg.create_pool(config.DATABASE_URL, min_size=1, max_size=2)
    app.state.redis = Redis.from_url(config.REDIS_URL, decode_responses=True)
    yield
    await app.state.redis.aclose()
    await app.state.pool.close()


tracing.start()  # patches FastAPI and asyncpg when SW_AGENT_COLLECTOR_BACKEND_SERVICES is set
app = FastAPI(title="notification-service", lifespan=lifespan)


@app.get("/health/live")
async def live():
    return {"status": "ok"}


@app.get("/health/ready")
async def ready():
    checks = {}
    try:
        await app.state.pool.fetchval("SELECT 1")
        checks["database"] = "up"
    except Exception:
        checks["database"] = "down"
    try:
        await app.state.redis.ping()
        checks["redis"] = "up"
    except Exception:
        checks["redis"] = "down"
    ok = all(v == "up" for v in checks.values())
    return JSONResponse({"status": "ok" if ok else "down", **checks}, status_code=200 if ok else 503)
