import { useState, useEffect } from 'react'
import api from '../api/axios'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { IconAlert, IconSparkles } from '../components/Icons'

function prettyFeatureName(raw) {
  return raw
    .replace(/^person_home_ownership_/, 'Home: ')
    .replace(/^loan_intent_/, 'Intent: ')
    .replace(/^cb_person_default_on_file_/, 'Prior Default: ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
}

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '12px',
  boxShadow: '0 8px 24px -4px rgba(15, 23, 42, 0.12)',
  fontSize: '12px',
}

export default function Insights() {
  const [metrics, setMetrics] = useState(null)
  const [importance, setImportance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get('/model/metrics').catch(() => null),
      api.get('/model/feature-importance').catch(() => null),
    ]).then(([m, f]) => {
      if (m) setMetrics(m.data)
      if (f) setImportance(f.data)
      if (!m || !f) setError(true)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-61px)] bg-mesh flex items-center justify-center text-slate-400 text-sm">
        Loading model analytics...
      </div>
    )
  }

  const modelData = metrics
    ? Object.entries(metrics.all_models).map(([name, vals]) => ({ name, ...vals }))
    : []

  const featureData = importance
    ? Object.entries(importance).slice(0, 10).map(([name, value]) => ({
        name: prettyFeatureName(name).slice(0, 24),
        importance: parseFloat((value * 100).toFixed(2)),
      }))
    : []

  const ds = metrics?.dataset_summary
  const cm = metrics?.confusion_matrix
  const rocData = metrics?.roc_curve || []
  const totalTest = cm ? cm.tn + cm.fp + cm.fn + cm.tp : 0
  const pctOfTest = (n) => (totalTest > 0 ? `${((n / totalTest) * 100).toFixed(1)}%` : '0%')

  return (
    <div className="min-h-screen bg-mesh py-8 sm:py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6 animate-fade-up">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Model Insights & Evaluation
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              5-Fold Stratified Cross-Validation & holdout benchmarks on the 32.5k Credit Risk Dataset.
            </p>
          </div>
          {metrics?.best_model && (
            <span className="self-start sm:self-auto inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200/80 px-3.5 py-1.5 rounded-full text-xs font-bold">
              <IconSparkles className="w-3.5 h-3.5" />
              Selected: {metrics.best_model}
            </span>
          )}
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-5 text-sm flex items-start gap-3">
            <IconAlert className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              Unable to load model metrics from the backend. Make sure the FastAPI server is running and{' '}
              <code className="font-mono bg-rose-100 px-1.5 py-0.5 rounded">python ml/train.py</code> has been executed.
            </div>
          </div>
        )}

        {/* Dataset Summary KPIs */}
        {ds && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ['Cleaned Records', ds.cleaned_rows?.toLocaleString(), `${ds.duplicates_removed} dupes & ${ds.outliers_removed} outliers removed`],
              ['Default Rate', `${(ds.default_rate * 100).toFixed(1)}%`, `${(ds.approval_rate * 100).toFixed(1)}% non-default`],
              ['Train / Test Split', `${ds.train_rows?.toLocaleString()} / ${ds.test_rows?.toLocaleString()}`, 'Stratified 80 / 20'],
              ['Decision Cutoff', '0.50', 'Standard probability threshold'],
            ].map(([title, val, sub]) => (
              <div key={title} className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{val}</div>
                <div className="text-xs text-slate-500 mt-1">{sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* Model Comparison Chart + Table */}
        {metrics && (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Model Benchmark Comparison</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Selection metric: {metrics.selection_metric || '5-Fold Stratified CV ROC-AUC'}
                </p>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modelData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                <YAxis domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="roc_auc" fill="#4f46e5" name="Test ROC-AUC" radius={[6, 6, 0, 0]} />
                <Bar dataKey="accuracy" fill="#10b981" name="Accuracy" radius={[6, 6, 0, 0]} />
                <Bar dataKey="f1_score" fill="#8b5cf6" name="Default F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pr_auc" fill="#f59e0b" name="PR-AUC" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>

            <div className="overflow-x-auto mt-6 border-t border-slate-100 pt-5">
              <table className="w-full text-xs sm:text-sm">
                <thead className="text-slate-400 uppercase text-[11px] font-semibold tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Model</th>
                    <th className="px-3 py-2.5 text-right">5-Fold CV ROC-AUC</th>
                    <th className="px-3 py-2.5 text-right">Test ROC-AUC</th>
                    <th className="px-3 py-2.5 text-right">PR-AUC</th>
                    <th className="px-3 py-2.5 text-right">Accuracy</th>
                    <th className="px-3 py-2.5 text-right">F1 (Default)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modelData.map((m) => {
                    const isBest = m.name === metrics.best_model
                    return (
                      <tr key={m.name} className={isBest ? 'bg-indigo-50/50 font-semibold text-slate-900' : 'text-slate-700'}>
                        <td className="px-3 py-3 flex items-center gap-2 whitespace-nowrap">
                          <span>{m.name}</span>
                          {isBest && (
                            <span className="text-[10px] font-bold bg-indigo-600 text-white px-2 py-0.5 rounded-full">
                              Best
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                          {(m.cv_roc_auc * 100).toFixed(2)}% ± {(m.cv_roc_std * 100).toFixed(2)}%
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{(m.roc_auc * 100).toFixed(2)}%</td>
                        <td className="px-3 py-3 text-right tabular-nums">{(m.pr_auc * 100).toFixed(2)}%</td>
                        <td className="px-3 py-3 text-right tabular-nums">{(m.accuracy * 100).toFixed(2)}%</td>
                        <td className="px-3 py-3 text-right tabular-nums">{(m.f1_score * 100).toFixed(2)}%</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ROC Curve + Confusion Matrix */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {rocData.length > 0 && (
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7">
              <h2 className="text-lg font-bold text-slate-900 mb-0.5">
                ROC Curve ({metrics?.best_model || 'Selected Model'})
              </h2>
              <p className="text-xs text-slate-400 mb-5">
                True Positive Rate vs. False Positive Rate on untouched 20% test set (dashed = random baseline)
              </p>
              <ResponsiveContainer width="100%" height={270}>
                <AreaChart data={rocData} margin={{ top: 8, right: 16, left: 0, bottom: 12 }}>
                  <defs>
                    <linearGradient id="rocFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="fpr"
                    type="number"
                    domain={[0, 1]}
                    ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
                    tickFormatter={v => v.toFixed(1)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -6, fontSize: 11, fill: '#64748b' }}
                  />
                  <YAxis
                    dataKey="tpr"
                    type="number"
                    domain={[0, 1]}
                    ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
                    tickFormatter={v => v.toFixed(1)}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    label={{ value: 'TPR', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => Number(v).toFixed(3)} />
                  <ReferenceLine
                    segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]}
                    stroke="#94a3b8"
                    strokeDasharray="4 4"
                  />
                  <Area type="monotone" dataKey="tpr" stroke="#4f46e5" fill="url(#rocFill)" strokeWidth={2.5} name="TPR" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {cm && (
            <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 mb-0.5">Holdout Confusion Matrix</h2>
                <p className="text-xs text-slate-400 mb-5">
                  Test-set decisions at standard 0.50 cutoff ({ds?.test_rows?.toLocaleString()} samples)
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3.5 text-center">
                {[
                  { label: 'True Negative', sub: 'Correctly Approved', val: cm.tn, cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
                  { label: 'False Positive', sub: 'Falsely Rejected', val: cm.fp, cls: 'bg-amber-50 border-amber-200 text-amber-700' },
                  { label: 'False Negative', sub: 'Missed Default', val: cm.fn, cls: 'bg-rose-50 border-rose-200 text-rose-700' },
                  { label: 'True Positive', sub: 'Correctly Rejected', val: cm.tp, cls: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
                ].map((cell) => (
                  <div key={cell.label} className={`border rounded-2xl p-5 ${cell.cls}`}>
                    <div className="text-3xl font-extrabold tabular-nums">{cell.val.toLocaleString()}</div>
                    <div className="text-xs font-bold mt-1">{pctOfTest(cell.val)} of test set</div>
                    <div className="text-xs font-semibold mt-2 opacity-90">{cell.label}</div>
                    <div className="text-[11px] opacity-75">{cell.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Feature Importances */}
        {featureData.length > 0 && (
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-6 sm:p-7">
            <h2 className="text-lg font-bold text-slate-900 mb-0.5">Top 10 Feature Importances</h2>
            <p className="text-xs text-slate-400 mb-5">
              Relative contribution of engineered and raw features inside {metrics?.best_model || 'the selected model'}
            </p>
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={featureData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" tickFormatter={v => `${v}%`} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} width={165} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => `${v}%`} />
                <Bar dataKey="importance" fill="#4f46e5" radius={[0, 6, 6, 0]} name="Importance" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Methodology Card */}
        <div className="bg-white border border-indigo-100 rounded-3xl shadow-card p-6 sm:p-7">
          <h2 className="text-lg font-bold text-slate-900 mb-3">Methodology & Data Hygiene</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-600">
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="font-semibold text-slate-900 mb-1">Key Risk Signals</div>
              <p className="leading-relaxed text-xs sm:text-sm">
                Debt-to-Income (<code className="font-mono text-xs bg-indigo-50 text-indigo-700 px-1.5 py-0.5 rounded">loan_percent_income</code>),
                annual interest burden, loan grade, and home ownership are the strongest predictors of default risk.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="font-semibold text-slate-900 mb-1">Leakage Prevention</div>
              <p className="leading-relaxed text-xs sm:text-sm">
                165 exact duplicate records were removed before splitting, and median imputation & scaling are fit strictly inside each cross-validation fold.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="font-semibold text-slate-900 mb-1">Outlier Cleaning</div>
              <p className="leading-relaxed text-xs sm:text-sm">
                7 physically impossible records (e.g., age = 144, employment length = 123 years) were filtered prior to training and guarded on the API.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
              <div className="font-semibold text-slate-900 mb-1">Class Imbalance Handling</div>
              <p className="leading-relaxed text-xs sm:text-sm">
                Because ~21.9% of loans default, models use balanced class weights and are selected via 5-Fold Stratified CV ROC-AUC rather than accuracy alone.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
