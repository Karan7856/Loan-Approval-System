import { useState, useEffect } from 'react'
import api from '../api/axios'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts'

export default function Insights() {
  const [metrics, setMetrics] = useState(null)
  const [importance, setImportance] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/model/metrics').catch(() => null),
      api.get('/model/feature-importance').catch(() => null),
    ]).then(([m, f]) => {
      if (m) setMetrics(m.data)
      if (f) setImportance(f.data)
      setLoading(false)
    })
  }, [])

  if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading insights...</div>

  const modelData = metrics
    ? Object.entries(metrics.all_models).map(([name, vals]) => ({ name, ...vals }))
    : []

  const featureData = importance
    ? Object.entries(importance).slice(0, 10).map(([name, value]) => ({
        name: name.replace(/_/g, ' ').slice(0, 20),
        importance: parseFloat((value * 100).toFixed(2))
      }))
    : []

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-1">Model Insights</h2>
        <p className="text-gray-500 text-sm mb-8">Performance comparison and feature importance from the trained ML models.</p>

        {metrics && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-lg">🏆</span>
              <h3 className="font-semibold text-gray-700">Best Model: <span className="text-blue-600">{metrics.best_model}</span></h3>
            </div>
            <h3 className="font-semibold text-gray-700 mb-4">Model Comparison</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modelData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 1]} tickFormatter={v => `${(v * 100).toFixed(0)}%`} />
                <Tooltip formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                <Legend />
                <Bar dataKey="accuracy" fill="#3b82f6" name="Accuracy" />
                <Bar dataKey="precision" fill="#10b981" name="Precision" />
                <Bar dataKey="recall" fill="#f59e0b" name="Recall" />
                <Bar dataKey="f1_score" fill="#8b5cf6" name="F1 Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {featureData.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h3 className="font-semibold text-gray-700 mb-4">Top Feature Importances (%)</h3>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={featureData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={v => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={140} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="importance" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Key insights */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 mb-6">
          <h3 className="font-semibold text-blue-800 mb-3">📌 Key Insights</h3>
          <ul className="text-sm text-blue-700 space-y-2 list-disc list-inside">
            <li>CIBIL score (~80%) is by far the strongest predictor of loan approval</li>
            <li>Higher annual income and asset values improve approval chances</li>
            <li>Graduates are approved more often than non-graduates</li>
            <li>Loan amount and term have a moderate impact on the decision</li>
            <li>SMOTE was used to handle class imbalance during training</li>
          </ul>
        </div>

        {/* Dataset disclaimer */}
        <div className="bg-yellow-50 border border-yellow-300 rounded-2xl p-6">
          <h3 className="font-semibold text-yellow-800 mb-2">⚠️ About the High Accuracy</h3>
          <p className="text-sm text-yellow-700 leading-relaxed">
            This model achieves ~98% accuracy because the training dataset is <strong>synthetically generated</strong> (sourced from Kaggle).
            The data was created with CIBIL score as the near-perfect separator — a simple threshold of CIBIL ≥ 550 alone achieves 95.4% accuracy.
            All income and loan values are round multiples of ₹1,00,000, which is not representative of real-world data.
            The high accuracy reflects the simplicity of the dataset, not a flaw in the ML pipeline.
            In production, real loan decisions involve many more nuanced factors.
          </p>
        </div>
      </div>
    </div>
  )
}
