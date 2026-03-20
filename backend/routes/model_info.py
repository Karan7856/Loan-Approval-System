"""
Model info routes — GET /model/metrics, GET /model/feature-importance
"""
import json
import os
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/model", tags=["Model Info"])

MODEL_DIR = os.path.join(os.path.dirname(__file__), "../model")


@router.get("/metrics")
def get_metrics():
    """Return comparison metrics for all trained models."""
    path = os.path.join(MODEL_DIR, "metrics.json")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Metrics not found. Train the model first.")
    with open(path) as f:
        return json.load(f)


@router.get("/feature-importance")
def get_feature_importance():
    """Return feature importance scores from the best model."""
    path = os.path.join(MODEL_DIR, "feature_importance.json")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Feature importance not available.")
    with open(path) as f:
        return json.load(f)
