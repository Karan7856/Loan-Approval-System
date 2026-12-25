"""
FastAPI entry point — Credit Risk & Loan Approval Prediction System
"""
import logging
import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from database.db import engine
from ml.predictor import predictor
from models.db_models import Base
from routes import auth, history, model_info, predict

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    try:
        predictor.load_model()
    except FileNotFoundError:
        logger.warning("ML model not found at startup. Run `python ml/train.py` before predicting.")
    yield


app = FastAPI(
    title="Loan Approval & Credit Risk API",
    description="ML-powered loan approval and credit risk assessment API",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── CORS ───────────────────────────────────────────────────────────────────────
raw_origins = os.getenv(
    "ALLOWED_ORIGINS",
    "https://loan-approval-system-opal.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
)
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Global exception handlers ──────────────────────────────────────────────────
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return clean validation errors — never expose raw stack traces."""
    errors = []
    for err in exc.errors():
        field = " → ".join(str(x) for x in err["loc"] if x != "body") or "request"
        msg = err["msg"]
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, "):]
        errors.append({"field": field, "message": msg})
    return JSONResponse(status_code=422, content={"detail": errors})


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error: %s", exc, exc_info=True)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


# ── Routers ────────────────────────────────────────────────────────────────────
app.include_router(predict.router)
app.include_router(history.router)
app.include_router(auth.router)
app.include_router(model_info.router)


@app.get("/", tags=["Health"])
def root():
    return {"status": "ok", "message": "Loan Approval & Credit Risk API is running"}


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy", "model_loaded": predictor.is_loaded}
