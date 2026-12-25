"""
SQLAlchemy ORM models for Users and Credit Risk Prediction History.
"""
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.sql import func
from database.db import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class PredictionRecord(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)

    # Applicant & loan features (Credit Risk Dataset schema)
    person_age = Column(Integer, nullable=False)
    person_income = Column(Float, nullable=False)
    person_home_ownership = Column(String, nullable=False)
    person_emp_length = Column(Float, nullable=False)
    loan_intent = Column(String, nullable=False)
    loan_grade = Column(String, nullable=False)
    loan_amnt = Column(Float, nullable=False)
    loan_int_rate = Column(Float, nullable=False)
    loan_percent_income = Column(Float, nullable=False)
    cb_person_default_on_file = Column(String, nullable=False)
    cb_person_cred_hist_length = Column(Integer, nullable=False)

    # Model outputs
    prediction = Column(String, nullable=False)
    probability = Column(Float, nullable=False)
    default_risk = Column(Float, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
