# Loan Approval Prediction System

AI-powered full-stack web app — React + FastAPI + Random Forest ML.

## Project Structure

```
loan-approval-system/
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── routes/              # predict, history, auth, model_info
│   ├── models/              # Pydantic schemas + SQLAlchemy ORM
│   ├── ml/                  # train.py + predictor.py
│   ├── database/            # SQLite setup
│   ├── data/                # loan_data.csv
│   ├── model/               # best_model.pkl, metrics.json
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/           # Home, PredictForm, Result, History, Insights, Login
│   │   ├── components/      # Navbar
│   │   ├── context/         # AuthContext (JWT)
│   │   └── api/             # axios instance
│   └── .env
└── notebooks/
    └── loan_eda.ipynb       # Full EDA notebook
```

## Run Locally

### Backend
```bash
cd backend
pip install -r requirements.txt
python data/generate_sample_data.py   # skip if you have real data
python ml/train.py                    # trains model, saves to model/
uvicorn main:app --reload --port 8000
```
API docs: http://localhost:8000/docs

### Frontend
```bash
cd frontend
npm install
npm run dev
```
App: http://localhost:5173

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /predict | Loan prediction |
| GET | /history | Past predictions |
| DELETE | /history/{id} | Delete record |
| POST | /auth/register | Register user |
| POST | /auth/login | Login (JWT) |
| GET | /model/metrics | Model comparison |
| GET | /model/feature-importance | Feature scores |

## ML Models Compared

| Model | Accuracy | F1 Score |
|-------|----------|----------|
| Random Forest | ~98.2% | ~98.6% ← selected |
| Decision Tree | ~98.1% | ~98.5% |
| Logistic Regression | ~92.3% | ~93.7% |
| KNN | ~89.6% | ~91.3% |

**Best model: Random Forest** (selected automatically)

## Deployment

### Backend → Render
1. Push `backend/` to GitHub
2. Create Web Service on render.com
3. Build command: `pip install -r requirements.txt && python ml/train.py`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add env vars from `.env`

### Frontend → Vercel/Netlify
1. Push `frontend/` to GitHub
2. Set `VITE_API_URL` to your Render backend URL
3. Build command: `npm run build`, publish dir: `dist`

## Use Your Own Dataset
Replace `backend/data/loan_data.csv` with your CSV.
Required columns: `Gender, Married, Dependents, Education, Self_Employed,
ApplicantIncome, CoapplicantIncome, LoanAmount, Loan_Amount_Term, Credit_History,
Property_Area, Loan_Status (Y/N)`

Then re-run: `python ml/train.py`
