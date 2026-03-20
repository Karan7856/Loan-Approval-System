"""
ML Training Pipeline — trains multiple models on loan_approval_dataset.csv
Run: python ml/train.py
"""
import pandas as pd
import numpy as np
import joblib
import json
import os
import warnings
warnings.filterwarnings("ignore")

from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline

# ── Paths ──────────────────────────────────────────────────────────────────────
DATA_PATH = os.path.join(os.path.dirname(__file__), "../data/loan_approval_dataset.csv")
MODEL_DIR = os.path.join(os.path.dirname(__file__), "../model")
os.makedirs(MODEL_DIR, exist_ok=True)

# ── Feature definitions ────────────────────────────────────────────────────────
CATEGORICAL_FEATURES = ["education", "self_employed"]
NUMERICAL_FEATURES   = [
    "no_of_dependents", "income_annum", "loan_amount", "loan_term",
    "cibil_score", "residential_assets_value", "commercial_assets_value",
    "luxury_assets_value", "bank_asset_value"
]
TARGET = "loan_status"


def load_and_clean(path: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    # Strip whitespace from column names and string values
    df.columns = df.columns.str.strip()
    for col in df.select_dtypes("object").columns:
        df[col] = df[col].str.strip()

    print(f"[INFO] Loaded dataset: {df.shape}")

    if "loan_id" in df.columns:
        df.drop("loan_id", axis=1, inplace=True)

    # Encode target: Approved=1, Rejected=0
    df[TARGET] = df[TARGET].map({"Approved": 1, "Rejected": 0})
    df.dropna(subset=[TARGET], inplace=True)

    print(f"[INFO] Class distribution:\n{df[TARGET].value_counts()}")
    return df


def build_preprocessor():
    cat_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False))
    ])
    num_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])
    return ColumnTransformer([
        ("cat", cat_pipeline, CATEGORICAL_FEATURES),
        ("num", num_pipeline, NUMERICAL_FEATURES)
    ])


def train_and_evaluate(X_train, X_test, y_train, y_test, preprocessor):
    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced"),
        "Decision Tree":       DecisionTreeClassifier(class_weight="balanced", random_state=42),
        "Random Forest":       RandomForestClassifier(n_estimators=100, class_weight="balanced", random_state=42),
        "KNN":                 KNeighborsClassifier(n_neighbors=5)
    }

    results = {}
    best_f1, best_name, best_pipeline = 0, None, None

    for name, clf in models.items():
        pipe = ImbPipeline([
            ("preprocessor", preprocessor),
            ("smote", SMOTE(random_state=42)),
            ("classifier", clf)
        ])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        metrics = {
            "accuracy":  round(accuracy_score(y_test, y_pred), 4),
            "precision": round(precision_score(y_test, y_pred, zero_division=0), 4),
            "recall":    round(recall_score(y_test, y_pred, zero_division=0), 4),
            "f1_score":  round(f1_score(y_test, y_pred, zero_division=0), 4),
        }
        results[name] = metrics
        print(f"[{name}] {metrics}")

        if metrics["f1_score"] > best_f1:
            best_f1, best_name, best_pipeline = metrics["f1_score"], name, pipe

    print(f"\n[INFO] Best model: {best_name} (F1={best_f1})")
    return results, best_name, best_pipeline


def get_feature_importance(pipeline, preprocessor):
    clf = pipeline.named_steps["classifier"]
    if not hasattr(clf, "feature_importances_"):
        return {}
    ohe = preprocessor.named_transformers_["cat"].named_steps["encoder"]
    cat_names = list(ohe.get_feature_names_out(CATEGORICAL_FEATURES))
    all_names = cat_names + NUMERICAL_FEATURES
    importance = clf.feature_importances_
    if len(importance) == len(all_names):
        return dict(sorted(zip(all_names, importance.tolist()),
                            key=lambda x: x[1], reverse=True))
    return {}


def main():
    df = load_and_clean(DATA_PATH)
    X = df[CATEGORICAL_FEATURES + NUMERICAL_FEATURES]
    y = df[TARGET]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    preprocessor = build_preprocessor()
    metrics, best_name, best_pipeline = train_and_evaluate(
        X_train, X_test, y_train, y_test, preprocessor
    )

    joblib.dump(best_pipeline, os.path.join(MODEL_DIR, "best_model.pkl"))
    print("[INFO] Saved best_model.pkl")

    with open(os.path.join(MODEL_DIR, "metrics.json"), "w") as f:
        json.dump({"best_model": best_name, "all_models": metrics}, f, indent=2)

    feat_imp = get_feature_importance(
        best_pipeline, best_pipeline.named_steps["preprocessor"]
    )
    with open(os.path.join(MODEL_DIR, "feature_importance.json"), "w") as f:
        json.dump(feat_imp, f, indent=2)

    print("[INFO] Training complete. Artifacts saved to /model/")


if __name__ == "__main__":
    main()
