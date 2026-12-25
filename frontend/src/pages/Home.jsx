import { Link } from 'react-router-dom'
import {
  IconArrowRight,
  IconBolt,
  IconChart,
  IconCheckCircle,
  IconLock,
  IconSparkles,
} from '../components/Icons'

const CAPABILITIES = [
  {
    icon: IconSparkles,
    tint: 'bg-indigo-50 text-indigo-600',
    title: 'Classic ML, Properly Validated',
    desc: 'Four scikit-learn models benchmarked with 5-Fold Stratified CV and selected on ROC-AUC.',
  },
  {
    icon: IconBolt,
    tint: 'bg-sky-50 text-sky-600',
    title: 'Instant Risk Scoring',
    desc: 'Sub-second approval likelihood and probability of default computed inside a unified pipeline.',
  },
  {
    icon: IconChart,
    tint: 'bg-emerald-50 text-emerald-600',
    title: 'Transparent Risk Drivers',
    desc: 'Plain-English factors explain exactly how DTI, loan grade, APR, and history shaped the decision.',
  },
  {
    icon: IconLock,
    tint: 'bg-violet-50 text-violet-600',
    title: 'JWT-Secured History',
    desc: 'Server-enforced Bearer authentication isolates every applicant evaluation to your account.',
  },
]

const METRICS = [
  { value: '32,409', label: 'Cleaned Credit Records', sub: '165 dupes & 7 outliers removed' },
  { value: '93.5%', label: 'Holdout ROC-AUC', sub: 'Random Forest (5-Fold CV)' },
  { value: '4 Models', label: 'Benchmarked', sub: 'LR, Tree, RF & KNN' },
  { value: '< 10ms', label: 'Prediction Latency', sub: 'In-memory sklearn pipeline' },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-mesh">
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left copy */}
          <div className="lg:col-span-7 animate-fade-up">
            <div className="inline-flex items-center gap-2 bg-white border border-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Credit Risk Engine · 93.5% Test ROC-AUC
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-slate-900 leading-[1.1] mb-5">
              Know Your Loan Approval{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-sky-500 bg-clip-text text-transparent">
                Before You Apply.
              </span>
            </h1>

            <p className="text-slate-600 text-base sm:text-lg max-w-xl leading-relaxed mb-8">
              An end-to-end credit underwriting platform trained on 32,000+ credit bureau records.
              Estimate default risk, inspect key risk drivers, and explore cross-validated model
              performance in seconds.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/predict"
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm hover:shadow-md transition text-sm sm:text-base"
              >
                <span>Check Eligibility</span>
                <IconArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/insights"
                className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-6 py-3.5 rounded-xl border border-slate-200 shadow-sm transition text-sm sm:text-base"
              >
                <IconChart className="w-4 h-4 text-indigo-600" />
                <span>Explore Model Insights</span>
              </Link>
            </div>
          </div>

          {/* Right: Sleek Live Preview Card */}
          <div className="lg:col-span-5 animate-fade-up">
            <div className="bg-white/95 border border-slate-200/90 rounded-3xl shadow-card p-6 sm:p-7 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-500" />

              <div className="flex items-center justify-between mb-5">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Sample Underwriting Output
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mt-0.5">
                    Home Improvement · $10,000
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold px-3 py-1 rounded-full">
                  <IconCheckCircle className="w-3.5 h-3.5" />
                  Approved
                </span>
              </div>

              {/* Score bar */}
              <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 mb-5">
                <div className="flex items-end justify-between mb-2">
                  <div>
                    <div className="text-xs text-slate-500">Approval Likelihood</div>
                    <div className="text-3xl font-extrabold text-slate-900 tabular-nums">94.3%</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Default Risk</div>
                    <div className="text-sm font-bold text-emerald-600 tabular-nums">5.7% · Low</div>
                  </div>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full w-[94.3%] bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full" />
                </div>
              </div>

              {/* Mini drivers */}
              <div className="space-y-2.5">
                {[
                  ['Debt-to-Income Ratio', '10.5%', 'Low Burden', 'text-emerald-700 bg-emerald-50'],
                  ['Credit Grade', 'Grade A', 'Prime Tier', 'text-indigo-700 bg-indigo-50'],
                  ['Prior Default History', 'Clean', 'Verified', 'text-emerald-700 bg-emerald-50'],
                ].map(([label, val, tag, cls]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between text-xs py-2 px-3 rounded-xl bg-white border border-slate-100"
                  >
                    <span className="text-slate-600 font-medium">{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800 tabular-nums">{val}</span>
                      <span className={`px-2 py-0.5 rounded-full font-semibold ${cls}`}>{tag}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Metrics Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {METRICS.map((m) => (
            <div
              key={m.label}
              className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card"
            >
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
                {m.value}
              </div>
              <div className="text-sm font-semibold text-slate-700 mt-1">{m.label}</div>
              <div className="text-xs text-slate-400 mt-0.5">{m.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900">Built for Clarity & Rigor</h2>
          <p className="text-slate-500 text-sm mt-1">
            Simple enough for any applicant to use, rigorous enough for production ML review.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CAPABILITIES.map((c) => {
            const Icon = c.icon
            return (
              <div
                key={c.title}
                className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition"
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${c.tint}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 text-base mb-1.5">{c.title}</h3>
                <p className="text-slate-500 text-sm leading-relaxed">{c.desc}</p>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
