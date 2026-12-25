import { useEffect } from 'react'
import { useLocation, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { IconArrowRight, IconCheckCircle, IconHistory, IconXCircle } from '../components/Icons'

const IMPACT_STYLES = {
  positive: {
    border: 'border-l-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    icon: '▲',
    label: 'Supports Approval',
  },
  negative: {
    border: 'border-l-rose-500',
    badge: 'bg-rose-50 text-rose-700 border-rose-200/80',
    icon: '▼',
    label: 'Increases Risk',
  },
  neutral: {
    border: 'border-l-slate-300',
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: '●',
    label: 'Neutral',
  },
}

const LABELS = {
  person_age: 'Applicant Age',
  person_income: 'Annual Income',
  person_home_ownership: 'Home Ownership',
  person_emp_length: 'Employment Length',
  loan_intent: 'Loan Purpose',
  loan_grade: 'Loan Grade',
  loan_amnt: 'Loan Amount',
  loan_int_rate: 'Interest Rate',
  cb_person_default_on_file: 'Prior Default',
  cb_person_cred_hist_length: 'Credit History',
}

const ENUM_LABELS = {
  RENT: 'Rent',
  MORTGAGE: 'Mortgage',
  OWN: 'Own Outright',
  OTHER: 'Other',
  PERSONAL: 'Personal',
  EDUCATION: 'Education',
  MEDICAL: 'Medical',
  VENTURE: 'Business / Venture',
  HOMEIMPROVEMENT: 'Home Improvement',
  DEBTCONSOLIDATION: 'Debt Consolidation',
}

function formatYears(val) {
  const n = Number(val)
  return `${val} ${n === 1 ? 'yr' : 'yrs'}`
}

function formatInputValue(key, val) {
  if (key === 'person_income' || key === 'loan_amnt') return `$${Number(val).toLocaleString()}`
  if (key === 'loan_int_rate') return `${val}%`
  if (key === 'person_emp_length' || key === 'cb_person_cred_hist_length' || key === 'person_age') {
    return formatYears(val)
  }
  if (key === 'cb_person_default_on_file') return val === 'Y' ? 'Yes' : 'No'
  if (ENUM_LABELS[val]) return ENUM_LABELS[val]
  return String(val)
}

function RadialGauge({ percent, approved }) {
  const radius = 56
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, Number(percent)))
  const offset = circumference - (clamped / 100) * circumference
  const strokeColor = approved ? '#10b981' : '#f43f5e'

  return (
    <div className="relative w-36 h-36 mx-auto shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="12"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.7s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
          {clamped.toFixed(1)}%
        </span>
        <span className="text-[11px] font-medium text-slate-400">Approval</span>
      </div>
    </div>
  )
}

