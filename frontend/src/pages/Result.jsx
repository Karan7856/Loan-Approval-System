import { useLocation, useNavigate, Link } from 'react-router-dom'

export default function Result() {
  const { state } = useLocation()
  const navigate = useNavigate()

  if (!state?.result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No result found.</p>
          <Link to="/predict" className="text-blue-600 underline">Go back to form</Link>
        </div>
      </div>
    )
  }

  const { result, input } = state

  // Guard against malformed result
  if (!result.prediction || result.probability == null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">Invalid result data.</p>
          <Link to="/predict" className="text-blue-600 underline">Try again</Link>
        </div>
      </div>
    )
  }
  const approved = result.prediction === 'Approved'

  const confidenceColor = {
    High: 'text-green-600',
    Medium: 'text-yellow-600',
    Low: 'text-red-500',
  }[result.confidence] || 'text-gray-600'

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-lg mx-auto">
        {/* Result Card */}
        <div className={`rounded-2xl shadow-lg p-8 text-center mb-6 ${approved ? 'bg-green-50 border-2 border-green-300' : 'bg-red-50 border-2 border-red-300'}`}>
          <div className="text-6xl mb-4">{approved ? '✅' : '❌'}</div>
          <h2 className={`text-3xl font-extrabold mb-2 ${approved ? 'text-green-700' : 'text-red-700'}`}>
            Loan {result.prediction}
          </h2>
          <p className="text-gray-600 mb-4">{result.message}</p>

          <div className="flex justify-center gap-6 text-sm">
            <div>
              <div className="text-gray-400">Confidence</div>
              <div className={`font-bold text-lg ${confidenceColor}`}>{result.confidence}</div>
            </div>
            <div>
              <div className="text-gray-400">Probability</div>
              <div className="font-bold text-lg text-gray-700">{(result.probability * 100).toFixed(1)}%</div>
            </div>
          </div>

          {/* Probability bar */}
          <div className="mt-5">
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className={`h-3 rounded-full transition-all ${approved ? 'bg-green-500' : 'bg-red-500'}`}
                style={{ width: `${result.probability * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Input Summary */}
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <h3 className="font-semibold text-gray-700 mb-3">Your Application Summary</h3>
          <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
            {Object.entries(input).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b pb-1">
                <span className="capitalize text-gray-400">{k.replace(/_/g, ' ')}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => navigate('/predict')}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
          >
            Try Another
          </button>
          <Link
            to="/history"
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-xl transition text-center"
          >
            View History
          </Link>
        </div>
      </div>
    </div>
  )
}
