"""
Prediction route — POST /predict (JWT protected, scoped to authenticated user)
"""
import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database.db import get_db
from ml.predictor import predictor
from models.db_models import PredictionRecord, User
from models.schemas import LoanInput, PredictionResponse
from routes.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/predict", response_model=PredictionResponse, tags=["Prediction"])
def predict_loan(
    data: LoanInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        result = predictor.predict(data.model_dump())
    except FileNotFoundError as e:
        logger.error("Model artifact missing: %s", e)
        raise HTTPException(status_code=503, detail="ML model is not trained yet.")
    except Exception as e:
        logger.error("Prediction error: %s", e, exc_info=True)
        raise HTTPException(status_code=500, detail="Prediction failed.")

    record = PredictionRecord(
        user_id=current_user.id,
        person_age=data.person_age,
        person_income=data.person_income,
        person_home_ownership=data.person_home_ownership,
        person_emp_length=data.person_emp_length,
        loan_intent=data.loan_intent,
        loan_grade=data.loan_grade,
        loan_amnt=data.loan_amnt,
        loan_int_rate=data.loan_int_rate,
        loan_percent_income=result["loan_percent_income"],
        cb_person_default_on_file=data.cb_person_default_on_file,
        cb_person_cred_hist_length=data.cb_person_cred_hist_length,
        prediction=result["prediction"],
        probability=result["probability"],
        default_risk=result["default_risk"],
    )
    db.add(record)
    db.commit()

    return result
