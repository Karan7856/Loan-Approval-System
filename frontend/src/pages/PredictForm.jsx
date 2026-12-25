import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { IconArrowRight, IconSliders, IconSparkles } from '../components/Icons'

const INITIAL = {
  person_age: '',
  person_income: '',
  person_home_ownership: 'RENT',
  person_emp_length: '',
  loan_intent: 'PERSONAL',
  loan_grade: 'B',
  loan_amnt: '',
  loan_int_rate: '10.99',
  cb_person_default_on_file: 'N',
  cb_person_cred_hist_length: '',
}

const PRESETS = [
  {
    label: 'Prime Borrower',
    desc: 'Low DTI · Grade A',
    dot: 'bg-emerald-500',
    cls: 'border-emerald-200/80 hover:border-emerald-300 hover:bg-emerald-50/60',
    data: {
      person_age: '34',
      person_income: '95000',
      person_home_ownership: 'MORTGAGE',
      person_emp_length: '8',
      loan_intent: 'HOMEIMPROVEMENT',
      loan_grade: 'A',
      loan_amnt: '10000',
      loan_int_rate: '7.49',
      cb_person_default_on_file: 'N',
      cb_person_cred_hist_length: '9',
    },
  },
  {
    label: 'Borderline Applicant',
    desc: 'Moderate DTI · Grade C',
    dot: 'bg-amber-500',
    cls: 'border-amber-200/80 hover:border-amber-300 hover:bg-amber-50/60',
    data: {
      person_age: '26',
      person_income: '46000',
      person_home_ownership: 'RENT',
      person_emp_length: '2',
      loan_intent: 'DEBTCONSOLIDATION',
      loan_grade: 'C',
      loan_amnt: '12500',
      loan_int_rate: '13.49',
      cb_person_default_on_file: 'N',
      cb_person_cred_hist_length: '4',
    },
  },
  {
    label: 'High-Risk Profile',
    desc: 'High DTI · Prior Default',
    dot: 'bg-rose-500',
    cls: 'border-rose-200/80 hover:border-rose-300 hover:bg-rose-50/60',
    data: {
      person_age: '23',
      person_income: '28000',
      person_home_ownership: 'RENT',
      person_emp_length: '1',
      loan_intent: 'MEDICAL',
      loan_grade: 'E',
      loan_amnt: '12000',
      loan_int_rate: '17.99',
      cb_person_default_on_file: 'Y',
      cb_person_cred_hist_length: '2',
    },
  },
]

const INTENT_OPTIONS = [
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'MEDICAL', label: 'Medical' },
  { value: 'VENTURE', label: 'Business / Venture' },
  { value: 'HOMEIMPROVEMENT', label: 'Home Improvement' },
  { value: 'DEBTCONSOLIDATION', label: 'Debt Consolidation' },
]

const HOME_OPTIONS = [
  { value: 'RENT', label: 'Rent' },
  { value: 'MORTGAGE', label: 'Mortgage' },
  { value: 'OWN', label: 'Own Outright' },
  { value: 'OTHER', label: 'Other' },
]

const GRADE_STYLE = {
  A: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  B: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  C: 'bg-amber-50 text-amber-700 border-amber-200',
  D: 'bg-rose-50 text-rose-700 border-rose-200',
  E: 'bg-rose-50 text-rose-700 border-rose-200',
  F: 'bg-rose-50 text-rose-700 border-rose-200',
  G: 'bg-rose-50 text-rose-700 border-rose-200',
}

const Field = ({ id, label, hint, error, children }) => (
  <div className="flex flex-col gap-1">
    <label htmlFor={id} className="text-xs font-semibold text-slate-700">{label}</label>
    <span className="text-[11px] text-slate-400">{hint}</span>
    {children}
    {error && <span className="text-xs font-medium text-rose-600 mt-0.5">{error}</span>}
  </div>
)

const Select = ({ id, name, value, onChange, options }) => (
  <select
    id={id}
    name={name}
    value={value}
    onChange={onChange}
    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
  >
    {options.map(o => {
      const val = typeof o === 'string' ? o : o.value
      const lbl = typeof o === 'string' ? o : o.label
      return <option key={val} value={val}>{lbl}</option>
    })}
  </select>
)

