"""
Generates a fallback synthetic dataset matching the Credit Risk Dataset schema
(backend/data/credit_risk_dataset.csv) for offline testing if the benchmark CSV
is unavailable.
"""
import os
import numpy as np
import pandas as pd

np.random.seed(42)
n = 3000

person_age = np.random.randint(21, 65, n)
person_income = np.random.lognormal(mean=10.9, sigma=0.55, size=n).astype(int)
person_income = np.clip(person_income, 12000, 350000)
person_home_ownership = np.random.choice(
    ["RENT", "MORTGAGE", "OWN", "OTHER"], n, p=[0.50, 0.41, 0.08, 0.01]
)
person_emp_length = np.clip(
    np.random.exponential(scale=4.5, size=n).round(1), 0, person_age - 18
)
loan_intent = np.random.choice(
    ["EDUCATION", "MEDICAL", "VENTURE", "PERSONAL", "DEBTCONSOLIDATION", "HOMEIMPROVEMENT"],
    n,
)
loan_grade = np.random.choice(
    ["A", "B", "C", "D", "E", "F", "G"], n, p=[0.33, 0.32, 0.20, 0.11, 0.03, 0.008, 0.002]
)
loan_amnt = np.clip(
    (person_income * np.random.uniform(0.05, 0.45, n)).astype(int), 1000, 35000
)
grade_rate_base = {"A": 7.5, "B": 10.5, "C": 13.0, "D": 15.5, "E": 17.5, "F": 19.5, "G": 21.0}
loan_int_rate = np.round(
    [grade_rate_base[g] + np.random.normal(0, 1.0) for g in loan_grade], 2
)
loan_percent_income = np.round(loan_amnt / person_income, 2)
cb_person_default_on_file = np.random.choice(["N", "Y"], n, p=[0.82, 0.18])
cb_person_cred_hist_length = np.clip(
    np.random.randint(2, 20, n), 2, person_age - 18
)

# Probabilistic default log-odds (noisy, realistic ~22% default rate)
grade_num = np.array([{"A": 1, "B": 2, "C": 3, "D": 4, "E": 5, "F": 6, "G": 7}[g] for g in loan_grade])
logits = (
    -3.4
    + 4.5 * loan_percent_income
    + 0.45 * (grade_num - 2)
    + 0.8 * (cb_person_default_on_file == "Y").astype(float)
    + 0.6 * (person_home_ownership == "RENT").astype(float)
    - 0.04 * person_emp_length
    + np.random.normal(0, 0.7, n)
)
probs = 1.0 / (1.0 + np.exp(-logits))
loan_status = (np.random.random(n) < probs).astype(int)

df = pd.DataFrame({
    "person_age": person_age,
    "person_income": person_income,
    "person_home_ownership": person_home_ownership,
    "person_emp_length": person_emp_length,
    "loan_intent": loan_intent,
    "loan_grade": loan_grade,
    "loan_amnt": loan_amnt,
    "loan_int_rate": loan_int_rate,
    "loan_status": loan_status,
    "loan_percent_income": loan_percent_income,
    "cb_person_default_on_file": cb_person_default_on_file,
    "cb_person_cred_hist_length": cb_person_cred_hist_length,
})

out_path = os.path.join(os.path.dirname(__file__), "credit_risk_dataset.csv")
df.to_csv(out_path, index=False)
print(f"Generated {out_path} with {len(df)} rows | Default rate: {loan_status.mean():.2%}")
