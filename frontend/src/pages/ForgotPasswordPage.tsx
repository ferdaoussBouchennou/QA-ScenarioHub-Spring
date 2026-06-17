import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { apiClient } from '../api/client'
import type { ApiResponse } from '../types/api'
import { Logo } from '../components/Logo'
import '../assets/styles/auth-common.css'
import '../assets/styles/login.css'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await apiClient.post<ApiResponse<void>>('/api/auth/forgot-password', { email })
      setSent(true)
    } catch {
      setError("Une erreur est survenue. Veuillez réessayer.")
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
            <h2 className="auth-title">Mot de passe oublié</h2>
            <p className="auth-subtitle">
              Saisissez votre e-mail pour recevoir un lien de réinitialisation
            </p>
          </div>

          {sent ? (
            <div className="auth-form">
              <div className="alert alert-success">
                <i className="fas fa-check-circle mr-2" />
                Un lien de réinitialisation a été envoyé si cette adresse existe.
                En développement, consultez les logs du backend.
              </div>
              <div className="auth-footer mt-4">
                <Link to="/login" className="btn btn-primary" style={{ display: 'inline-block', textAlign: 'center' }}>
                  Retour à la connexion
                </Link>
              </div>
            </div>
          ) : (
            <div className="auth-form">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="email" className="form-label">Adresse email</label>
                  <input
                    id="email"
                    type="email"
                    className="form-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoFocus
                    placeholder="votre@example.com"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? 'Envoi en cours...' : 'Envoyer le lien'}
                </button>
              </form>
              <div className="auth-footer mt-3">
                <Link to="/login">← Retour à la connexion</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