export default function Result() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()

  useEffect(() => {
    if (state?.result) {
      sessionStorage.setItem(
        'lastPrediction',
        JSON.stringify({ ...state, username: user?.username || null })
      )
    }
  }, [state, user?.username])

  let resolvedState = state
  if (!resolvedState?.result) {
    try {
      const raw = sessionStorage.getItem('lastPrediction')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (!parsed.username || parsed.username === user?.username) {
          resolvedState = parsed
        }
      }
    } catch {
      resolvedState = null
    }
  }

  if (!resolvedState?.result) {
    return (
      <div className="min-h-[calc(100vh-61px)] bg-mesh flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-card p-8 text-center max-w-sm">
          <p className="text-slate-600 text-sm mb-4">No prediction result found.</p>
          <Link
            to="/predict"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition"
          >
            Go to Prediction Form
          </Link>
        </div>
      </div>
    )
  }

  const { result, input } = resolvedState

  if (!result.prediction || result.probability == null) {
    return (
      <div className="min-h-[calc(100vh-61px)] bg-mesh flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-card p-8 text-center max-w-sm">
          <p className="text-rose-600 text-sm mb-4">Invalid result data.</p>
          <Link to="/predict" className="text-indigo-600 font-semibold text-sm underline">
            Try again
          </Link>
        </div>
      </div>
    )
  }

  const approved = result.prediction === 'Approved'
  const approvalPct = ((result.approval_probability ?? (approved ? result.probability : 1 - result.probability)) * 100).toFixed(1)
  const defaultPct = ((result.default_risk ?? (approved ? 1 - result.probability : result.probability)) * 100).toFixed(1)

  const confidenceColor = approved
    ? ({ High: 'text-emerald-600', Medium: 'text-amber-600', Low: 'text-rose-600' }[result.confidence] || 'text-slate-700')
    : 'text-slate-800'

  return (
    <div className="min-h-screen bg-mesh py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-up">
        {/* Hero Decision Card */}
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card overflow-hidden">
          <div className={`h-1.5 ${approved ? 'bg-gradient-to-r from-emerald-400 to-teal-500' : 'bg-gradient-to-r from-rose-400 to-red-500'}`} />
          <div className="p-6 sm:p-8 flex flex-col md:flex-row items-center gap-8">
            <RadialGauge percent={approvalPct} approved={approved} />

            <div className="flex-1 text-center md:text-left">
              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3 border ${
                approved
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                {approved ? <IconCheckCircle className="w-3.5 h-3.5" /> : <IconXCircle className="w-3.5 h-3.5" />}
                {approved ? 'Recommended for Approval' : 'High Default Risk — Declined'}
              </div>

              <h1 className="text-3xl font-extrabold text-slate-900">
                Loan {result.prediction}
              </h1>
              <p className="text-slate-500 text-sm mt-1.5 mb-5">
                {result.message}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400 font-medium">Approval Prob.</div>
                  <div className={`text-lg font-extrabold tabular-nums ${approved ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {approvalPct}%
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400 font-medium">Default Risk</div>
                  <div className={`text-lg font-extrabold tabular-nums ${approved ? 'text-slate-800' : 'text-rose-600'}`}>
                    {defaultPct}%
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400 font-medium">Confidence</div>
                  <div className={`text-lg font-extrabold ${confidenceColor}`}>
                    {result.confidence}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[11px] text-slate-400 font-medium">Computed DTI</div>
                  <div className="text-lg font-extrabold text-slate-800 tabular-nums">
                    {result.loan_percent_income != null ? `${(result.loan_percent_income * 100).toFixed(1)}%` : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Key Decision Drivers */}
        {Array.isArray(result.factors) && result.factors.length > 0 && (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-slate-900">Key Decision Drivers</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Primary financial and credit factors evaluated for this application
              </p>
            </div>
            <div className="space-y-3">
              {result.factors.map((f) => {
                const st = IMPACT_STYLES[f.impact] || IMPACT_STYLES.neutral
                return (
                  <div
                    key={f.feature}
                    className={`border border-slate-100 border-l-4 ${st.border} bg-slate-50/50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5`}
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-slate-900">{f.feature}</span>
                        <span className="text-xs font-mono font-semibold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md tabular-nums">
                          {f.value}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{f.detail}</p>
                    </div>
                    <span className={`self-start sm:self-center whitespace-nowrap border px-2.5 py-1 rounded-full text-xs font-semibold ${st.badge}`}>
                      {st.icon} {st.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Application Summary */}
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Application Summary</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
            {Object.entries(input).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">{LABELS[k] || k.replace(/_/g, ' ')}</span>
                <span className="font-semibold text-slate-900 tabular-nums">{formatInputValue(k, v)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate('/predict')}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3.5 rounded-xl shadow-sm hover:shadow-md transition text-sm"
          >
            <span>Run Another Evaluation</span>
            <IconArrowRight className="w-4 h-4" />
          </button>
          <Link
            to="/history"
            className="flex-1 inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold py-3.5 rounded-xl shadow-sm transition text-sm"
          >
            <IconHistory className="w-4 h-4 text-indigo-600" />
            <span>View History</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
