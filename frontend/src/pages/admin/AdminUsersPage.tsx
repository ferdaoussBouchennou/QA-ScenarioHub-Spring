import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient } from '../../api/client'
import { adminApi } from '../../api/services'
import { LaravelGradientButton, LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LaravelStatCard } from '../../components/laravel/LaravelStatCard'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { useAuth } from '../../context/AuthContext'
import type { User, UserRole } from '../../types/api'

const ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'TESTEUR_JUNIOR']

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  MANAGER: 'Manager',
  TESTEUR_JUNIOR: 'Testeur Junior',
}

const roleBadge: Record<UserRole, { label: string; icon: string; className: string }> = {
  ADMIN: { label: 'Admin', icon: 'fa-user-shield', className: 'bg-gray-100 text-gray-800' },
  MANAGER: { label: 'Manager', icon: 'fa-user-tie', className: 'bg-cyan-100 text-cyan-800' },
  TESTEUR_JUNIOR: { label: 'Junior', icon: 'fa-user-graduate', className: 'bg-indigo-100 text-indigo-800' },
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [stats, setStats] = useState({ totalUsers: 0, managerCount: 0, testerCount: 0, adminCount: 0, newUsersThisMonth: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deleteCandidate, setDeleteCandidate] = useState<User | null>(null)

  function loadUsers() {
    setLoading(true)
    Promise.all([adminApi.users.list(search ? { search } : undefined), adminApi.users.stats()])
      .then(([list, s]) => {
        setUsers(list)
        setStats(s)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false
      if (statusFilter === 'active' && !u.isActive) return false
      if (statusFilter === 'inactive' && u.isActive) return false
      return true
    })
  }, [users, roleFilter, statusFilter])


  async function toggleStatus(id: number, active: boolean) {
    if (!confirm('Confirmer le changement de statut ?')) return
    await apiClient.patch(`/api/admin/users/${id}/status`, null, { params: { active: !active } })
    loadUsers()
  }

  async function handleDelete() {
    if (!deleteCandidate) return
    try {
      await apiClient.delete(`/api/admin/users/${deleteCandidate.id}`)
      setDeleteCandidate(null)
      loadUsers()
    } catch {
      alert("Erreur lors de la suppression")
    }
  }

  return (
    <LaravelPageShell>
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center mb-0">
          <i className="fas fa-users-cog mr-2 text-blue-800" />
          Gestion des utilisateurs
        </h1>
        <LaravelGradientButton to="/admin/users/create" icon="fa-user-plus">
          Nouvel utilisateur
        </LaravelGradientButton>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <LaravelStatCard title="Total utilisateurs" value={stats.totalUsers} borderClass="border-blue-500" icon="fa-users" iconGradient="from-blue-500 to-blue-600" />
        <LaravelStatCard title="Nouveaux ce mois" value={stats.newUsersThisMonth} borderClass="border-purple-500" icon="fa-calendar-plus" iconGradient="from-purple-500 to-purple-600" />
        <LaravelStatCard title="Managers" value={stats.managerCount} borderClass="border-cyan-500" icon="fa-user-tie" iconGradient="from-cyan-500 to-cyan-600" />
        <LaravelStatCard title="Testeurs Juniors" value={stats.testerCount} borderClass="border-indigo-500" icon="fa-user-graduate" iconGradient="from-indigo-500 to-indigo-600" />
      </div>


      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6 p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="fas fa-search text-gray-400 text-sm" />
              </div>
              <input
                type="text"
                className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Rechercher par nom ou email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <select
              className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="">Tous les rôles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{roleLabels[r]}</option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="active">Actif</option>
              <option value="inactive">Inactif</option>
            </select>
          </div>
          <div className="md:col-span-2 flex gap-2">
            <button
              type="button"
              className="flex-1 bg-blue-800 hover:bg-blue-700 text-white font-medium px-3 py-2 text-sm rounded-md border-0 cursor-pointer transition-colors flex items-center justify-center"
              onClick={loadUsers}
            >
              <i className="fas fa-filter mr-1 text-xs" /> Filtrer
            </button>
            {(search || roleFilter || statusFilter) && (
              <button
                type="button"
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-2 py-2 text-sm rounded-md transition-colors border-0 cursor-pointer flex items-center justify-center"
                onClick={() => { setSearch(''); setRoleFilter(''); setStatusFilter(''); }}
              >
                <i className="fas fa-times text-xs" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-6"><LoadingSpinner /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Nom
                  </th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Email
                  </th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Rôle
                  </th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Statut
                  </th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Date
                  </th>
                  <th className="px-2 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-8 text-center">
                      <i className="fas fa-users text-4xl text-gray-300 mb-3 block" />
                      <h5 className="text-base font-semibold text-gray-600 mb-2">Aucun utilisateur trouvé</h5>
                      <p className="text-gray-500 text-sm">Aucun utilisateur ne correspond à vos critères.</p>
                    </td>
                  </tr>
                ) : filtered.map((u) => {
                  const badge = roleBadge[u.role] ?? roleBadge.TESTEUR_JUNIOR
                  return (
                    <tr key={u.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-r from-blue-800 to-purple-800 flex items-center justify-center text-white font-semibold text-sm mr-2 flex-shrink-0">
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900 text-sm">{u.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-gray-600 text-sm">{u.email}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${badge.className}`}>
                          <i className={`fas ${badge.icon} mr-1`} /> {badge.label}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {u.isActive ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <i className="fas fa-check-circle mr-1" /> Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <i className="fas fa-ban mr-1" /> Inactif
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-gray-600 text-sm">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center space-x-1">
                          <Link
                            to={`/admin/users/${u.id}`}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md"
                            title="Voir"
                          >
                            <i className="fas fa-eye text-xs" />
                          </Link>
                          <Link
                            to={`/admin/users/${u.id}/edit`}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md"
                            title="Modifier"
                          >
                            <i className="fas fa-pencil-alt text-xs" />
                          </Link>
                          {currentUser?.id !== u.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleStatus(u.id, u.isActive)}
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                                title={u.isActive ? 'Désactiver' : 'Activer'}
                              >
                                <i className={`fas ${u.isActive ? 'fa-toggle-on text-green-600' : 'fa-toggle-off text-gray-500'} text-xs`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCandidate(u)}
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-red-100 hover:bg-red-200 text-red-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                                title="Supprimer"
                              >
                                <i className="fas fa-trash-alt text-xs" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center" onClick={() => setDeleteCandidate(null)}>
          <div className="relative mx-auto p-5 border w-96 shadow-lg rounded-lg bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h5 className="text-lg font-semibold text-red-600 flex items-center m-0">
                <i className="fas fa-exclamation-triangle mr-2" /> Confirmer la suppression
              </h5>
              <button type="button" className="text-gray-400 hover:text-gray-600 border-0 bg-transparent cursor-pointer" onClick={() => setDeleteCandidate(null)}>
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="mb-4">
              <p className="text-gray-700 mb-3">Êtes-vous sûr de vouloir supprimer l'utilisateur <strong>{deleteCandidate.name}</strong> ?</p>
              <div className="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                <div className="flex">
                  <i className="fas fa-exclamation-triangle text-yellow-400 mr-2 mt-0.5" />
                  <p className="text-sm text-yellow-700 m-0">Cette action est irréversible et supprimera également toutes les informations de l'utilisateur.</p>
                </div>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg transition-colors border-0 cursor-pointer"
                onClick={() => setDeleteCandidate(null)}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors border-0 cursor-pointer flex items-center"
              >
                <i className="fas fa-trash mr-2" /> Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}
    </LaravelPageShell>
  )
}
