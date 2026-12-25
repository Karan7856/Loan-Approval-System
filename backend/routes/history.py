"""
History routes — GET /history, DELETE /history/{record_id}
Strictly scoped to the authenticated user.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from database.db import get_db
from models.db_models import PredictionRecord, User
from models.schemas import PredictionHistory
from routes.auth import get_current_user

router = APIRouter()


@router.get("/history", response_model=List[PredictionHistory], tags=["History"])
def get_history(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the authenticated user's most recent prediction records."""
    return (
        db.query(PredictionRecord)
        .filter(PredictionRecord.user_id == current_user.id)
        .order_by(PredictionRecord.created_at.desc(), PredictionRecord.id.desc())
        .limit(limit)
        .all()
    )


@router.delete("/history/{record_id}", tags=["History"])
def delete_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a prediction record owned by the authenticated user."""
    record = (
        db.query(PredictionRecord)
        .filter(
            PredictionRecord.id == record_id,
            PredictionRecord.user_id == current_user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": "Record deleted"}
