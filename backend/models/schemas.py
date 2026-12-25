"""
Pydantic v2 schemas for request/response validation.
"""
import re
from datetime import datetime, timezone
from typing import List

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

VALID_HOME_OWNERSHIP = {"RENT", "MORTGAGE", "OWN", "OTHER"}
VALID_LOAN_INTENTS = {
    "PERSONAL",
    "EDUCATION",
    "MEDICAL",
    "VENTURE",
    "HOMEIMPROVEMENT",
    "DEBTCONSOLIDATION",
}
VALID_LOAN_GRADES = {"A", "B", "C", "D", "E", "F", "G"}
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
USERNAME_REGEX = re.compile(r"^[A-Za-z0-9_.-]+$")


class LoanInput(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "person_age": 29,
                "person_income": 75000,
                "person_home_ownership": "MORTGAGE",
                "person_emp_length": 5.0,
                "loan_intent": "EDUCATION",
                "loan_grade": "A",
                "loan_amnt": 10000,
                "loan_int_rate": 7.9,
                "cb_person_default_on_file": "N",
                "cb_person_cred_hist_length": 6,
            }
        }
    )

    person_age: int = Field(..., ge=18, le=100, description="Applicant age (18–100)")
    person_income: float = Field(
        ..., gt=0, le=100_000_000, allow_inf_nan=False, description="Annual income in USD"
    )
    person_home_ownership: str = Field(..., description="RENT, MORTGAGE, OWN, or OTHER")
    person_emp_length: float = Field(
        ..., ge=0, le=60, allow_inf_nan=False, description="Employment length in years"
    )
    loan_intent: str = Field(..., description="Purpose of the loan")
    loan_grade: str = Field(..., description="Credit grade A through G")
    loan_amnt: float = Field(
        ..., gt=0, le=50_000_000, allow_inf_nan=False, description="Requested loan amount in USD"
    )
    loan_int_rate: float = Field(
        ..., ge=0, le=40, allow_inf_nan=False, description="Annual interest rate (%)"
    )
    cb_person_default_on_file: str = Field(..., description="Prior default on file: Y or N")
    cb_person_cred_hist_length: int = Field(
        ..., ge=0, le=60, description="Credit history length in years"
    )

    @field_validator("person_home_ownership")
    @classmethod
    def validate_home_ownership(cls, v: str) -> str:
        val = v.strip().upper()
        if val not in VALID_HOME_OWNERSHIP:
            raise ValueError(f"Home ownership must be one of {sorted(VALID_HOME_OWNERSHIP)}")
        return val

    @field_validator("loan_intent")
    @classmethod
    def validate_loan_intent(cls, v: str) -> str:
        val = v.strip().upper()
        if val not in VALID_LOAN_INTENTS:
            raise ValueError(f"Loan intent must be one of {sorted(VALID_LOAN_INTENTS)}")
        return val

    @field_validator("loan_grade")
    @classmethod
    def validate_loan_grade(cls, v: str) -> str:
        val = v.strip().upper()
        if val not in VALID_LOAN_GRADES:
            raise ValueError("Loan grade must be between A and G")
        return val

    @field_validator("cb_person_default_on_file")
    @classmethod
    def validate_default_flag(cls, v: str) -> str:
        val = v.strip().upper()
        if val not in {"Y", "N"}:
            raise ValueError("Default on file must be Y or N")
        return val

    @model_validator(mode="after")
    def validate_age_relationships(self):
        max_years = max(self.person_age - 14, 0)
        if self.person_emp_length > max_years:
            raise ValueError(
                f"Employment length ({self.person_emp_length} yrs) cannot exceed age minus 14 ({max_years} yrs)"
            )
        if self.cb_person_cred_hist_length > max_years:
            raise ValueError(
                f"Credit history length ({self.cb_person_cred_hist_length} yrs) cannot exceed age minus 14 ({max_years} yrs)"
            )
        return self


class DecisionFactor(BaseModel):
    feature: str
    value: str
    impact: str
    detail: str


class PredictionResponse(BaseModel):
    prediction: str
    probability: float
    approval_probability: float
    default_risk: float
    loan_percent_income: float
    confidence: str
    message: str
    factors: List[DecisionFactor]


class PredictionHistory(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    person_age: int
    person_income: float
    person_home_ownership: str
    person_emp_length: float
    loan_intent: str
    loan_grade: str
    loan_amnt: float
    loan_int_rate: float
    loan_percent_income: float
    cb_person_default_on_file: str
    cb_person_cred_hist_length: int
    prediction: str
    probability: float
    default_risk: float
    created_at: datetime

    @field_validator("created_at", mode="after")
    @classmethod
    def ensure_utc_timezone(cls, v: datetime) -> datetime:
        if v.tzinfo is None:
            return v.replace(tzinfo=timezone.utc)
        return v


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., max_length=120)
    password: str = Field(..., min_length=6, max_length=72)

    @field_validator("username", mode="before")
    @classmethod
    def strip_username(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("username", mode="after")
    @classmethod
    def validate_username(cls, v: str) -> str:
        if not USERNAME_REGEX.match(v):
            raise ValueError("Username may only contain letters, numbers, underscores, dots, and hyphens")
        return v

    @field_validator("password", mode="after")
    @classmethod
    def validate_password_bytes(cls, v: str) -> str:
        if len(v.encode("utf-8")) > 72:
            raise ValueError("Password cannot exceed 72 UTF-8 bytes")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        val = v.strip().lower()
        if not EMAIL_REGEX.match(val):
            raise ValueError("Please provide a valid email address")
        return val


class UserLogin(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str
