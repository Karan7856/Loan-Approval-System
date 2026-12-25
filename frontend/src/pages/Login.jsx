import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { IconEye, IconEyeOff, IconLock, IconShield } from '../components/Icons'

function extractErrorMessage(err) {
  const detail = err.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map(d => `${d.field || d.loc?.slice(-1)[0] || 'Error'}: ${d.message || d.msg}`).join('; ')
  }
  return detail || err.message || 'Something went wrong'
}

export default function Login() {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', email: '', password: '' })
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/predict'

  if (user) {
    return <Navigate to={from} replace />
  }

  const handleChange = (e) => setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(form.username, form.password)
        toast.success('Welcome back!')
        navigate(from, { replace: true })
      } else {
        await register(form.username, form.email, form.password)
        toast.success('Account created! Please sign in.')
        setMode('login')
      }
    } catch (err) {
      toast.error(extractErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[calc(100vh-88px)] sm:min-h-[calc(100vh-61px)] bg-mesh flex items-center justify-center px-4 py-8">
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-7 sm:p-8 w-full max-w-md animate-fade-up">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center mx-auto mb-3.5 shadow-sm">
            <IconShield className="w-5 h-5" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            {mode === 'login'
              ? 'Sign in to run loan evaluations & view private history'
              : 'Get started with instant ML credit risk scoring'}
          </p>
        </div>

        {/* Segmented Mode Toggle */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-6">
          {[
            ['login', 'Sign In'],
            ['register', 'Register'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`py-2 text-xs sm:text-sm font-semibold rounded-lg transition ${
                mode === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="auth-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Username
            </label>
            <input
              id="auth-username"
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="e.g. alex_chen"
              required
              minLength={3}
              autoComplete="username"
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="alex@example.com"
                required
                autoComplete="email"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                name="password"
                type={showPwd ? 'text' : 'password'}
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 6 characters"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full border border-slate-200 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition"
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
              >
                {showPwd ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm hover:shadow transition mt-2"
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
          <IconLock className="w-3.5 h-3.5" />
          <span>Protected by HS256 JWT & Bcrypt encryption</span>
        </div>
      </div>
    </div>
  )
}
