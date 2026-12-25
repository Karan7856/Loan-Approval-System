import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { IconLogout, IconShield } from './Icons'

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/predict', label: 'Predict' },
  { to: '/history', label: 'History' },
  { to: '/insights', label: 'Insights' },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-auto min-h-[60px] py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <Link
          to="/"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
        >
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-sm group-hover:shadow-md transition">
            <IconShield className="w-4 h-4" />
          </div>
          <span className="font-display font-extrabold text-slate-900 text-lg tracking-tight">
            Loan<span className="text-indigo-600">AI</span>
          </span>
        </Link>

        {/* Links + Auth */}
        <nav className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                {item.label}
              </Link>
            )
          })}

          <div className="h-4 w-px bg-slate-200 mx-1.5 hidden sm:block" />

          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <div className="flex items-center gap-2 bg-slate-100/90 border border-slate-200/80 rounded-full pl-1 pr-2.5 py-0.5">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center uppercase">
                  {user.username?.[0] || 'U'}
                </span>
                <span className="text-xs font-medium text-slate-700 whitespace-nowrap max-w-[100px] truncate">
                  {user.username}
                </span>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition whitespace-nowrap"
              >
                <IconLogout className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="ml-1 bg-slate-900 hover:bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}
