import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiClient } from '../api/client'
import type { ApiResponse } from '../types/api'
import { Logo } from '../components/Logo'
import '../assets/styles/auth-common.css'
import '../assets/styles/login.css'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const [email, setEmail] = useState(params.get('email') || '')
  const [token, setToken] = useState(params.get('token') || '')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (password !== passwordConfirmation) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setLoading(true)
    try {
      await apiClient.post<ApiResponse<void>>('/api/auth/reset-password', {
        email,
        token,
        password,
        passwordConfirmation,
      })
      setDone(true)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg || 'Échec de la réinitialisation. Vérifiez le jeton.')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card text-center">
            <div className="auth-header">
              <Logo />
              <h2 className="auth-title">Mot de passe mis à jour !</h2>
              <p className="auth-subtitle">Votre mot de passe a été réinitialisé avec succès.</p>
            </div>
            <div className="auth-form">
              <Link to="/login" className="btn btn-primary" style={{ display: 'block', textAlign: 'center' }}>
                Se connecter
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <Logo />
            </div>
            <h2 className="auth-title">Réinitialiser le mot de passe</h2>
            <p className="auth-subtitle">Choisissez un nouveau mot de passe sécurisé</p>
          </div>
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
                  placeholder="votre@example.com"
                />
              </div>
              {!params.get('token') && (
                <div className="form-group">
                  <label htmlFor="token" className="form-label">Jeton de réinitialisation</label>
                  <input
                    id="token"
                    type="text"
                    className="form-input"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    required
                    placeholder="Collez le jeton reçu par e-mail"
                  />
                </div>
              )}
              <div className="form-group">
                <label htmlFor="password" className="form-label">Nouveau mot de passe</label>
                <input
                  id="password"
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Minimum 8 caractères"
                />
              </div>
              <div className="form-group">
                <label htmlFor="password_confirmation" className="form-label">Confirmer le mot de passe</label>
                <input
                  id="password_confirmation"
                  type="password"
                  className="form-input"
                  value={passwordConfirmation}
                  onChange={(e) => setPasswordConfirmation(e.target.value)}
                  required
                  placeholder="Répétez le mot de passe"
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
              </button>
            </form>
            <div className="auth-footer mt-3">
              <Link to="/login">← Retour à la connexion</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
