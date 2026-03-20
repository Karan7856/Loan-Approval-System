"""
Predictor — loads saved model and runs inference on new inputs.
"""
import joblib
import pandas as pd
import numpy as np
import os
import logging

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../model/best_model.pkl")

CATEGORICAL_FEATURES = ["education", "self_employed"]
NUMERICAL_FEATURES   = [
    "no_of_dependents", "income_annum", "loan_amount", "loan_term",
    "cibil_score", "residential_assets_value", "commercial_assets_value",
    "luxury_assets_value", "bank_asset_value"
]


class LoanPredictor:
    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._load_model()
        return cls._instance

    def _load_model(self):
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Model not found at {MODEL_PATH}. Run ml/train.py first."
            )
        self.model = joblib.load(MODEL_PATH)
        logger.info("Model loaded successfully.")

    def predict(self, input_data: dict) -> dict:
        df = pd.DataFrame([{
            "education":                  input_data["education"],
            "self_employed":              input_data["self_employed"],
            "no_of_dependents":           input_data["no_of_dependents"],
            "income_annum":               input_data["income_annum"],
            "loan_amount":                input_data["loan_amount"],
            "loan_term":                  input_data["loan_term"],
            "cibil_score":                input_data["cibil_score"],
            "residential_assets_value":   input_data["residential_assets_value"],
            "commercial_assets_value":    input_data["commercial_assets_value"],
            "luxury_assets_value":        input_data["luxury_assets_value"],
            "bank_asset_value":           input_data["bank_asset_value"],
        }])

        proba = self.model.predict_proba(df)[0]
        pred_class = int(np.argmax(proba))
        probability = float(proba[pred_class])

        label = "Approved" if pred_class == 1 else "Rejected"
        confidence = (
            "High" if probability >= 0.80 else
            "Medium" if probability >= 0.60 else
            "Low"
        )

        return {
            "prediction": label,
            "probability": round(probability, 4),
            "confidence": confidence,
            "message": f"Loan {label}. Confidence: {confidence} ({probability:.1%})",
        }


predictor = LoanPredictor()
