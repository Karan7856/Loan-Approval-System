import { Link } from 'react-router-dom'

const features = [
  { icon: '🤖', title: 'AI-Powered', desc: 'Random Forest & ensemble models trained on real loan data' },
  { icon: '⚡', title: 'Instant Results', desc: 'Get approval prediction in under a second' },
  { icon: '📊', title: 'Feature Insights', desc: 'Understand which factors drive your loan decision' },
  { icon: '🔒', title: 'Secure', desc: 'JWT authentication and encrypted data storage' },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Hero */}
      <div className="max-w-5xl mx-auto px-4 pt-20 pb-16 text-center">
        <div className="inline-block bg-blue-100 text-blue-700 text-sm font-semibold px-4 py-1 rounded-full mb-4">
          AI-Powered Loan Approval System
        </div>
        <h1 className="text-5xl font-extrabold text-gray-800 mb-4 leading-tight">
          Know Your Loan Approval<br />
          <span className="text-blue-600">Before You Apply</span>
        </h1>
        <p className="text-gray-500 text-lg max-w-xl mx-auto mb-8">
          Our machine learning model analyzes your financial profile and predicts
          loan approval with high accuracy — instantly.
        </p>
        <div className="flex justify-center gap-4">
          <Link
            to="/predict"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl shadow-md transition"
          >
            Check Eligibility →
          </Link>
          <Link
            to="/insights"
            className="bg-white hover:bg-gray-50 text-blue-600 font-semibold px-8 py-3 rounded-xl border border-blue-200 shadow-sm transition"
          >
            View Insights
          </Link>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="max-w-5xl mx-auto px-4 pb-20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((f) => (
          <div key={f.title} className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition text-center">
            <div className="text-4xl mb-3">{f.icon}</div>
            <h3 className="font-bold text-gray-800 mb-1">{f.title}</h3>
            <p className="text-gray-500 text-sm">{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Stats bar */}
      <div className="bg-blue-700 text-white py-8">
        <div className="max-w-4xl mx-auto px-4 grid grid-cols-3 gap-4 text-center">
          {[['4', 'ML Models Compared'], ['98%+', 'Prediction Accuracy'], ['4,269', 'Training Samples']].map(([val, label]) => (
            <div key={label}>
              <div className="text-3xl font-extrabold">{val}</div>
              <div className="text-blue-200 text-sm mt-1">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
