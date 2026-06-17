import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { adminApi, campaignsApi, executionsApi, projectsApi } from '../../../api/services'
import { CampaignResultsCell } from '../../../components/laravel/CampaignResultsCell'
import { CampaignStatusBadge } from '../../../components/laravel/CampaignStatusBadge'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { useFlash } from '../../../context/FlashContext'
import type { Project, TestCampaign, TestExecution, User } from '../../../types/models'
import { normalizeCampaignStatus, normalizeExecutionStatus } from '../../../utils/status'
import { getErrorMessage } from '../../../utils/errors'

function formatDate(dateStr?: string) {
  if (!dateStr) return '--'
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

export function CampaignsListPage() {
  const base = useBasePath()
  const [searchParams, setSearchParams] = useSearchParams()
  const { canManageCampaigns } = usePermissions()
  const { flash } = useFlash()
  
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [campaigns, setCampaigns] = useState<TestCampaign[]>([])
  const [execByCampaign, setExecByCampaign] = useState<Record<number, TestExecution[]>>({})
  
  const [projectId, setProjectId] = useState(searchParams.get('projectId') || '')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  
  const [loading, setLoading] = useState(true)
  const [deleteCandidate, setDeleteCandidate] = useState<TestCampaign | null>(null)

  useEffect(() => {
    projectsApi.list().then(setProjects)
    if (canManageCampaigns) {
      adminApi.users.list().then(setUsers).catch(() => setUsers([]))
    }
  }, [canManageCampaigns])

  useEffect(() => {
    setLoading(true)
    const load = projectId ? campaignsApi.byProject(Number(projectId)) : campaignsApi.list()
    load
      .then(async (list) => {
        setCampaigns(list)
        const stats: Record<number, TestExecution[]> = {}
        await Promise.all(
          list.map(async (c) => {
            try {
              stats[c.id] = await executionsApi.byCampaign(c.id)
            } catch {
              stats[c.id] = []
            }
          }),
        )
        setExecByCampaign(stats)
      })
      .finally(() => setLoading(false))
  }, [projectId])

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      const q = search.toLowerCase()
      const projectName = projects.find((p) => p.id === c.projectId)?.name || ''
      const matchSearch = !q || c.name.toLowerCase().includes(q) || projectName.toLowerCase().includes(q)
      const normalizedStatus = normalizeCampaignStatus(c.status)
      const matchStatus = !statusFilter || normalizedStatus === statusFilter
      return matchSearch && matchStatus
    })
  }, [campaigns, search, statusFilter, projects])

  const planned = campaigns.filter((c) => normalizeCampaignStatus(c.status) === 'PLANNED').length
  const active = campaigns.filter((c) => normalizeCampaignStatus(c.status) === 'IN_PROGRESS').length
  const completed = campaigns.filter((c) => normalizeCampaignStatus(c.status) === 'COMPLETED').length

  async function handleDelete() {
    if (!deleteCandidate) return
    try {
      await campaignsApi.remove(deleteCandidate.id)
      setCampaigns(campaigns.filter((c) => c.id !== deleteCandidate.id))
      setDeleteCandidate(null)
      flash('success', 'Campagne supprimée avec succès')
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function handleStart(id: number) {
    try {
      await campaignsApi.start(id)
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'IN_PROGRESS' } : c)))
      flash('success', 'Campagne démarrée')
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function handleComplete(id: number) {
    try {
      await campaignsApi.complete(id)
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status: 'COMPLETED' } : c)))
      flash('success', 'Campagne terminée')
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  function creatorName(createdBy?: number) {
    if (!createdBy) return 'N/A'
    return users.find((u) => u.id === createdBy)?.name || 'N/A'
  }

  return (
    <LaravelPageShell>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-0">
          <i className="fas fa-play-circle mr-2 text-blue-800" />
          Gestion des Campagnes
        </h1>
        {canManageCampaigns && (
          <Link
            to={`${base}/campaigns/create${projectId ? `?projectId=${projectId}` : projects[0] ? `?projectId=${projects[0].id}` : ''}`}
            className="bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center text-sm no-underline"
          >
            <i className="fas fa-plus mr-2" />
            Nouvelle Campagne
          </Link>
        )}
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Total campagnes</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-play-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{campaigns.length}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-yellow-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Planifiées</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-calendar-alt text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{planned}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-green-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">En cours</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-play text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{active}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-indigo-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Terminées</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-check-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{completed}</div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
        <div className="p-4">
          <form className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end" onSubmit={(e) => e.preventDefault()}>
            <div className="md:col-span-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="fas fa-search text-gray-400 text-sm" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Rechercher par nom, projet..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={projectId}
                onChange={(e) => {
                  setProjectId(e.target.value)
                  if (e.target.value) setSearchParams({ projectId: e.target.value })
                  else setSearchParams({})
                }}
              >
                <option value="">Tous les projets</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">Tous les statuts</option>
                <option value="PLANNED">Planifiée</option>
                <option value="IN_PROGRESS">En cours</option>
                <option value="COMPLETED">Terminée</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 bg-blue-800 hover:bg-blue-700 text-white font-medium px-3 py-2 text-sm rounded-md flex items-center justify-center border-0 cursor-pointer"
                >
                  <i className="fas fa-filter mr-1 text-xs" /> Filtrer
                </button>
                {(search || projectId || statusFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setProjectId('')
                      setStatusFilter('')
                      setSearchParams({})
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

      {/* Tableau compact */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6">
              <LoadingSpinner />
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200 w-1/4">
                    Campagne
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Projet
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Statut
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Tests
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Résultats
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-gray-500">
                      <i className="fas fa-play-circle text-3xl text-gray-300 mb-2 block" />
                      <p className="m-0 mb-2">Aucune campagne trouvée</p>
                      {(search || projectId || statusFilter) ? (
                        <button 
                          onClick={() => { setSearch(''); setProjectId(''); setStatusFilter(''); setSearchParams({}) }}
                          className="text-blue-600 hover:text-blue-800 text-sm bg-transparent border-0 cursor-pointer"
                        >
                          Réinitialiser les filtres
                        </button>
                      ) : (
                        <Link to={`${base}/campaigns/create`} className="text-blue-600 hover:text-blue-800 text-sm no-underline">
                          Créer une campagne
                        </Link>
                      )}
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => {
                    const project = projects.find((p) => p.id === c.projectId)
                    const testCount = c.testCaseIds?.length ?? 0
                    const execs = execByCampaign[c.id] ?? []
                    const passed = execs.filter((e) => normalizeExecutionStatus(e.status) === 'PASSED').length
                    const canEdit = c.status !== 'COMPLETED' && c.status !== 'CANCELLED'
                    
                    return (
                      <tr key={c.id} className="hover:bg-gray-50">
                        {/* Campagne */}
                        <td className="px-3 py-2">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center mr-2">
                              <i className="fas fa-play-circle text-blue-600 text-sm" />
                            </div>
                            <div className="min-w-0">
                              <Link to={`${base}/campaigns/${c.id}`} className="font-semibold text-gray-900 hover:text-blue-600 truncate block no-underline">
                                {c.name.length > 20 ? `${c.name.slice(0, 20)}...` : c.name}
                              </Link>
                              <div className="text-gray-500 truncate">
                                {formatDate(c.startDate)}
                                {c.endDate && ` → ${formatDate(c.endDate)}`}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Projet */}
                        <td className="px-3 py-2">
                          <div className="text-gray-900 truncate" title={project?.name}>
                            {project?.name ? (project.name.length > 15 ? `${project.name.slice(0, 15)}...` : project.name) : `#${c.projectId}`}
                          </div>
                          <div className="text-[10px] text-gray-500">
                            {creatorName(c.createdBy)}
                          </div>
                        </td>

                        {/* Statut */}
                        <td className="px-3 py-2">
                          <CampaignStatusBadge status={c.status} />
                        </td>

                        {/* Tests */}
                        <td className="px-3 py-2">
                          <div className="flex items-center">
                            <div className="text-center mr-2">
                              <div className="font-semibold">{testCount}</div>
                              <div className="text-[10px] text-gray-500">Cas</div>
                            </div>
                            <div className="text-center">
                              <div className="font-semibold">{execs.length}</div>
                              <div className="text-[10px] text-gray-500">Exéc.</div>
                            </div>
                          </div>
                        </td>

                        {/* Résultats */}
                        <td className="px-3 py-2">
                          <CampaignResultsCell totalCases={testCount} executed={execs.length} passed={passed} />
                        </td>

                        {/* Actions */}
                        <td className="px-3 py-2">
                          <div className="flex items-center space-x-1">
                            <Link
                              to={`${base}/campaigns/${c.id}`}
                              className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                              title="Voir les détails"
                            >
                              <i className="fas fa-eye text-xs" />
                            </Link>

                            {canManageCampaigns && canEdit && (
                              <Link
                                to={`${base}/campaigns/${c.id}/edit`}
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                                title="Modifier"
                              >
                                <i className="fas fa-pencil-alt text-xs" />
                              </Link>
                            )}

                            {canManageCampaigns && c.status === 'PLANNED' && (
                              <button
                                type="button"
                                title="Démarrer"
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-green-100 hover:bg-green-200 text-green-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                                onClick={() => handleStart(c.id)}
                              >
                                <i className="fas fa-play text-xs" />
                              </button>
                            )}

                            {canManageCampaigns && c.status === 'IN_PROGRESS' && (
                              <button
                                type="button"
                                title="Terminer"
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                                onClick={() => handleComplete(c.id)}
                              >
                                <i className="fas fa-check text-xs" />
                              </button>
                            )}

                            {canManageCampaigns && (
                              <button
                                type="button"
                                onClick={() => setDeleteCandidate(c)}
                                className="inline-flex items-center justify-center w-7 h-7 text-xs bg-red-100 hover:bg-red-200 text-red-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md border-0 cursor-pointer"
                                title="Supprimer"
                              >
                                <i className="fas fa-trash-alt text-xs" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de suppression */}
      <ConfirmModal
        isOpen={!!deleteCandidate}
        title="Confirmer la suppression"
        message={<>Êtes-vous sûr de vouloir supprimer la campagne <strong>{deleteCandidate?.name}</strong> ?</>}
        warningText="Cette action est irréversible."
        confirmText="Supprimer définitivement"
        onConfirm={handleDelete}
        onClose={() => setDeleteCandidate(null)}
      />
    </LaravelPageShell>
  )
}
