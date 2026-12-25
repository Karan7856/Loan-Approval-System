"""
ML Training Pipeline — Credit Risk & Loan Approval System
Trains and compares 4 classic scikit-learn models on credit_risk_dataset.csv
using 5-Fold Stratified CV and an untouched 20% holdout test set.

Run from backend/: python ml/train.py
"""
import json
import os
import sys
import warnings

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

warnings.filterwarnings("ignore")

# Ensure `backend/` is importable so pickled objects resolve as `ml.features.*`
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ml.features import (  # noqa: E402
    CreditFeatureEngineer,
    MODEL_NUMERICAL_FEATURES,
    RAW_CATEGORICAL_FEATURES,
    RAW_INPUT_COLUMNS,
)

# ── Paths ──────────────────────────────────────────────────────────────────────
DATA_PATH = os.path.join(BACKEND_DIR, "data", "credit_risk_dataset.csv")
MODEL_DIR = os.path.join(BACKEND_DIR, "model")
os.makedirs(MODEL_DIR, exist_ok=True)
TRAIN_N_JOBS = int(os.getenv("TRAIN_N_JOBS", "2"))

TARGET = "loan_status"  # 0 = Non-Default (Approved), 1 = Default (Rejected)


def load_and_clean(path: str):
    """Load CSV, remove exact duplicates before splitting, and filter impossible outliers."""
    df = pd.read_csv(path)
    raw_rows = len(df)

    # Strip whitespace on string columns if any
    df.columns = df.columns.str.strip()
    for col in df.select_dtypes("object").columns:
        df[col] = df[col].str.strip()

    # 1. Deduplicate before train/test split to prevent data leakage
    duplicates_removed = int(df.duplicated().sum())
    df = df.drop_duplicates().reset_index(drop=True)

    # 2. Filter domain-impossible outliers (e.g., age = 144, emp_length = 123)
    valid_age = (df["person_age"] >= 18) & (df["person_age"] <= 100)
    valid_emp = df["person_emp_length"].isna() | (
        (df["person_emp_length"] >= 0)
        & (df["person_emp_length"] <= 60)
        & (df["person_emp_length"] <= df["person_age"] - 14)
    )
    valid_cred = (
        (df["cb_person_cred_hist_length"] >= 0)
        & (df["cb_person_cred_hist_length"] <= 60)
        & (df["cb_person_cred_hist_length"] <= df["person_age"] - 14)
    )
    valid_money = (df["person_income"] > 0) & (df["loan_amnt"] > 0)
    outliers_removed = int((~(valid_age & valid_emp & valid_cred & valid_money)).sum())
    df = df[valid_age & valid_emp & valid_cred & valid_money].reset_index(drop=True)

    df = df.dropna(subset=[TARGET]).copy()
    df[TARGET] = df[TARGET].astype(int)

    summary = {
        "dataset_name": "Credit Risk Dataset (OpenML 43454)",
        "raw_rows": raw_rows,
        "duplicates_removed": duplicates_removed,
        "outliers_removed": outliers_removed,
        "cleaned_rows": len(df),
        "default_rate": round(float(df[TARGET].mean()), 4),
        "approval_rate": round(float(1.0 - df[TARGET].mean()), 4),
    }
    print(f"[INFO] Dataset summary: {summary}")
    return df, summary


def build_pipeline(classifier) -> Pipeline:
    """Create a fresh, self-contained preprocessing + modeling pipeline per model."""
    cat_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
    ])
    num_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    preprocessor = ColumnTransformer([
        ("cat", cat_pipeline, RAW_CATEGORICAL_FEATURES),
        ("num", num_pipeline, MODEL_NUMERICAL_FEATURES),
    ])
    return Pipeline([
        ("features", CreditFeatureEngineer()),
        ("preprocessor", preprocessor),
        ("classifier", classifier),
    ])


def sample_roc_curve(y_true, y_prob, max_points: int = 35):
    """Downsample ROC curve points for lightweight JSON visualization."""
    fpr, tpr, _ = roc_curve(y_true, y_prob)
    if len(fpr) > max_points:
        idx = np.linspace(0, len(fpr) - 1, max_points).astype(int)
        fpr, tpr = fpr[idx], tpr[idx]
    return [
        {"fpr": round(float(f), 4), "tpr": round(float(t), 4)}
        for f, t in zip(fpr, tpr)
    ]


