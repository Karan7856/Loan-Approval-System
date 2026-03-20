import { useState, useEffect } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'

const Badge = ({ value }) => {
  const approved = value === 'Approved'
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${approved ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
      {value}
    </span>
  )
}

export default function History() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchHistory = async () => {
    try {
      const { data } = await api.get('/history?limit=50')
      setRecords(data)
    } catch {
      toast.error('Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  const deleteRecord = async (id) => {
    try {
      await api.delete(`/history/${id}`)
      setRecords(prev => prev.filter(r => r.id !== id))
      toast.success('Record deleted')
    } catch {
      toast.error('Delete failed')
    }
  }

  useEffect(() => { fetchHistory() }, [])

  const approved = records.filter(r => r.prediction === 'Approved').length
  const rejected = records.length - approved

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-1">Prediction History</h2>
        <p className="text-gray-500 text-sm mb-6">All past loan predictions stored in the database.</p>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {[['Total', records.length, 'bg-blue-50 text-blue-700'],
            ['Approved', approved, 'bg-green-50 text-green-700'],
            ['Rejected', rejected, 'bg-red-50 text-red-700']
          ].map(([label, val, cls]) => (
            <div key={label} className={`rounded-xl p-4 text-center ${cls}`}>
              <div className="text-2xl font-bold">{val}</div>
              <div className="text-sm">{label}</div>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading...</div>
        ) : records.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            No predictions yet. <a href="/predict" className="text-blue-500 underline">Make one!</a>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
                  <tr>
                    {['#', 'Education', 'Income (₹)', 'Loan Amt (₹)', 'CIBIL', 'Term', 'Self Emp', 'Result', 'Prob', 'Date', ''].map(h => (
                      <th key={h} className="px-3 py-3 text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50 transition">
                      <td className="px-3 py-3 text-gray-400">{r.id}</td>
                      <td className="px-3 py-3">{r.education}</td>
                      <td className="px-3 py-3">{r.income_annum?.toLocaleString()}</td>
                      <td className="px-3 py-3">{r.loan_amount?.toLocaleString()}</td>
                      <td className="px-3 py-3">{r.cibil_score}</td>
                      <td className="px-3 py-3">{r.loan_term}yr</td>
                      <td className="px-3 py-3">{r.self_employed}</td>
                      <td className="px-3 py-3"><Badge value={r.prediction} /></td>
                      <td className="px-3 py-3">{(r.probability * 100).toFixed(0)}%</td>
                      <td className="px-3 py-3 text-gray-400 text-xs whitespace-nowrap">
                        {new Date(r.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-3">
                        <button onClick={() => deleteRecord(r.id)} className="text-red-400 hover:text-red-600 text-xs">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
