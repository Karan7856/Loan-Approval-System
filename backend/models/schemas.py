"""
Pydantic schemas for request/response validation.
"""
from pydantic import BaseModel, Field, validator
from typing import Optional
from datetime import datetime


class LoanInput(BaseModel):
    education: str = Field(..., description="Graduate or Not Graduate")
    self_employed: str = Field(..., description="Yes or No")
    no_of_dependents: int = Field(..., ge=0, le=10)
    income_annum: float = Field(..., gt=0, description="Annual income")
    loan_amount: float = Field(..., gt=0, description="Loan amount requested")
    loan_term: int = Field(..., gt=0, description="Loan term in years")
    cibil_score: int = Field(..., ge=300, le=900, description="CIBIL credit score")
    residential_assets_value: float = Field(..., ge=0)
    commercial_assets_value: float = Field(..., ge=0)
    luxury_assets_value: float = Field(..., ge=0)
    bank_asset_value: float = Field(..., ge=0)

    @validator("education")
    def validate_education(cls, v):
        if v not in ["Graduate", "Not Graduate"]:
            raise ValueError("Education must be Graduate or Not Graduate")
        return v

    @validator("self_employed")
    def validate_self_employed(cls, v):
        if v not in ["Yes", "No"]:
            raise ValueError("Self Employed must be Yes or No")
        return v

    class Config:
        json_schema_extra = {
            "example": {
                "education": "Graduate",
                "self_employed": "No",
                "no_of_dependents": 2,
                "income_annum": 9600000,
                "loan_amount": 29900000,
                "loan_term": 12,
                "cibil_score": 778,
                "residential_assets_value": 2400000,
                "commercial_assets_value": 17600000,
                "luxury_assets_value": 22700000,
                "bank_asset_value": 8000000
            }
        }


class PredictionResponse(BaseModel):
    prediction: str
    probability: float
    confidence: str
    message: str


class PredictionHistory(BaseModel):
    id: int
    education: str
    self_employed: str
    no_of_dependents: int
    income_annum: float
    loan_amount: float
    loan_term: int
    cibil_score: int
    residential_assets_value: float
    commercial_assets_value: float
    luxury_assets_value: float
    bank_asset_value: float
    prediction: str
    probability: float
    created_at: datetime

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


class ModelMetrics(BaseModel):
    model_name: str
    accuracy: float
    precision: float
    recall: float
    f1_score: float