const NumInput = ({ id, name, value, onChange, placeholder, min = '0', max, step = 'any', prefix, suffix, hasError }) => {
  const integerOnly = step === '1'
  return (
    <div className="relative">
      {prefix && (
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400 pointer-events-none">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        min={min}
        max={max}
        step={step}
        onKeyDown={(e) => {
          if (['-', 'e', 'E', '+'].includes(e.key)) e.preventDefault()
          if (integerOnly && ['.', ','].includes(e.key)) e.preventDefault()
        }}
        onPaste={(e) => {
          e.preventDefault()
          const raw = e.clipboardData.getData('text')
          const cleaned = raw.replace(/[$,%\s,]/g, '')
          const pattern = integerOnly ? /^\d+$/ : /^\d+\.?\d*$/
          if (pattern.test(cleaned)) {
            onChange({ target: { name, value: cleaned } })
          }
        }}
        className={`w-full border rounded-xl py-2.5 text-sm text-slate-900 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 transition ${
          prefix ? 'pl-8' : 'pl-3.5'
        } ${suffix ? 'pr-11' : 'pr-3.5'} ${
          hasError
            ? 'border-rose-400 focus:ring-rose-500/20 focus:border-rose-500'
            : 'border-slate-200 focus:ring-indigo-500/20 focus:border-indigo-500'
        }`}
      />
      {suffix && (
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400 pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  )
}

function validate(form) {
  const errors = {}
  const ageStr = String(form.person_age).trim()
  const age = parseInt(ageStr, 10)
  if (!ageStr) errors.person_age = 'Required'
  else if (!/^\d+$/.test(ageStr)) errors.person_age = 'Must be a whole number'
  else if (age < 18 || age > 100) errors.person_age = 'Must be between 18 and 100'

  const income = parseFloat(form.person_income)
  if (!form.person_income) errors.person_income = 'Required'
  else if (!Number.isFinite(income) || income <= 0) errors.person_income = 'Must be greater than 0'
  else if (income > 100_000_000) errors.person_income = 'Cannot exceed $100,000,000'

  const emp = parseFloat(form.person_emp_length)
  const maxYears = /^\d+$/.test(ageStr) && age >= 18 ? age - 14 : 60
  if (form.person_emp_length === '') errors.person_emp_length = 'Required'
  else if (!Number.isFinite(emp) || emp < 0 || emp > 60) errors.person_emp_length = 'Must be between 0 and 60 years'
  else if (/^\d+$/.test(ageStr) && age >= 18 && emp > maxYears) errors.person_emp_length = `Cannot exceed age minus 14 (${maxYears} yrs)`

  const loan = parseFloat(form.loan_amnt)
  if (!form.loan_amnt) errors.loan_amnt = 'Required'
  else if (!Number.isFinite(loan) || loan <= 0) errors.loan_amnt = 'Must be greater than 0'
  else if (loan > 50_000_000) errors.loan_amnt = 'Cannot exceed $50,000,000'

  const rate = parseFloat(form.loan_int_rate)
  if (form.loan_int_rate === '') errors.loan_int_rate = 'Required'
  else if (!Number.isFinite(rate) || rate < 0 || rate > 40) errors.loan_int_rate = 'Must be between 0% and 40%'

  const credStr = String(form.cb_person_cred_hist_length).trim()
  const credHist = parseInt(credStr, 10)
  if (credStr === '') errors.cb_person_cred_hist_length = 'Required'
  else if (!/^\d+$/.test(credStr)) errors.cb_person_cred_hist_length = 'Must be a whole number'
  else if (credHist < 0 || credHist > 60) errors.cb_person_cred_hist_length = 'Must be between 0 and 60 years'
  else if (/^\d+$/.test(ageStr) && age >= 18 && credHist > maxYears) errors.cb_person_cred_hist_length = `Cannot exceed age minus 14 (${maxYears} yrs)`

  return errors
}

export default function PredictForm() {
  const [form, setForm] = useState(INITIAL)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }))
    setErrors(prev => ({ ...prev, [e.target.name]: undefined }))
  }

  const applyPreset = (presetData) => {
    setForm(presetData)
    setErrors({})
  }

  const incomeNum = parseFloat(form.person_income)
  const loanNum = parseFloat(form.loan_amnt)
  const rateNum = parseFloat(form.loan_int_rate)
  const liveDti = incomeNum > 0 && loanNum > 0 ? loanNum / incomeNum : null
  const coverage = incomeNum > 0 && loanNum > 0 ? incomeNum / loanNum : null
  const estInterest = loanNum > 0 && rateNum >= 0 ? loanNum * (rateNum / 100) : null

  const dtiPct = liveDti !== null ? Math.min((liveDti / 0.30) * 100, 100) : 0
  const dtiMeta =
    liveDti == null
      ? { bar: 'bg-slate-200', text: 'text-slate-400', label: 'Awaiting input', pct: 0 }
      : liveDti >= 0.30
        ? { bar: 'bg-rose-500', text: 'text-rose-600', label: 'High Burden', pct: dtiPct }
        : liveDti <= 0.15
          ? { bar: 'bg-emerald-500', text: 'text-emerald-600', label: 'Healthy', pct: dtiPct }
          : { bar: 'bg-amber-500', text: 'text-amber-600', label: 'Moderate', pct: dtiPct }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting.current) return
    const errs = validate(form)
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      toast.error('Please fix the highlighted fields before submitting')
      return
    }
    submitting.current = true
    setLoading(true)
    try {
      const payload = {
        person_age: parseInt(form.person_age, 10),
        person_income: parseFloat(form.person_income),
        person_home_ownership: form.person_home_ownership,
        person_emp_length: parseFloat(form.person_emp_length),
        loan_intent: form.loan_intent,
        loan_grade: form.loan_grade,
        loan_amnt: parseFloat(form.loan_amnt),
        loan_int_rate: parseFloat(form.loan_int_rate),
        cb_person_default_on_file: form.cb_person_default_on_file,
        cb_person_cred_hist_length: parseInt(form.cb_person_cred_hist_length, 10),
      }
      const { data } = await api.post('/predict', payload)
      navigate('/result', { state: { result: data, input: payload } })
    } catch (err) {
      const detail = err.response?.data?.detail
      if (Array.isArray(detail)) {
        detail.forEach(item => {
          const field = item.field || item.loc?.slice(-1)[0] || 'Field'
          const message = item.message || item.msg || 'Invalid value'
          toast.error(`${field}: ${message}`)
        })
      } else {
        toast.error(detail || err.message || 'Prediction failed. Is the backend running?')
      }
    } finally {
      setLoading(false)
      submitting.current = false
    }
  }

  return (
    <div className="min-h-screen bg-mesh py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto animate-fade-up">
        {/* Page Header */}
        <div className="mb-7">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full mb-3">
            <IconSliders className="w-3.5 h-3.5" />
            Credit Underwriting Form
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Loan Eligibility Check
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Complete the borrower and loan profile below, or start with a one-click demo scenario.
          </p>
        </div>

        {/* Preset Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7">
          {PRESETS.map(p => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p.data)}
              className={`bg-white border rounded-2xl px-4 py-3 text-left shadow-sm transition flex items-center justify-between ${p.cls}`}
            >
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                  {p.label}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 pl-4">{p.desc}</div>
              </div>
              <span className="text-xs font-semibold text-indigo-600">Use →</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Form Card */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-8 bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-8 space-y-8"
          >
            {/* Section 1 */}
            <div>
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <h2 className="text-base font-bold text-slate-900">Borrower Profile</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field id="person_age" label="Applicant Age" hint="18 – 100 years" error={errors.person_age}>
                  <NumInput id="person_age" name="person_age" value={form.person_age} onChange={handleChange} placeholder="e.g. 29" min="18" max="100" step="1" suffix="yrs" hasError={!!errors.person_age} />
                </Field>

                <Field id="person_income" label="Annual Income" hint="Gross yearly income in USD" error={errors.person_income}>
                  <NumInput id="person_income" name="person_income" value={form.person_income} onChange={handleChange} placeholder="e.g. 65000" min="1" prefix="$" hasError={!!errors.person_income} />
                </Field>

                <Field id="person_home_ownership" label="Home Ownership" hint="Current housing status">
                  <Select id="person_home_ownership" name="person_home_ownership" value={form.person_home_ownership} onChange={handleChange} options={HOME_OPTIONS} />
                </Field>

                <Field id="person_emp_length" label="Employment Length" hint="0 – 60 years" error={errors.person_emp_length}>
                  <NumInput id="person_emp_length" name="person_emp_length" value={form.person_emp_length} onChange={handleChange} placeholder="e.g. 5" min="0" max="60" step="0.5" suffix="yrs" hasError={!!errors.person_emp_length} />
                </Field>
              </div>
            </div>

            {/* Section 2 */}
            <div>
              <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
                <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  2
                </span>
                <h2 className="text-base font-bold text-slate-900">Loan & Credit Terms</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field id="loan_intent" label="Loan Purpose" hint="Intended use of funds">
                  <Select id="loan_intent" name="loan_intent" value={form.loan_intent} onChange={handleChange} options={INTENT_OPTIONS} />
                </Field>

                <Field id="loan_grade" label="Credit / Loan Grade" hint="A (Prime) → G (Subprime)">
                  <Select id="loan_grade" name="loan_grade" value={form.loan_grade} onChange={handleChange} options={['A', 'B', 'C', 'D', 'E', 'F', 'G']} />
                </Field>

                <Field id="loan_amnt" label="Requested Loan Amount" hint="USD (typical: $1,000 – $35,000)" error={errors.loan_amnt}>
                  <NumInput id="loan_amnt" name="loan_amnt" value={form.loan_amnt} onChange={handleChange} placeholder="e.g. 10000" min="1" prefix="$" hasError={!!errors.loan_amnt} />
                </Field>

                <Field id="loan_int_rate" label="Interest Rate (APR)" hint="Annual rate (typical: 5.5% – 23%)" error={errors.loan_int_rate}>
                  <NumInput id="loan_int_rate" name="loan_int_rate" value={form.loan_int_rate} onChange={handleChange} placeholder="e.g. 10.99" min="0" max="40" step="0.01" suffix="%" hasError={!!errors.loan_int_rate} />
                </Field>

                <Field id="cb_person_default_on_file" label="Prior Default on File" hint="Historical credit bureau default">
                  <Select
                    id="cb_person_default_on_file"
                    name="cb_person_default_on_file"
                    value={form.cb_person_default_on_file}
                    onChange={handleChange}
                    options={[
                      { value: 'N', label: 'No — Clean History' },
                      { value: 'Y', label: 'Yes — Historical Default' },
                    ]}
                  />
                </Field>

                <Field id="cb_person_cred_hist_length" label="Credit History Length" hint="Years since first credit line" error={errors.cb_person_cred_hist_length}>
                  <NumInput id="cb_person_cred_hist_length" name="cb_person_cred_hist_length" value={form.cb_person_cred_hist_length} onChange={handleChange} placeholder="e.g. 6" min="0" max="60" step="1" suffix="yrs" hasError={!!errors.cb_person_cred_hist_length} />
                </Field>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-xl shadow-sm hover:shadow-md transition flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Evaluating Application...</span>
                </>
              ) : (
                <>
                  <IconSparkles className="w-4 h-4" />
                  <span>Predict Loan Approval</span>
                  <IconArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Right: Sticky Live Snapshot Sidebar */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Live Underwriting Snapshot</h3>
              <p className="text-xs text-slate-400 mt-0.5">Updates automatically as you type</p>
            </div>

            {/* DTI Bar */}
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-slate-500">Debt-to-Income (DTI)</span>
                <span className={`text-xs font-semibold ${dtiMeta.text}`}>{dtiMeta.label}</span>
              </div>
              <div className="text-3xl font-extrabold text-slate-900 tabular-nums mb-3">
                {liveDti !== null ? `${(liveDti * 100).toFixed(1)}%` : '—'}
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${dtiMeta.bar}`}
                  style={{ width: `${dtiMeta.pct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 mt-1.5">
                <span>0%</span>
                <span>15% Ideal</span>
                <span>30%+ High</span>
              </div>
            </div>

            {/* Live Derived Metrics */}
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-500 text-xs">Est. Annual Interest</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {estInterest !== null ? `$${Math.round(estInterest).toLocaleString()}/yr` : '—'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-500 text-xs">Income-to-Loan Coverage</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {coverage !== null ? `${coverage.toFixed(2)}×` : '—'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-500 text-xs">Credit Grade</span>
                <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${GRADE_STYLE[form.loan_grade] || ''}`}>
                  Grade {form.loan_grade}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-500 text-xs">Prior Default</span>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  form.cb_person_default_on_file === 'Y'
                    ? 'bg-rose-50 text-rose-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}>
                  {form.cb_person_default_on_file === 'Y' ? 'Yes — Flagged' : 'Clean Record'}
                </span>
              </div>
            </div>

            <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 text-xs text-indigo-800 leading-relaxed">
              Evaluated by a <strong>Random Forest</strong> model (93.5% Test ROC-AUC) with automatic feature engineering inside the pipeline.
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
