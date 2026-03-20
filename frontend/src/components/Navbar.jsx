import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <nav className="bg-gradient-to-r from-blue-700 to-indigo-800 text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-tight flex items-center gap-2">
          🏦 LoanAI
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium flex-wrap">
          <Link to="/" className="hover:text-blue-200 transition">Home</Link>
          <Link to="/predict" className="hover:text-blue-200 transition">Predict</Link>
          <Link to="/history" className="hover:text-blue-200 transition">History</Link>
          <Link to="/insights" className="hover:text-blue-200 transition">Insights</Link>
          {user ? (
            <div className="flex items-center gap-3">
              <span className="text-blue-200">Hi, {user.username}</span>
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded-full text-xs transition"
              >
                Logout
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="bg-white text-blue-700 hover:bg-blue-50 px-4 py-1.5 rounded-full text-xs font-semibold transition"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}
