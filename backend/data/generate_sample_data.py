"""
Generates a realistic synthetic loan approval dataset (loan_data.csv).
Run this if you don't have a real dataset.
"""
import pandas as pd
import numpy as np

np.random.seed(42)
n = 614

genders       = np.random.choice(["Male", "Female"], n, p=[0.81, 0.19])
married       = np.random.choice(["Yes", "No"], n, p=[0.65, 0.35])
dependents    = np.random.choice(["0", "1", "2", "3+"], n, p=[0.57, 0.17, 0.16, 0.10])
education     = np.random.choice(["Graduate", "Not Graduate"], n, p=[0.78, 0.22])
self_employed = np.random.choice(["Yes", "No"], n, p=[0.14, 0.86])
app_income    = np.random.randint(1500, 15000, n)
coapp_income  = np.random.choice([0, 1000, 2000, 3000, 4000], n, p=[0.4, 0.2, 0.2, 0.1, 0.1])
loan_amount   = np.random.randint(50, 700, n)
loan_term     = np.random.choice([120, 180, 240, 300, 360, 480], n, p=[0.03, 0.04, 0.04, 0.08, 0.77, 0.04])
credit_hist   = np.random.choice([1.0, 0.0], n, p=[0.84, 0.16])
property_area = np.random.choice(["Urban", "Semiurban", "Rural"], n, p=[0.38, 0.37, 0.25])

# Approval logic: credit history + income are dominant
score = (
    credit_hist * 3
    + (app_income > 4000).astype(int) * 1.5
    + (coapp_income > 0).astype(int) * 0.5
    + (education == "Graduate").astype(int) * 0.5
    + np.random.normal(0, 0.5, n)
)
loan_status = np.where(score >= 3.5, "Y", "N")

# Introduce ~15% missing values in some columns
def add_missing(arr, rate=0.05):
    mask = np.random.random(len(arr)) < rate
    result = arr.astype(object)
    result[mask] = np.nan
    return result

df = pd.DataFrame({
    "Loan_ID":           [f"LP{str(i).zfill(6)}" for i in range(1, n+1)],
    "Gender":            add_missing(genders, 0.02),
    "Married":           add_missing(married, 0.01),
    "Dependents":        add_missing(dependents, 0.02),
    "Education":         education,
    "Self_Employed":     add_missing(self_employed, 0.03),
    "ApplicantIncome":   app_income,
    "CoapplicantIncome": coapp_income,
    "LoanAmount":        add_missing(loan_amount.astype(float), 0.04),
    "Loan_Amount_Term":  add_missing(loan_term.astype(float), 0.02),
    "Credit_History":    add_missing(credit_hist, 0.08),
    "Property_Area":     property_area,
    "Loan_Status":       loan_status,
})

df.to_csv("loan_data.csv", index=False)
print(f"Generated loan_data.csv with {len(df)} rows")
print(df["Loan_Status"].value_counts())
