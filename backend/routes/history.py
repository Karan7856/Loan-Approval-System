"""
History route — GET /history
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List

from database.db import get_db
from models.schemas import PredictionHistory
from models.db_models import PredictionRecord

router = APIRouter()


@router.get("/history", response_model=List[PredictionHistory], tags=["History"])
def get_history(
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    """Return the last N prediction records, newest first."""
    records = (
        db.query(PredictionRecord)
        .order_by(PredictionRecord.created_at.desc())
        .limit(limit)
        .all()
    )
    return records


@router.delete("/history/{record_id}", tags=["History"])
def delete_record(record_id: int, db: Session = Depends(get_db)):
    """Delete a specific prediction record."""
    record = db.query(PredictionRecord).filter(PredictionRecord.id == record_id).first()
    if not record:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": "Record deleted"}
