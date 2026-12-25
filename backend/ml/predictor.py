"""
Predictor — thread-safely lazily loads the trained scikit-learn pipeline and
returns loan approval predictions alongside model-faithful decision drivers.
"""
import logging
import os
import threading
from typing import Optional

import joblib
import pandas as pd

from ml.features import RAW_INPUT_COLUMNS

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../model/best_model.pkl")

HOME_LABELS = {
    "OWN": "Own Outright",
    "MORTGAGE": "Mortgage",
    "RENT": "Rent",
    "OTHER": "Other",
}

INTENT_LABELS = {
    "PERSONAL": "Personal",
    "EDUCATION": "Education",
    "MEDICAL": "Medical",
    "VENTURE": "Business / Venture",
    "HOMEIMPROVEMENT": "Home Improvement",
    "DEBTCONSOLIDATION": "Debt Consolidation",
}


def _format_years(val: float) -> str:
    n = float(val)
    formatted = f"{int(n)}" if n.is_integer() else f"{n:g}"
    return f"{formatted} {'yr' if n == 1 else 'yrs'}"


def _build_decision_factors(
    model, base_row: dict, default_risk: float, dti: float, approved: bool
) -> list[dict]:
    """
    Compute model-faithful counterfactual sensitivity for 8 key borrower/loan
    features in a single batched predict_proba() call so explanations never
    contradict the actual Random Forest prediction.
    """
    income = float(base_row["person_income"])
    age = int(base_row["person_age"])
    emp = float(base_row["person_emp_length"])
    grade = str(base_row["loan_grade"]).upper()
    rate = float(base_row["loan_int_rate"])
    home = str(base_row["person_home_ownership"]).upper()
    intent = str(base_row["loan_intent"]).upper()
    prior_default = str(base_row["cb_person_default_on_file"]).upper()

    max_emp = float(max(age - 14, 0))
    ref_income = 55000.0
    ref_dti_loan = max(round(income * 0.20, 2), 500.0)

    specs = [
        # (feature label, display value, perturbation dict, scale_factor)
        (
            "Debt-to-Income Ratio",
            f"{dti:.1%}",
            {"loan_amnt": ref_dti_loan},
            1.0,
        ),
        (
            "Annual Income",
            f"${income:,.0f}",
            {
                "person_income": ref_income,
                "loan_amnt": max(round(ref_income * dti, 2), 500.0),
            },
            1.0,
        ),
        (
            "Loan Grade",
            f"Grade {grade}",
            {"loan_grade": "C"},
            1.0,
        ),
        (
            "Interest Rate",
            f"{rate:.2f}%",
            {"loan_int_rate": 11.5},
            1.0,
        ),
        (
            "Prior Default on File",
            "Yes" if prior_default == "Y" else "No",
            {"cb_person_default_on_file": "N" if prior_default == "Y" else "Y"},
            1.0 if prior_default == "Y" else 0.35,
        ),
        (
            "Home Ownership",
            HOME_LABELS.get(home, home.title()),
            {"person_home_ownership": "MORTGAGE" if home in ("RENT", "OTHER") else "RENT"},
            1.0 if home in ("RENT", "OTHER") else 0.5,
        ),
        (
            "Employment Length",
            _format_years(emp),
            {"person_emp_length": min(4.0, max_emp)},
            1.0,
        ),
        (
            "Loan Purpose",
            INTENT_LABELS.get(intent, intent.title()),
            {"loan_intent": "PERSONAL"},
            1.0,
        ),
    ]

    cf_rows = []
    for _, _, changes, _ in specs:
        perturbed = dict(base_row)
        perturbed.update(changes)
        cf_rows.append(perturbed)

    cf_df = pd.DataFrame(cf_rows, columns=RAW_INPUT_COLUMNS)
    cf_risks = model.predict_proba(cf_df)[:, 1]

    factors = []
    for (feature, display_val, _, scale), cf_risk in zip(specs, cf_risks):
        raw_delta = default_risk - float(cf_risk)
        delta = raw_delta * scale
        pp = abs(raw_delta) * 100.0

        if delta >= 0.015:
            impact = "negative"
            detail = f"Raises estimated default risk by +{pp:.1f} percentage points relative to benchmark."
        elif delta <= -0.015:
            impact = "positive"
            detail = f"Lowers estimated default risk by {pp:.1f} percentage points relative to benchmark."
        else:
            impact = "neutral"
            detail = "Minimal net effect on predicted default probability."

        factors.append({
            "feature": feature,
            "value": display_val,
            "impact": impact,
            "detail": detail,
            "_delta": delta,
        })

    if approved:
        factors.sort(key=lambda f: (0 if f["impact"] == "positive" else 1, f["_delta"]))
    else:
        factors.sort(key=lambda f: (0 if f["impact"] == "negative" else 1, -f["_delta"]))

    return [
        {k: v for k, v in f.items() if k != "_delta"}
        for f in factors[:5]
    ]


class LoanPredictor:
    """Thread-safe lazy-loading singleton wrapper around the scikit-learn Pipeline."""

    def __init__(self):
        self.model: Optional[object] = None
        self._lock = threading.Lock()

    @property
    def is_loaded(self) -> bool:
        return self.model is not None

    def load_model(self):
        if self.model is not None:
            return
        with self._lock:
            if self.model is not None:
                return
            if not os.path.exists(MODEL_PATH):
                raise FileNotFoundError(
                    f"Model not found at {MODEL_PATH}. Run `python ml/train.py` first."
                )
            self.model = joblib.load(MODEL_PATH)
            logger.info("ML model loaded successfully from %s", MODEL_PATH)

    def predict(self, input_data: dict) -> dict:
        self.load_model()

        row = {col: input_data[col] for col in RAW_INPUT_COLUMNS}
        df = pd.DataFrame([row])

        # Class 0 = Non-Default (Approved), Class 1 = Default (Rejected)
        proba = self.model.predict_proba(df)[0]
        approval_prob = float(proba[0])
        default_risk = float(proba[1])

        approved = default_risk < 0.50
        label = "Approved" if approved else "Rejected"
        winning_prob = approval_prob if approved else default_risk

        confidence = (
            "High" if winning_prob >= 0.80 else
            "Medium" if winning_prob >= 0.60 else
            "Low"
        )

        dti = float(input_data["loan_amnt"]) / max(float(input_data["person_income"]), 1.0)
        factors = _build_decision_factors(self.model, row, default_risk, dti, approved)

        return {
            "prediction": label,
            "probability": round(winning_prob, 4),
            "approval_probability": round(approval_prob, 4),
            "default_risk": round(default_risk, 4),
            "loan_percent_income": round(dti, 4),
            "confidence": confidence,
            "message": (
                f"Loan {label} — {confidence} confidence "
                f"(Estimated default risk: {default_risk:.1%})"
            ),
            "factors": factors,
        }


predictor = LoanPredictor()
