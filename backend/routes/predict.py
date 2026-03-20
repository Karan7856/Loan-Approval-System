"""
Prediction route — POST /predict
"""
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from models.schemas import LoanInput, PredictionResponse
from models.db_models import PredictionRecord
from ml.predictor import predictor

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict_loan(data: LoanInput, db: Session = Depends(get_db)):
    try:
        result = predictor.predict(data.model_dump())
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

    record = PredictionRecord(
        education=data.education,
        self_employed=data.self_employed,
        no_of_dependents=data.no_of_dependents,
        income_annum=data.income_annum,
        loan_amount=data.loan_amount,
        loan_term=data.loan_term,
        cibil_score=data.cibil_score,
        residential_assets_value=data.residential_assets_value,
        commercial_assets_value=data.commercial_assets_value,
        luxury_assets_value=data.luxury_assets_value,
        bank_asset_value=data.bank_asset_value,
        prediction=result["prediction"],
        probability=result["probability"],
    )
    db.add(record)
    db.commit()

    return result
