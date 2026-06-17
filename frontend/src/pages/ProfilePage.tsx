import { useEffect, useState, type FormEvent } from 'react'
import { apiClient } from '../api/client'
import { LaravelPageShell } from '../components/laravel/LaravelPageShell'
import { useAuth } from '../context/AuthContext'
import type { ApiResponse, User } from '../types/api'
import { getErrorMessage } from '../utils/errors'

export function ProfilePage() {
  const { user, logout } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    apiClient.get<ApiResponse<User>>('/api/profile').then(({ data }) => {
      if (data.success && data.data) {
        setName(data.data.name)
        setEmail(data.data.email)
      }
    })
  }, [])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await apiClient.put('/api/profile', { name, email })
      setMessage('Profil mis à jour avec succès.')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      await apiClient.put('/api/profile/password', { currentPassword, password, passwordConfirmation })
      setMessage('Mot de passe mis à jour.')
      setCurrentPassword('')
      setPassword('')
      setPasswordConfirmation('')
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  async function deleteAccount() {
    const pwd = prompt('Confirmez votre mot de passe pour supprimer le compte :')
    if (!pwd) return
    try {
      await apiClient.delete('/api/profile', { data: { password: pwd } })
      logout()
      window.location.href = '/'
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  return (
    <LaravelPageShell>
      <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-6">
        <i className="fas fa-user-cog mr-2 text-blue-800" />
        Mon profil
      </h1>

      {message && (
        <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 mb-4 rounded">{message}</div>
      )}
      {error && (
        <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4 rounded">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">
            Informations du profil
          </h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
              <input
                className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <p className="text-xs text-gray-500">Rôle : {user?.role}</p>
            <button type="submit" className="px-4 py-2 bg-blue-800 text-white rounded-lg border-0 cursor-pointer">
              Enregistrer
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 border-b pb-2">
            Mettre à jour le mot de passe
          </h2>
          <form onSubmit={savePassword} className="space-y-4">
            <input
              type="password"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="Mot de passe actuel"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <input
              type="password"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="Nouveau mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            <input
              type="password"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md"
              placeholder="Confirmer le mot de passe"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              required
            />
            <button type="submit" className="px-4 py-2 bg-indigo-700 text-white rounded-lg border-0 cursor-pointer">
              Changer le mot de passe
            </button>
          </form>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg border border-red-200 p-6 mt-6 max-w-5xl">
        <h2 className="text-lg font-semibold text-red-700 mb-2">Supprimer le compte</h2>
        <p className="text-sm text-gray-600 mb-4">
          Une fois votre compte supprimé, toutes vos données seront définitivement effacées.
        </p>
        <button type="button" onClick={deleteAccount} className="px-4 py-2 bg-red-600 text-white rounded-lg border-0 cursor-pointer">
          Supprimer mon compte
        </button>
      </div>
    </LaravelPageShell>
  )
}
