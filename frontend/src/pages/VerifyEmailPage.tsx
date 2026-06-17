import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiClient } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/Logo'
import '../assets/styles/auth-common.css'

export function VerifyEmailPage() {
  const { user, logout } = useAuth()
  const [searchParams] = useSearchParams()
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const token = searchParams.get('token')

  async function verifyWithToken() {
    if (!token) return
    try {
      const { data } = await apiClient.get<{ success: boolean; message: string }>(
        '/api/auth/verify-email',
        { params: { token } },
      )
      if (data.success) {
        setMsg('Adresse e-mail vérifiée. Vous pouvez vous connecter.')
        window.location.href = '/login'
      }
    } catch {
      setError('Lien de vérification invalide ou expiré.')
    }
  }

  useEffect(() => {
    if (token) verifyWithToken()
  }, [token])

  async function resend() {
    setError('')
    try {
      await apiClient.post('/api/auth/email/verification-notification')
      setMsg('Un nouveau lien de vérification a été envoyé (consultez les logs serveur en dev).')
    } catch {
      setError('Impossible d\'envoyer l\'e-mail.')
    }
  }

  return (
    <div className="auth-page min-h-screen flex items-center justify-center p-4">
      <div className="auth-container max-w-lg w-full">
        <div className="auth-card bg-white rounded-xl shadow-lg p-8">
          <div className="text-center mb-6">
            <Logo />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-3">Vérification de l&apos;e-mail</h1>
          <p className="text-sm text-gray-600 mb-4">
            Merci pour votre inscription. Avant de continuer, vérifiez votre adresse e-mail en cliquant sur le lien
            envoyé. Sinon, demandez un nouvel envoi.
          </p>
          {msg && <div className="alert alert-success mb-3">{msg}</div>}
          {error && <div className="alert alert-danger mb-3">{error}</div>}
          <div className="flex flex-wrap gap-3 justify-between items-center mt-4">
            <button
              type="button"
              onClick={resend}
              className="btn btn-primary px-4 py-2 rounded-lg border-0 cursor-pointer"
            >
              Renvoyer l&apos;e-mail
            </button>
            <button
              type="button"
              onClick={logout}
              className="text-sm text-gray-600 underline border-0 bg-transparent cursor-pointer"
            >
              Déconnexion
            </button>
          </div>
          {user?.emailVerifiedAt && (
            <Link to="/dashboard" className="text-sm text-blue-700 mt-4 inline-block">
              Continuer vers le tableau de bord →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
