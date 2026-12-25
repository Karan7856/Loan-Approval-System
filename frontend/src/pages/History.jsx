import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import toast from 'react-hot-toast'
import {
  IconChart,
  IconCheckCircle,
  IconHistory,
  IconPlus,
  IconTrash,
  IconXCircle,
} from '../components/Icons'

const INTENT_LABELS = {
  PERSONAL: 'Personal',
  EDUCATION: 'Education',
  MEDICAL: 'Medical',
  VENTURE: 'Venture',
  HOMEIMPROVEMENT: 'Home Improvement',
  DEBTCONSOLIDATION: 'Debt Consolidation',
}

const GRADE_STYLE = {
  A: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  B: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  C: 'bg-amber-50 text-amber-700 border-amber-200',
  D: 'bg-rose-50 text-rose-700 border-rose-200',
  E: 'bg-rose-50 text-rose-700 border-rose-200',
  F: 'bg-rose-50 text-rose-700 border-rose-200',
  G: 'bg-rose-50 text-rose-700 border-rose-200',
}

function formatLocalDate(isoStr) {
  if (!isoStr) return '—'
  const hasTz = /[zZ]|[+-]\d{2}:\d{2}$/.test(isoStr)
  return new Date(hasTz ? isoStr : `${isoStr}Z`).toLocaleDateString()
}

const Badge = ({ value }) => {
  const approved = value === 'Approved'
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
      approved
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
        : 'bg-rose-50 text-rose-700 border-rose-200/80'
    }`}>
      <span className={`w-1.5 h-1.5 rounded-full ${approved ? 'bg-emerald-500' : 'bg-rose-500'}`} />
      {value}
    </span>
  )
}

export default function History() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [confirmId, setConfirmId] = useState(null)

  const fetchHistory = async () => {
    try {
      const { data } = await api.get('/history?limit=50')
      setRecords(data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  const deleteRecord = async (id) => {
    try {
      await api.delete(`/history/${id}`)
      setRecords(prev => prev.filter(r => r.id !== id))
      setConfirmId(null)
      toast.success('Record deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  useEffect(() => { fetchHistory() }, [])

  const approved = records.filter(r => r.prediction === 'Approved').length
  const rejected = records.length - approved
  const approvalRate = records.length > 0 ? ((approved / records.length) * 100).toFixed(0) : '0'

  const filteredRecords = filter === 'All'
    ? records
    : records.filter(r => r.prediction === filter)

  return (
    <div className="min-h-screen bg-mesh py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto animate-fade-up">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Prediction History
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Private credit risk evaluations scoped to your authenticated account.
            </p>
          </div>
          <Link
            to="/predict"
            className="self-start sm:self-center inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm transition"
          >
            <IconPlus className="w-4 h-4" />
            <span>New Evaluation</span>
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Evaluations', val: records.length, icon: IconHistory, tint: 'bg-indigo-50 text-indigo-600' },
            { label: 'Approved', val: approved, icon: IconCheckCircle, tint: 'bg-emerald-50 text-emerald-600' },
            { label: 'Rejected', val: rejected, icon: IconXCircle, tint: 'bg-rose-50 text-rose-600' },
            { label: 'Approval Rate', val: `${approvalRate}%`, icon: IconChart, tint: 'bg-sky-50 text-sky-600' },
          ].map(({ label, val, icon: Icon, tint }) => (
            <div key={label} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card flex items-center justify-between">
              <div>
                <div className="text-xs font-medium text-slate-500">{label}</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{val}</div>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tint}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          ))}
        </div>

        {/* Filter Pills */}
        {!loading && records.length > 0 && (
          <div className="flex items-center gap-2 mb-4">
            {['All', 'Approved', 'Rejected'].map((tab) => {
              const count = tab === 'All' ? records.length : tab === 'Approved' ? approved : rejected
              const active = filter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab} <span className={`ml-1 tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>{count}</span>
                </button>
              )
            })}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card py-20 text-center text-slate-400 text-sm">
            Loading your history...
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card py-20 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
              <IconHistory className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 mb-1">No evaluations yet</h3>
            <p className="text-slate-500 text-sm mb-5">Run your first credit risk check to see it saved here.</p>
            <Link
              to="/predict"
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-sm transition"
            >
              <IconPlus className="w-4 h-4" />
              <span>Check Eligibility</span>
            </Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-slate-50/90 border-b border-slate-200/70 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
                  <tr>
                    {['#', 'Age', 'Income', 'Loan', 'DTI', 'Grade', 'APR', 'Purpose', 'Result', 'Risk', 'Date', 'Action'].map(h => (
                      <th key={h} className="px-3 py-3.5 text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r) => {
                    const riskPct = (r.default_risk ?? 0) * 100
                    const riskBar = riskPct >= 50 ? 'bg-rose-500' : riskPct >= 25 ? 'bg-amber-500' : 'bg-emerald-500'
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-3 py-3.5 text-slate-400 tabular-nums">{r.id}</td>
                        <td className="px-3 py-3.5 text-slate-700 tabular-nums">{r.person_age}</td>
                        <td className="px-3 py-3.5 text-slate-900 font-medium whitespace-nowrap tabular-nums">
                          ${r.person_income?.toLocaleString()}
                        </td>
                        <td className="px-3 py-3.5 text-slate-900 font-medium whitespace-nowrap tabular-nums">
                          ${r.loan_amnt?.toLocaleString()}
                        </td>
                        <td className="px-3 py-3.5 text-slate-700 whitespace-nowrap tabular-nums">
                          {((r.loan_percent_income || 0) * 100).toFixed(1)}%
                        </td>
                        <td className="px-3 py-3.5">
                          <span className={`inline-block border text-xs font-bold px-2 py-0.5 rounded-md ${GRADE_STYLE[r.loan_grade] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {r.loan_grade}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-slate-700 whitespace-nowrap tabular-nums">{r.loan_int_rate}%</td>
                        <td className="px-3 py-3.5 text-slate-700 whitespace-nowrap">{INTENT_LABELS[r.loan_intent] || r.loan_intent}</td>
                        <td className="px-3 py-3.5 whitespace-nowrap"><Badge value={r.prediction} /></td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden hidden sm:block">
                              <div className={`h-full rounded-full ${riskBar}`} style={{ width: `${Math.min(riskPct, 100)}%` }} />
                            </div>
                            <span className="text-xs font-semibold text-slate-700 tabular-nums">
                              {riskPct.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-slate-400 text-xs whitespace-nowrap tabular-nums">
                          {formatLocalDate(r.created_at)}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {confirmId === r.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => deleteRecord(r.id)}
                                className="bg-rose-600 hover:bg-rose-700 text-white text-xs px-2.5 py-1 rounded-lg font-semibold transition"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmId(null)}
                                className="text-slate-500 hover:text-slate-800 text-xs px-1.5 py-1 font-medium"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmId(r.id)}
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 text-xs font-medium px-2 py-1 rounded-lg hover:bg-rose-50 transition"
                            >
                              <IconTrash className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={12} className="px-3 py-10 text-center text-slate-400 text-sm">
                        No {filter.toLowerCase()} records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
