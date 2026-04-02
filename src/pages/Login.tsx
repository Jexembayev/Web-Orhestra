import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { invalidateClient } from '@/api/client'
import { KeyRound, User, LogIn, Eye, EyeOff, ArrowLeft } from 'lucide-react'

export function LoginPage() {
  const [username, setUsername] = useState('')
  const [token, setToken]       = useState('')
  const [showToken, setShowToken] = useState(false)
  const [error, setError]       = useState('')
  const login    = useAuthStore((s) => s.login)
  const navigate = useNavigate()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const u = username.trim()
    const t = token.trim()
    if (!u) { setError('Enter your name'); return }
    if (!t) { setError('API token is required'); return }
    login(u, t, 'admin')
    invalidateClient()
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface-0 flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Back */}
        <Link to="/" className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to status
        </Link>

        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20">
            <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none">
              <circle cx="16" cy="16" r="14" stroke="#3b82f6" strokeWidth="1.5" />
              <circle cx="16" cy="16" r="5"  fill="#3b82f6" fillOpacity="0.8" />
              <circle cx="8"  cy="10" r="2.5" fill="#60a5fa" />
              <circle cx="24" cy="10" r="2.5" fill="#60a5fa" />
              <circle cx="8"  cy="22" r="2.5" fill="#60a5fa" />
              <circle cx="24" cy="22" r="2.5" fill="#60a5fa" />
              <line x1="16" y1="11" x2="10.2" y2="11.8" stroke="#3b82f6" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="16" y1="11" x2="21.8" y2="11.8" stroke="#3b82f6" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="16" y1="21" x2="10.2" y2="20.2" stroke="#3b82f6" strokeWidth="1" strokeOpacity="0.6" />
              <line x1="16" y1="21" x2="21.8" y2="20.2" stroke="#3b82f6" strokeWidth="1" strokeOpacity="0.6" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-100">Admin Login</h1>
            <p className="text-sm text-gray-500 mt-1">Full access to Orhestra</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wide">Your name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); setError('') }}
                  placeholder="e.g. Ruslan"
                  autoComplete="username"
                  className="w-full bg-surface-1 border border-border rounded-xl pl-10 pr-4 py-3 text-sm text-gray-200 placeholder-gray-600 focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wide">API Token</label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type={showToken ? 'text' : 'password'}
                  value={token}
                  onChange={(e) => { setToken(e.target.value); setError('') }}
                  placeholder="X-Orhestra-Admin-Key"
                  autoComplete="current-password"
                  className="w-full bg-surface-1 border border-border rounded-xl pl-10 pr-10 py-3 text-sm text-gray-200 placeholder-gray-600 font-mono focus:border-blue-500/60 focus:outline-none focus:ring-1 focus:ring-blue-500/20 transition-colors"
                />
                <button type="button" onClick={() => setShowToken(!showToken)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                  {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
          )}

          <button type="submit"
            className="w-full flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl transition-colors">
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
        </form>

        <p className="text-center text-[11px] text-gray-700">Token stored locally in your browser</p>
      </div>
    </div>
  )
}
