import { useEffect } from 'react'
import { BrowserRouter, Link, Routes, Route, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import PredictForm from './pages/PredictForm'
import Result from './pages/Result'
import History from './pages/History'
import Insights from './pages/Insights'
import Login from './pages/Login'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Toaster
          position="bottom-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#0f172a',
              color: '#f8fafc',
              fontSize: '13px',
              borderRadius: '12px',
              padding: '10px 14px',
              boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
            },
          }}
        />
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/predict" element={
            <ProtectedRoute><PredictForm /></ProtectedRoute>
          } />
          <Route path="/result" element={
            <ProtectedRoute><Result /></ProtectedRoute>
          } />
          <Route path="/history" element={
            <ProtectedRoute><History /></ProtectedRoute>
          } />
          <Route path="*" element={
            <div className="min-h-[calc(100vh-61px)] bg-mesh flex items-center justify-center px-4">
              <div className="bg-white border border-slate-200/80 rounded-3xl shadow-card p-8 max-w-md w-full text-center">
                <div className="text-5xl font-extrabold text-indigo-600 tabular-nums mb-2">404</div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Page not found</h2>
                <p className="text-slate-500 text-sm mb-6">
                  The page you requested does not exist or may have moved.
                </p>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-xl text-sm shadow-sm transition"
                >
                  Return Home
                </Link>
              </div>
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
