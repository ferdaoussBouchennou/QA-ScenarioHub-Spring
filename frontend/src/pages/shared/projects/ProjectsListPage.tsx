import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { adminApi, projectsApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LaravelStatCard } from '../../../components/laravel/LaravelStatCard'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { Project, User } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function ProjectsListPage() {
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects, isAdmin } = usePermissions()
  
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [managerFilter, setManagerFilter] = useState('')
  
  const [userStats, setUserStats] = useState({ managerCount: 0, testerCount: 0 })
  const [managers, setManagers] = useState<User[]>([])
  
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    if (isAdmin) {
      adminApi.users.stats().then((s) => setUserStats({ managerCount: s.managerCount, testerCount: s.testerCount })).catch(() => {})
      adminApi.users.list({ role: 'MANAGER' }).then(setManagers).catch(() => {})
    }
  }, [isAdmin])

  useEffect(() => {
    projectsApi
      .list()
      .then(setProjects)
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const q = search.toLowerCase()
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q)
      const matchStatus = !statusFilter || p.status === statusFilter
      const matchManager = !managerFilter || p.manager?.id === Number(managerFilter)
      return matchSearch && matchStatus && matchManager
    })
  }, [projects, search, statusFilter, managerFilter])

  const activeCount = projects.filter((p) => p.status === 'active').length

  const handleDelete = async () => {
    if (!projectToDelete) return
    try {
      await projectsApi.remove(projectToDelete.id)
      setProjects(projects.filter(p => p.id !== projectToDelete.id))
      setDeleteModalOpen(false)
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  return (
    <LaravelPageShell>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-0">
          <i className="fas fa-project-diagram mr-2 text-blue-800" />
          Gestion des projets
        </h1>
        {canManageProjects && (
          <Link
            to={`${base}/projects/create`}
            className="bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center text-sm no-underline"
          >
            <i className="fas fa-plus mr-2" />
            Nouveau projet
          </Link>
        )}
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <LaravelStatCard
          title="Total projets"
          value={projects.length}
          borderClass="border-blue-500"
          icon="fa-project-diagram"
          iconGradient="from-blue-500 to-blue-600"
        />
        <LaravelStatCard
          title="Projets actifs"
          value={activeCount}
          borderClass="border-green-500"
          icon="fa-check"
          iconGradient="from-green-500 to-green-600"
        />
        {isAdmin ? (
          <>
            <LaravelStatCard
              title="Managers"
              value={userStats.managerCount}
              borderClass="border-cyan-500"
              icon="fa-user-tie"
              iconGradient="from-cyan-500 to-cyan-600"
            />
            <LaravelStatCard
              title="Testeurs Juniors"
              value={userStats.testerCount}
              borderClass="border-indigo-500"
              icon="fa-user-graduate"
              iconGradient="from-indigo-500 to-indigo-600"
            />
          </>
        ) : (
          <>
            <LaravelStatCard
              title="Filtrés"
              value={filtered.length}
              borderClass="border-cyan-500"
              icon="fa-filter"
              iconGradient="from-cyan-500 to-cyan-600"
            />
            <LaravelStatCard
              title="Inactifs"
              value={projects.filter((p) => p.status !== 'active').length}
              borderClass="border-indigo-500"
              icon="fa-pause-circle"
              iconGradient="from-indigo-500 to-indigo-600"
            />
          </>
        )}
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
        <div className="p-4">
          <form className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end" onSubmit={(e) => e.preventDefault()}>
            <div className="md:col-span-5">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="fas fa-search text-gray-400 text-sm" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Rechercher par nom, description..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Tous les statuts</option>
                <option value="active">Actif</option>
                <option value="inactive">Inactif</option>
                <option value="archived">Archivé</option>
              </select>
            </div>

            {isAdmin && managers.length > 0 && (
              <div className="md:col-span-3">
                <select
                  className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={managerFilter}
                  onChange={(e) => setManagerFilter(e.target.value)}
                >
                  <option value="">Tous les managers</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={isAdmin && managers.length > 0 ? "md:col-span-2" : "md:col-span-5"}>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 bg-blue-800 hover:bg-blue-700 text-white font-medium px-3 py-2 text-sm rounded-md flex items-center justify-center border-0 cursor-pointer"
                >
                  <i className="fas fa-filter mr-1 text-xs" />
                  Filtrer
                </button>

                {(search || statusFilter || managerFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setStatusFilter('')
                      setManagerFilter('')
                    }}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-2 py-2 text-sm rounded-md flex items-center justify-center border-0 cursor-pointer"
                  >
                    <i className="fas fa-times text-xs" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      {/* Tableau des projets */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center m-0">
            <i className="fas fa-list-ul mr-3 text-blue-600" />
            Liste des projets ({filtered.length} projets)
          </h3>
        </div>

        {loading ? (
          <div className="p-6">
            <LoadingSpinner />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-project-diagram mr-1" /> Nom
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-user-tie mr-1" /> Manager
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-tasks mr-1" /> Scénarios
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-users mr-1" /> Testeurs
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-toggle-on mr-1" /> Statut
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-calendar-alt mr-1" /> Date création
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-cogs mr-1" /> Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-3 py-8">
                      <div className="text-center">
                        <i className="fas fa-project-diagram text-4xl text-gray-300 mb-3" />
                        <h5 className="text-base font-semibold text-gray-600 mb-2 m-0">Aucun projet trouvé</h5>
                        <p className="text-gray-500 text-sm">
                          {(search || statusFilter || managerFilter) 
                            ? "Aucun projet ne correspond à vos critères de recherche"
                            : "Commencez par créer votre premier projet"}
                        </p>
                        {!(search || statusFilter || managerFilter) && canManageProjects && (
                          <Link
                            to={`${base}/projects/create`}
                            className="mt-3 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-800 hover:bg-blue-700 no-underline"
                          >
                            <i className="fas fa-plus mr-1" /> Créer un projet
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-800 to-purple-800 flex items-center justify-center text-white font-semibold text-sm mr-2 shrink-0">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{p.name}</div>
                            {p.version && <small className="text-gray-500 text-xs">v{p.version}</small>}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center">
                          <div>
                            <div className="text-gray-900">{p.manager?.name || '—'}</div>
                            <small className="text-gray-500 text-xs">{p.manager?.email || '—'}</small>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          {p.scenariosCount || 0}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {p.testers?.length || 0}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {p.status === 'active' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <i className="fas fa-check-circle mr-1" /> Actif
                          </span>
                        )}
                        {p.status === 'inactive' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            <i className="fas fa-pause-circle mr-1" /> En pause
                          </span>
                        )}
                        {p.status === 'archived' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            <i className="fas fa-archive mr-1" /> Archivé
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-gray-600">
                        {p.createdAt ? new Date(p.createdAt).toLocaleDateString('fr-FR') : '—'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <div className="flex items-center space-x-1">
                          <Link
                            to={`${base}/projects/${p.id}`}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                            title="Voir les détails"
                          >
                            <i className="fas fa-eye text-xs" />
                          </Link>
                          {canManageProjects && (
                            <Link
                              to={`${base}/projects/${p.id}/edit`}
                              className="inline-flex items-center justify-center w-7 h-7 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                              title="Modifier"
                            >
                              <i className="fas fa-pencil-alt text-xs" />
                            </Link>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              className="inline-flex items-center justify-center w-7 h-7 text-xs bg-red-100 hover:bg-red-200 text-red-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                              title="Supprimer"
                              onClick={() => {
                                setProjectToDelete({ id: p.id, name: p.name })
                                setDeleteModalOpen(true)
                              }}
                            >
                              <i className="fas fa-trash-alt text-xs" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Confirmer la suppression"
        message={
          <>Êtes-vous sûr de vouloir supprimer le projet <strong>{projectToDelete?.name}</strong> ?</>
        }
        warningText="Cette action est irréversible et supprimera également tous les scénarios, cas de test et campagnes associés."
        confirmText="Supprimer définitivement"
        onConfirm={handleDelete}
        onClose={() => setDeleteModalOpen(false)}
      />
    </LaravelPageShell>
  )
}
