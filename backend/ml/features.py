"""
Shared feature engineering transformer for Credit Risk & Loan Approval ML pipeline.
Kept in its own module so joblib serialization/deserialization resolves consistently
across both `python ml/train.py` and `uvicorn main:app`.
"""
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

RAW_CATEGORICAL_FEATURES = [
    "person_home_ownership",
    "loan_intent",
    "cb_person_default_on_file",
]

RAW_NUMERICAL_FEATURES = [
    "person_age",
    "person_income",
    "person_emp_length",
    "loan_amnt",
    "loan_int_rate",
    "cb_person_cred_hist_length",
]

ENGINEERED_NUMERICAL_FEATURES = [
    "loan_percent_income",
    "annual_interest_burden",
    "income_to_loan_ratio",
    "loan_grade_num",
]

MODEL_NUMERICAL_FEATURES = RAW_NUMERICAL_FEATURES + ENGINEERED_NUMERICAL_FEATURES

GRADE_ORDER = {"A": 1, "B": 2, "C": 3, "D": 4, "E": 5, "F": 6, "G": 7}

RAW_INPUT_COLUMNS = [
    "person_age",
    "person_income",
    "person_home_ownership",
    "person_emp_length",
    "loan_intent",
    "loan_grade",
    "loan_amnt",
    "loan_int_rate",
    "cb_person_default_on_file",
    "cb_person_cred_hist_length",
]


class CreditFeatureEngineer(BaseEstimator, TransformerMixin):
    """Derives domain financial ratios and ordinal risk grade inside the sklearn Pipeline."""

    def fit(self, X: pd.DataFrame, y=None):
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = X.copy()
        income = np.maximum(pd.to_numeric(df["person_income"], errors="coerce"), 1.0)
        loan_amnt = np.maximum(pd.to_numeric(df["loan_amnt"], errors="coerce"), 1.0)
        int_rate = pd.to_numeric(df["loan_int_rate"], errors="coerce")

        # Always compute DTI consistently from loan_amnt / person_income
        df["loan_percent_income"] = loan_amnt / income
        # Keep NaN when loan_int_rate is missing so SimpleImputer imputes using training median
        df["annual_interest_burden"] = (loan_amnt * (int_rate / 100.0)) / income
        df["income_to_loan_ratio"] = income / loan_amnt
        df["loan_grade_num"] = (
            df["loan_grade"].astype(str).str.strip().str.upper().map(GRADE_ORDER).fillna(4.0)
        )

        return df[RAW_CATEGORICAL_FEATURES + MODEL_NUMERICAL_FEATURES]