def get_feature_importance(pipeline: Pipeline) -> dict:
    """Extract normalized feature importances from tree or linear classifiers."""
    clf = pipeline.named_steps["classifier"]
    pre = pipeline.named_steps["preprocessor"]
    ohe = pre.named_transformers_["cat"].named_steps["encoder"]
    cat_names = list(ohe.get_feature_names_out(RAW_CATEGORICAL_FEATURES))
    all_names = cat_names + MODEL_NUMERICAL_FEATURES

    if hasattr(clf, "feature_importances_"):
        raw_imp = clf.feature_importances_
    elif hasattr(clf, "coef_"):
        raw_imp = np.abs(clf.coef_[0])
        total = raw_imp.sum()
        if total > 0:
            raw_imp = raw_imp / total
    else:
        return {}

    if len(raw_imp) != len(all_names):
        return {}

    return dict(
        sorted(
            ((name, round(float(val), 4)) for name, val in zip(all_names, raw_imp)),
            key=lambda x: x[1],
            reverse=True,
        )
    )


def train_and_evaluate(X_train, X_test, y_train, y_test):
    """Benchmark 4 classic scikit-learn models with 5-Fold Stratified CV + holdout evaluation."""
    models = {
        "Logistic Regression": LogisticRegression(
            max_iter=1000, class_weight="balanced", random_state=42
        ),
        "Decision Tree": DecisionTreeClassifier(
            max_depth=10, min_samples_leaf=10, class_weight="balanced", random_state=42
        ),
        "Random Forest": RandomForestClassifier(
            n_estimators=150,
            max_depth=14,
            min_samples_leaf=2,
            class_weight="balanced",
            random_state=42,
            n_jobs=TRAIN_N_JOBS,
        ),
        "KNN": KNeighborsClassifier(n_neighbors=7, n_jobs=TRAIN_N_JOBS),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    results = {}
    best_cv_auc = -1.0
    best_name = None
    best_pipeline = None
    best_cm = None
    best_roc = None

    for name, clf in models.items():
        pipe = build_pipeline(clf)

        # 5-Fold Stratified Cross-Validation on training set
        cv_scores = cross_validate(
            pipe,
            X_train,
            y_train,
            cv=cv,
            scoring=["roc_auc", "f1", "accuracy"],
            n_jobs=TRAIN_N_JOBS,
        )
        cv_roc_auc = float(np.mean(cv_scores["test_roc_auc"]))
        cv_roc_std = float(np.std(cv_scores["test_roc_auc"]))

        # Fit on full training split and evaluate on untouched 20% holdout test set
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)
        y_prob = pipe.predict_proba(X_test)[:, 1]  # Probability of Default (class 1)

        metrics = {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
            "pr_auc": round(float(average_precision_score(y_test, y_prob)), 4),
            "cv_roc_auc": round(cv_roc_auc, 4),
            "cv_roc_std": round(cv_roc_std, 4),
        }
        results[name] = metrics
        print(f"[{name}] {metrics}")

        if cv_roc_auc > best_cv_auc:
            best_cv_auc = cv_roc_auc
            best_name = name
            best_pipeline = pipe
            tn, fp, fn, tp = confusion_matrix(y_test, y_pred).ravel()
            best_cm = {
                "tn": int(tn),  # Correctly Approved (Non-Default predicted Non-Default)
                "fp": int(fp),  # Falsely Rejected (Non-Default predicted Default)
                "fn": int(fn),  # Falsely Approved (Default predicted Non-Default)
                "tp": int(tp),  # Correctly Rejected (Default predicted Default)
            }
            best_roc = sample_roc_curve(y_test, y_prob)

    print(f"\n[INFO] Best model selected by 5-Fold CV ROC-AUC: {best_name} ({best_cv_auc:.4f})")
    return results, best_name, best_pipeline, best_cm, best_roc


def main():
    df, dataset_summary = load_and_clean(DATA_PATH)
    X = df[RAW_INPUT_COLUMNS]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    dataset_summary["train_rows"] = len(X_train)
    dataset_summary["test_rows"] = len(X_test)

    metrics, best_name, best_pipeline, best_cm, best_roc = train_and_evaluate(
        X_train, X_test, y_train, y_test
    )

    joblib.dump(best_pipeline, os.path.join(MODEL_DIR, "best_model.pkl"), compress=3)
    print("[INFO] Saved model/best_model.pkl")

    payload = {
        "best_model": best_name,
        "selection_metric": "5-Fold Stratified CV ROC-AUC",
        "decision_threshold": 0.50,
        "dataset_summary": dataset_summary,
        "all_models": metrics,
        "confusion_matrix": best_cm,
        "roc_curve": best_roc,
    }
    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump(payload, f, indent=2)

    feat_imp = get_feature_importance(best_pipeline)
    with open(os.path.join(MODEL_DIR, "feature_importance.json"), "w") as f:
        json.dump(feat_imp, f, indent=2)

    print("[INFO] Training complete. Artifacts saved to backend/model/")


if __name__ == "__main__":
    main()
