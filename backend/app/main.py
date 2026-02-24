from fastapi import FastAPI, Request, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import traceback
import json
from contextlib import asynccontextmanager
import logging

from app.config import settings
from app.database import get_db, engine, init_db
from sqlalchemy.orm import Session
from app.routers import auth, projects, feedback, analysis, features, tickets, simulation

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Product Intelligence Engine...")
    init_db()
    logger.info("Database initialized.")
    yield
    logger.info("Shutting down...")


app = FastAPI(
    title="Product Intelligence Engine",
    description="AI-Native Product Discovery & Specification System",
    version="1.0.0",
    lifespan=lifespan,
)

# ─── CORS ───────────────────────────────────
# Allow specific origins for localhost. Note: ["*"] doesn't work with allow_credentials=True
origins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
]

# Add any origins from settings string
if settings.CORS_ORIGINS:
    extra_origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
    origins.extend(extra_origins)
origins = list(set(origins))  # Unique entries

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── ERROR HANDLING ─────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"GLOBAL ERROR: {exc}")
    logger.error(traceback.format_exc())
    response = JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error", "msg": str(exc)}
    )
    # On error, we still try to provide CORS for troubleshooting
    origin = request.headers.get("origin")
    if origin in origins:
        response.headers["Access-Control-Allow-Origin"] = origin
    else:
        response.headers["Access-Control-Allow-Origin"] = origins[0] if origins else "*"
    response.headers["Access-Control-Allow-Credentials"] = "true"
    return response

# ─── DIAGNOSTICS ────────────────────────────
@app.get("/api/diagnostics", tags=["Health"])
async def diagnostics(db: Session = Depends(get_db)):
    health = {"status": "analyzing", "db": "unknown", "redis": "unknown"}
    try:
        from sqlalchemy import text
        db.execute(text("SELECT 1"))
        health["db"] = "connected"
    except Exception as e:
        health["db"] = f"error: {str(e)}"
        
    try:
        import redis
        r = redis.from_url(settings.REDIS_URL, socket_timeout=5)
        r.ping()
        health["redis"] = "connected"
    except Exception as e:
        health["redis"] = f"error: {str(e)}"
        
    health["status"] = "healthy" if health["db"] == "connected" and health["redis"] == "connected" else "degraded"
    return health

# ─── ROUTERS ────────────────────────────────
app.include_router(auth.router,       prefix="/api/auth",       tags=["Authentication"])
app.include_router(projects.router,   prefix="/api/projects",   tags=["Projects"])
app.include_router(feedback.router,   prefix="/api/feedback",   tags=["Feedback"])
app.include_router(analysis.router,   prefix="/api/analysis",   tags=["Analysis"])
app.include_router(features.router,   prefix="/api/features",   tags=["Features"])
app.include_router(tickets.router,    prefix="/api/tickets",    tags=["Tickets"])
app.include_router(simulation.router, prefix="/api/simulation", tags=["Simulation"])


@app.get("/", tags=["Health"])
async def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "operational",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}
