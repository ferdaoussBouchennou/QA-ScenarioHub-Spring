import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiClient } from '../../api/client'
import { adminApi } from '../../api/services'
import {
  LaravelBackButton,
  LaravelPageHeader,
  LaravelPageShell,
  LaravelPrimaryButton,
} from '../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { useAuth } from '../../context/AuthContext'
import type { User, UserRole } from '../../types/api'

const roleBadge: Record<UserRole, { label: string; icon: string; className: string }> = {
  ADMIN: { label: 'Administrateur', icon: 'fa-user-shield', className: 'bg-red-100 text-red-800' },
  MANAGER: { label: 'Manager', icon: 'fa-user-tie', className: 'bg-purple-100 text-purple-800' },
  TESTEUR_JUNIOR: { label: 'Testeur Junior', icon: 'fa-user-graduate', className: 'bg-green-100 text-green-800' },
}

function formatDateTime(dateStr?: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function relativeTime(dateStr?: string) {
  if (!dateStr) return '—'
  const diffMs = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (days === 0) return "Aujourd'hui"
  if (days === 1) return 'Hier'
  if (days < 30) return `Il y a ${days} jours`
  const months = Math.floor(days / 30)
  if (months < 12) return `Il y a ${months} mois`
  return `Il y a ${Math.floor(months / 12)} ans`
}

export function AdminUserShowPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  function load() {
    setLoading(true)
    adminApi.users
      .get(Number(id))
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [id])

  async function toggleStatus() {
    if (!user || !confirm('Confirmer le changement de statut ?')) return
    await apiClient.patch(`/api/admin/users/${user.id}/status`, null, { params: { active: !user.isActive } })
    load()
  }

  async function handleDelete() {
    if (!user || !confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action est irréversible.')) return
    await apiClient.delete(`/api/admin/users/${user.id}`)
    navigate('/admin/users')
  }

  if (loading) {
    return (
      <LaravelPageShell>
        <LoadingSpinner />
      </LaravelPageShell>
    )
  }

  if (!user) {
    return (
      <LaravelPageShell>
        <p className="text-gray-600">Utilisateur introuvable</p>
        <LaravelBackButton to="/admin/users" label="Retour à la liste" />
      </LaravelPageShell>
    )
  }

  const badge = roleBadge[user.role] ?? roleBadge.TESTEUR_JUNIOR
  const isSelf = currentUser?.id === user.id

  return (
    <LaravelPageShell>
      <LaravelPageHeader
        title={`Profil de ${user.name}`}
        icon="fa-user"
        actions={
          <>
            <LaravelPrimaryButton to={`/admin/users/${user.id}/edit`} icon="fa-edit">
              Modifier
            </LaravelPrimaryButton>
            <LaravelBackButton to="/admin/users" label="Retour" />
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 m-0 flex items-center">
                <i className="fas fa-user-circle mr-2 text-blue-600" />
                Informations personnelles
              </h3>
            </div>
            <div className="p-6">
              <div className="text-center mb-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-blue-600 to-blue-800 flex items-center justify-center text-white text-4xl font-bold mx-auto mb-4">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-1">{user.name}</h3>
                <p className="text-gray-500 mb-4">{user.email}</p>
                <div className="flex flex-wrap justify-center gap-2 mb-4">
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${badge.className}`}>
                    <i className={`fas ${badge.icon} mr-1`} /> {badge.label}
                  </span>
                  {user.isActive ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                      <i className="fas fa-check-circle mr-1" /> Actif
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      <i className="fas fa-ban mr-1" /> Inactif
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-calendar-plus mr-1" />
                    Date de création
                  </label>
                  <p className="text-sm font-medium text-gray-900 m-0">{formatDateTime(user.createdAt)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-calendar-edit mr-1" />
                    Dernière modification
                  </label>
                  <p className="text-sm font-medium text-gray-900 m-0">{formatDateTime(user.updatedAt)}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-hashtag mr-1" />
                    ID Utilisateur
                  </label>
                  <p className="text-sm font-medium text-gray-900 m-0">#{user.id}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-envelope mr-1" />
                    Email de contact
                  </label>
                  <p className="text-sm font-medium m-0">
                    <a href={`mailto:${user.email}`} className="text-blue-600 no-underline hover:underline">
                      {user.email}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 m-0 flex items-center">
                <i className="fas fa-bolt mr-2 text-blue-600" />
                Actions rapides
              </h3>
            </div>
            <div className="p-6 space-y-3">
              <Link
                to={`/admin/users/${user.id}/edit`}
                className="flex items-center justify-center px-4 py-2 bg-blue-700 border border-blue-800 rounded-md shadow-sm text-sm font-medium text-white hover:bg-blue-600 no-underline transition-colors"
              >
                <i className="fas fa-edit mr-2" />
                Modifier les informations
              </Link>

              {!isSelf && (
                <>
                  <button
                    type="button"
                    onClick={toggleStatus}
                    className={`w-full flex items-center justify-center px-4 py-2 border rounded-md shadow-sm text-sm font-medium border-0 cursor-pointer transition-colors ${
                      user.isActive
                        ? 'border-red-300 text-red-700 bg-red-50 hover:bg-red-100'
                        : 'border-green-300 text-green-700 bg-green-50 hover:bg-green-100'
                    }`}
                  >
                    <i className={`fas ${user.isActive ? 'fa-user-slash' : 'fa-user-check'} mr-2`} />
                    {user.isActive ? 'Désactiver le compte' : 'Activer le compte'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center justify-center px-4 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border-0 cursor-pointer transition-colors"
                  >
                    <i className="fas fa-trash-alt mr-2" />
                    Supprimer l'utilisateur
                  </button>
                </>
              )}

              {isSelf && (
                <div className="mt-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                  <div className="flex">
                    <i className="fas fa-exclamation-triangle text-yellow-400 mr-2 mt-0.5" />
                    <p className="text-sm text-yellow-700 m-0">
                      Vous consultez votre propre profil. Certaines actions sont limitées pour des raisons de sécurité.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 m-0 flex items-center">
                <i className="fas fa-chart-bar mr-2 text-blue-600" />
                Statistiques
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <h6 className="text-sm font-medium text-gray-500 m-0">Ancienneté</h6>
                <p className="text-sm font-medium text-gray-900 m-0">{relativeTime(user.createdAt)}</p>
              </div>
              <div className="flex justify-between items-center">
                <h6 className="text-sm font-medium text-gray-500 m-0">Statut du compte</h6>
                <p className={`text-sm font-medium m-0 ${user.isActive ? 'text-green-600' : 'text-gray-400'}`}>
                  {user.isActive ? 'Actif' : 'Inactif'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
