import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PASSWORD_RULE, getInputClass, isRequired, trimValue } from '../utils/validation'

function LoginPage() {
  const navigate = useNavigate()
  const { login, register, isAuthenticated } = useAuth()

  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true })
    }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    setError('')
    setFieldErrors({})
  }, [mode])

  const onChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const errors = {}
    const username = trimValue(form.username)
    const password = String(form.password ?? '')
    const confirmPassword = String(form.confirmPassword ?? '')

    if (!isRequired(username)) {
      errors.username = 'Username is required.'
    } else if (username.length < 3) {
      errors.username = 'Username must be at least 3 characters.'
    }

    if (!isRequired(password)) {
      errors.password = 'Password is required.'
    }

    if (mode === 'register') {
      if (isRequired(password) && !PASSWORD_RULE.test(password)) {
        errors.password =
          'Password must have 8+ characters, uppercase, lowercase, number, and symbol.'
      }
      if (!isRequired(confirmPassword)) {
        errors.confirmPassword = 'Please confirm your password.'
      } else if (password !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match.'
      }
    }

    return errors
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setError('')

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      setError('Please fix the highlighted fields.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'login') {
        await login({ username: trimValue(form.username), password: form.password })
      } else {
        await register({ username: trimValue(form.username), password: form.password })
      }
      navigate('/', { replace: true })
    } catch (apiError) {
      setError(apiError?.response?.data?.message || 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-[#cfe8e3] bg-white shadow-soft">
        <div className="grid gap-0 lg:grid-cols-2">
          <div className="bg-gradient-to-br from-[#0f6974] via-[#1f767e] to-[#2d8992] px-8 py-10 text-white">
            <p className="mb-4 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold uppercase tracking-wider">
              HotelPro Rwanda Ltd
            </p>
            <h1 className="font-display text-3xl font-bold leading-tight">
              Room Booking Management System
            </h1>
            <p className="mt-3 text-sm text-[#d4f4ef]">
              Manage room occupancy, guests, bookings, payments, and reports from one dashboard.
            </p>
          </div>

          <div className="px-6 py-8 sm:px-8">
            <div className="mb-5 flex rounded-xl bg-[#ebf7f5] p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`w-1/2 rounded-lg px-3 py-2 text-sm font-semibold ${
                  mode === 'login' ? 'bg-white text-[#1f767e] shadow' : 'text-slate-600'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`w-1/2 rounded-lg px-3 py-2 text-sm font-semibold ${
                  mode === 'register' ? 'bg-white text-[#1f767e] shadow' : 'text-slate-600'
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label htmlFor="username" className="field-label">
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  value={form.username}
                  onChange={onChange}
                  className={getInputClass(Boolean(fieldErrors.username))}
                  placeholder="Enter your username"
                  autoComplete="username"
                />
                {fieldErrors.username ? <p className="field-error">{fieldErrors.username}</p> : null}
              </div>

              <div>
                <label htmlFor="password" className="field-label">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={onChange}
                  className={getInputClass(Boolean(fieldErrors.password))}
                  placeholder="Enter your password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                {fieldErrors.password ? <p className="field-error">{fieldErrors.password}</p> : null}
              </div>

              {mode === 'register' ? (
                <div>
                  <label htmlFor="confirmPassword" className="field-label">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={onChange}
                    className={getInputClass(Boolean(fieldErrors.confirmPassword))}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />
                  {fieldErrors.confirmPassword ? (
                    <p className="field-error">{fieldErrors.confirmPassword}</p>
                  ) : null}
                </div>
              ) : null}

              {error ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
                  {error}
                </p>
              ) : null}

              <button type="submit" className="btn-primary w-full" disabled={loading}>
                {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
