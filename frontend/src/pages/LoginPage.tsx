import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/Logo'
import '../assets/styles/auth-common.css'
import '../assets/styles/login.css'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login({ email, password })
      if (remember) localStorage.setItem('qa_remember_email', email)
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Identifiants invalides'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <Logo />
            </div>
            <h2 className="auth-title">Connexion à votre compte </h2>
            <p className="auth-subtitle">Accédez à votre plateforme de gestion de tests</p>
          </div>
          <div className="auth-form">
            {error && (
              <div className="alert alert-danger" role="alert">
                <ul className="mb-0">
                  <li>{error}</li>
                </ul>
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  Adresse email{' '}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  autoComplete="username"
                  placeholder="votre@example.com"
                />
              </div>
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  Mot de passe
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                />
              </div>
              <div className="form-checkbox-group">
                <div className="checkbox-wrapper">
                  <input
                    type="checkbox"
                    className="form-checkbox"
                    name="remember_me"
                    id="remember_me"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <label htmlFor="remember_me" className="checkbox-label">
                    Se souvenir de moi
                  </label>
                </div>
                <Link to="/forgot-password" className="forgot-password">
                  Mot de passe oublié ?
                </Link>
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>
            <div className="auth-footer mt-3">
              <span>Pas encore de compte ? </span>
              <Link to="/register">S&apos;inscrire</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
