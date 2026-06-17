import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../api/services'
import { LaravelPageShell } from '../components/laravel/LaravelPageShell'

export function ConfirmPasswordPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await authApi.confirmPassword(password)
      // Password confirmed — go back to where the user came from
      navigate(-1)
    } catch {
      setError('Mot de passe incorrect. Veuillez réessayer.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <LaravelPageShell>
      <div className="flex items-center justify-center min-h-[80vh]">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-800 to-purple-800 px-8 py-6 text-white text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-shield-alt text-2xl" />
              </div>
              <h1 className="text-xl font-bold m-0">Zone sécurisée</h1>
              <p className="text-blue-100 text-sm mt-1 m-0">
                Confirmez votre identité pour continuer
              </p>
            </div>

            {/* Body */}
            <div className="p-8">
              <p className="text-gray-600 text-sm text-center mb-6">
                Ceci est une zone sécurisée. Veuillez confirmer votre mot de passe avant de continuer.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-1">
                    Mot de passe actuel
                  </label>
                  <div className="relative">
                    <i className="fas fa-lock absolute left-3 top-2.5 text-gray-400" />
                    <input
                      id="password"
                      type="password"
                      required
                      autoFocus
                      className="w-full pl-9 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                      placeholder="Votre mot de passe"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                  {error && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                      <i className="fas fa-exclamation-triangle shrink-0" />
                      {error}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || !password}
                  className="w-full bg-gradient-to-r from-blue-700 to-purple-700 text-white font-semibold py-2.5 px-4 rounded-lg hover:shadow-md transition-all border-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <><i className="fas fa-spinner fa-spin mr-2" />Vérification...</>
                  ) : (
                    <><i className="fas fa-unlock mr-2" />Confirmer l'accès</>
                  )}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link to="/" className="text-sm text-gray-500 hover:text-blue-600 no-underline transition-colors">
                  <i className="fas fa-arrow-left mr-1" /> Retour à l'accueil
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
