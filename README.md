<div align="center">

# LoanAI — Credit Risk & Loan Underwriting Platform

Full-stack machine learning application for real-time loan approval prediction, default risk scoring, and counterfactual decision explainability.

[![CI](https://github.com/Karan7856/Loan-Approval-System/actions/workflows/ci.yml/badge.svg)](https://github.com/Karan7856/Loan-Approval-System/actions/workflows/ci.yml)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://loan-approval-system-opal.vercel.app)
[![API Docs](https://img.shields.io/badge/API%20Docs-Render-46E3B7?logo=render&logoColor=0f172a)](https://loan-approval-system-0aq6.onrender.com/docs)
![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React 18](https://img.shields.io/badge/React-18%20%2B%20Vite-61DAFB?logo=react&logoColor=0f172a)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML%20Pipeline-F7931E?logo=scikitlearn&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-4f46e5.svg)

**[Try the Live App](https://loan-approval-system-opal.vercel.app)** · **[Interactive Swagger API](https://loan-approval-system-0aq6.onrender.com/docs)**

</div>

---

## Overview

**LoanAI** evaluates retail loan applications using a leakage-free `scikit-learn` pipeline trained on the **32,581-row Credit Risk Dataset** (OpenML ID `43454`). Instead of opaque black-box predictions, every evaluation returns an **approval probability**, **estimated default risk**, **confidence tier**, and **model-faithful decision drivers** computed via batched counterfactual sensitivity analysis.

### Key Engineering Highlights
- **Real-World Data Hygiene**: Removed **165 exact duplicates** before splitting (preventing train/test leakage) and filtered **7 domain-impossible outliers** (`person_age > 100`, `person_emp_length > 60`), yielding **32,409 cleaned records** (`21.87%` default rate).
- **Unified In-Pipeline Feature Engineering**: Custom `CreditFeatureEngineer` transformer derives `loan_percent_income` (DTI), `annual_interest_burden`, `income_to_loan_ratio`, and ordinal `loan_grade_num` inside the serialized pipeline—eliminating training/serving skew.
- **Cross-Validated Model Selection**: Benchmarked 4 classic `scikit-learn` classifiers using **5-Fold Stratified Cross-Validation**, selecting **Random Forest** by CV ROC-AUC (`92.95% ± 0.46%` CV ROC-AUC, `93.48%` holdout ROC-AUC).
- **Model-Faithful Explainability**: `predictor.py` computes single-feature counterfactual perturbations in one batched `predict_proba()` call across 8 borrower/loan factors so explanations always align with the model's actual prediction.
- **Hardened Backend & Security**: Server-enforced Bearer JWT auth across `/predict` and `/history`, case-insensitive username/email uniqueness, `IntegrityError` rollback guards, strict cross-field & `allow_inf_nan=False` Pydantic v2 validation, UTC-normalized timestamps, and thread-safe lazy model loading.
- **FinTech React + Recharts UI**: Responsive Slate/Indigo interface featuring a live underwriting snapshot sidebar, animated SVG radial approval gauge, interactive ROC curve & confusion matrix, per-user filterable history table, and 3 one-click demo presets.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 18 + Vite + Tailwind)"]
        UI["Pages: Home, Login, Predict, Result, History, Insights"]
        Axios["Axios Client (60s Timeout + Bearer JWT + 401 Expiry)"]
        UI --> Axios
    end

    subgraph API["FastAPI Backend (Python 3.11)"]
        Auth["Auth Router (/auth/register, /auth/login, JWT Guard)"]
        Predict["Predict Router (/predict)"]
        History["History Router (/history, DELETE /history/{id})"]
        ModelInfo["Model Info (/model/metrics, /model/feature-importance)"]
        Predictor["LoanPredictor Singleton (Counterfactual Drivers)"]
        Auth --> Predict
        Auth --> History
        Predict --> Predictor
    end

    subgraph Data["ML Artifacts & Database"]
        Pipeline["best_model.pkl (Compressed sklearn Pipeline)"]
        Metrics["metrics.json & feature_importance.json"]
        DB[("SQLite (Local) / PostgreSQL (Prod)")]
    end

    Axios -->|"HTTPS JSON"| Auth
    Axios -->|"Bearer Token"| Predict
    Axios -->|"Bearer Token"| History
    Axios -->|"Public GET"| ModelInfo
    Predictor --> Pipeline
    ModelInfo --> Metrics
    Auth --> DB
    Predict --> DB
    History --> DB
```

---

## ML Model Benchmarks

Evaluated on **32,409 cleaned records** (`25,927` train / `6,482` untouched stratified holdout test set) using a standard `0.50` probability cutoff:

| Model | 5-Fold CV ROC-AUC | Test ROC-AUC | PR-AUC | Accuracy | Precision | Recall | F1 (Default) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Random Forest** *(selected)* | **92.95% ± 0.46%** | **93.48%** | **88.82%** | **93.09%** | **93.15%** | **73.84%** | **82.38%** |
| Decision Tree | 91.66% ± 0.12% | 91.94% | 86.90% | 90.84% | 80.21% | 77.15% | 78.65% |
| KNN (`k=7`) | 86.68% ± 0.16% | 86.95% | 75.23% | 89.11% | 86.33% | 59.66% | 70.56% |
| Logistic Regression | 86.77% ± 0.48% | 86.89% | 69.04% | 79.37% | 51.87% | 79.20% | 62.68% |

### Holdout Confusion Matrix (Random Forest, `n = 6,482`)

| | Predicted Non-Default (Approve) | Predicted Default (Reject) |
| :--- | :---: | :---: |
| **Actual Non-Default** | **4,987** (TN — Correctly Approved) | **77** (FP — Falsely Rejected) |
| **Actual Default** | **371** (FN — Missed Default) | **1,047** (TP — Correctly Rejected) |

---

## Repository Structure

```text
Loan-Approval-System/
├── .github/
│   └── workflows/
│       └── ci.yml                  # Automated CI: ML train, unit tests, frontend build
├── backend/
│   ├── data/
│   │   ├── credit_risk_dataset.csv # 32,581-row Credit Risk Dataset (OpenML 43454)
│   │   └── generate_sample_data.py # Synthetic fallback generator
│   ├── database/
│   │   └── db.py                   # SQLAlchemy 2.0 setup (SQLite + PostgreSQL-ready)
│   ├── ml/
│   │   ├── features.py             # Shared CreditFeatureEngineer sklearn transformer
│   │   ├── train.py                # 5-Fold Stratified CV training & artifact export
│   │   └── predictor.py            # Thread-safe loader & counterfactual risk drivers
│   ├── model/                      # Generated artifacts (gitignored, built on deploy)
│   ├── models/
│   │   ├── db_models.py            # User & PredictionRecord ORM models
│   │   └── schemas.py              # Pydantic v2 schemas & cross-field validation
│   ├── routes/
│   │   ├── auth.py                 # Register, login, Bcrypt & HS256 JWT guard
│   │   ├── predict.py              # POST /predict (authenticated, user-scoped)
│   │   ├── history.py              # GET/DELETE /history (authenticated, user-scoped)
│   │   └── model_info.py           # GET /model/metrics & /model/feature-importance
│   ├── tests/
│   │   └── test_api_and_ml.py      # 10 automated API, auth, validation & ML tests
│   ├── .env.example                # Backend environment variable template
│   ├── main.py                     # FastAPI entry point, lifespan loader & CORS
│   ├── requirements.txt            # Lean pure scikit-learn dependencies
│   └── runtime.txt                 # Python 3.11.9 runtime pin
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── api/axios.js            # Axios client (60s cold-start timeout + JWT/401)
│   │   ├── components/             # Navbar, ProtectedRoute, ErrorBoundary, Icons
│   │   ├── context/AuthContext.jsx # Base64URL JWT decoding & scoped session state
│   │   ├── pages/                  # Home, Login, PredictForm, Result, History, Insights
│   │   ├── App.jsx                 # Routes, ScrollToTop, Toast config, 404 page
│   │   ├── index.css               # Tailwind layers, ambient mesh, animations
│   │   └── main.jsx
│   ├── .env.example                # Frontend environment variable template
│   ├── index.html                  # Google Fonts (Plus Jakarta Sans & Inter)
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json                 # SPA rewrite configuration
│   └── vite.config.js
├── notebooks/
│   └── loan_eda.ipynb              # Full EDA on credit_risk_dataset.csv
├── .gitignore
├── LICENSE                         # MIT License
├── README.md
└── render.yaml                     # Render Blueprint config (rootDir: backend)
```

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | Public | Health check & model readiness status |
| `POST` | `/auth/register` | Public | Register a new user account |
| `POST` | `/auth/login` | Public | Authenticate and receive HS256 Bearer JWT |
| `POST` | `/predict` | Bearer JWT | Score loan approval/default risk & return decision drivers |
| `GET` | `/history` | Bearer JWT | Retrieve authenticated user's evaluations (newest first) |
| `DELETE` | `/history/{id}` | Bearer JWT | Delete a record owned by the authenticated user |
| `GET` | `/model/metrics` | Public | CV/test metrics, ROC curve points & confusion matrix |
| `GET` | `/model/feature-importance` | Public | Normalized feature importance scores |

Interactive Swagger documentation is available at `http://localhost:8000/docs`.

---

## Local Development

### 1. Backend
```bash
cd backend
cp .env.example .env
pip install -r requirements.txt
python ml/train.py
uvicorn main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Automated Tests & Build
```bash
# Run all 10 backend, security, validation & ML regression tests
python -m unittest discover -s backend/tests -v

# Build production frontend bundle
npm --prefix frontend run build
```

---

## Deployment

### Backend → Render
1. Connect this repository on [Render](https://render.com) — Render automatically detects the root [`render.yaml`](render.yaml) Blueprint (`rootDir: backend`, `TRAIN_N_JOBS=1`).
2. After deploying the frontend, update `ALLOWED_ORIGINS` in Render to your Vercel origin (e.g., `https://your-app.vercel.app`, no trailing slash).
3. *(Optional)* Attach a managed PostgreSQL instance and set `DATABASE_URL` for persistent production storage (`postgres://` URLs are automatically normalized for SQLAlchemy 2.0).

### Frontend → Vercel
1. Import this repository on [Vercel](https://vercel.com) with **Root Directory** set to `frontend`.
2. Add environment variable `VITE_API_URL` pointing to your Render backend URL.
3. Deploy — `vercel.json` handles client-side SPA routing automatically.

---

## License

Released under the [MIT License](LICENSE).
