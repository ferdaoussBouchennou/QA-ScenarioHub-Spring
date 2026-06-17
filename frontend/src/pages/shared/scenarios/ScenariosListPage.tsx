import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { projectsApi, scenariosApi } from '../../../api/services'
import { useFlash } from '../../../context/FlashContext'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { Project, TestScenario } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function ScenariosListPage() {
  const base = useBasePath()
  const navigate = useNavigate()
  const { canValidateScenarios, isTesteur, isAdmin } = usePermissions()
  const { flash } = useFlash()
  
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  
  const [selected, setSelected] = useState<number[]>([])
  const [bulkAction, setBulkAction] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [scenarioToDelete, setScenarioToDelete] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    Promise.all([
      scenariosApi.list(),
      projectsApi.list()
    ])
      .then(([sList, pList]) => {
        setScenarios(sList)
        setProjects(pList)
      })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    return scenarios.filter((s) => {
      const q = search.toLowerCase()
      const matchSearch = !q || s.title.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q)
      const matchStatus = !statusFilter || s.validationStatus === statusFilter
      const matchProject = !projectFilter || s.projectId === Number(projectFilter)
      return matchSearch && matchStatus && matchProject
    })
  }, [scenarios, search, statusFilter, projectFilter])

  const pending = scenarios.filter((s) => s.validationStatus === 'PENDING').length
  const validated = scenarios.filter((s) => s.validationStatus === 'VALIDATED').length
  const rejected = scenarios.filter((s) => s.validationStatus === 'REJECTED').length

  const allSelected = filtered.length > 0 && selected.length === filtered.length
  
  function toggleAll() {
    setSelected(allSelected ? [] : filtered.map((s) => s.id))
  }
  
  function toggleOne(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  async function runBulk(e: React.FormEvent) {
    e.preventDefault()
    if (!bulkAction || selected.length === 0) return
    if (bulkAction === 'reject' && !rejectReason.trim()) {
      alert('Veuillez indiquer une raison de rejet.')
      return
    }
    
    if (bulkAction === 'delete') {
      if (!confirm(`Êtes-vous sûr de vouloir supprimer ${selected.length} scénario(s) ?`)) return
    }

    try {
      const res = await scenariosApi.bulkAction(bulkAction, selected, rejectReason)
      flash('success', `${res.count || selected.length} scénario(s) traité(s) avec succès.`)
      setSelected([])
      setBulkAction('')
      setRejectReason('')
      const list = await scenariosApi.list()
      setScenarios(list)
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  const handleDelete = async () => {
    if (!scenarioToDelete) return
    try {
      await scenariosApi.remove(scenarioToDelete.id)
      setScenarios(scenarios.filter(s => s.id !== scenarioToDelete.id))
      setDeleteModalOpen(false)
      flash('success', 'Scénario supprimé avec succès.')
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
          Gestion des Scénarios de Test
        </h1>
        {(!isTesteur || isAdmin) && (
          <Link
            to={`${base}/scenarios/create`}
            className="bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center text-sm no-underline"
          >
            <i className="fas fa-plus mr-2" />
            Nouveau Scénario
          </Link>
        )}
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Total scénarios</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-project-diagram text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{scenarios.length}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-yellow-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">En attente</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-clock text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{pending}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-green-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Validés</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-check-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{validated}</div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-red-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Rejetés</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-times-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{rejected}</div>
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
                  placeholder="Rechercher par titre, description, projet..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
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
                <option value="PENDING">En attente</option>
                <option value="VALIDATED">Validé</option>
                <option value="REJECTED">Rejeté</option>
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
                {(search || statusFilter || projectFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setStatusFilter('')
                      setProjectFilter('')
                    }}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-2 py-2 text-sm rounded-md border-0 cursor-pointer"
                  >
                    <i className="fas fa-times text-xs" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {error && <div className="text-red-600 mb-4 bg-red-50 p-3 rounded-md">{error}</div>}

      {/* Actions en lot */}
      {canValidateScenarios && selected.length > 0 && (
        <div className="bg-yellow-50 rounded-lg shadow-sm border border-yellow-200 mb-6 p-4">
          <form onSubmit={runBulk} className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex items-center text-yellow-800 font-medium whitespace-nowrap">
              <i className="fas fa-check-square mr-2" />
              {selected.length} scénario(s) sélectionné(s)
            </div>
            
            <div className="flex-grow flex flex-col sm:flex-row gap-3 w-full">
              <select
                className="block w-full sm:w-auto px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                required
              >
                <option value="">Choisir une action en lot...</option>
                <option value="validate">Valider les scénarios</option>
                <option value="reject">Rejeter les scénarios</option>
                {isAdmin && <option value="delete">Supprimer les scénarios</option>}
              </select>

              {bulkAction === 'reject' && (
                <textarea
                  className="block w-full sm:flex-grow px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  placeholder="Raison du rejet (obligatoire)"
                  rows={1}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  required
                />
              )}
            </div>

            <button
              type="submit"
              disabled={!bulkAction || (bulkAction === 'reject' && !rejectReason.trim())}
              className="w-full sm:w-auto bg-yellow-500 hover:bg-yellow-600 text-white font-medium px-4 py-2 text-sm rounded-md flex items-center justify-center border-0 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <i className="fas fa-play mr-2 text-xs" /> Exécuter
            </button>
          </form>
        </div>
      )}

      {/* Tableau des scénarios */}
      <div className="bg-white rounded-xl shadow-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 flex items-center m-0">
            <i className="fas fa-list-ul mr-3 text-blue-600" />
            Liste des scénarios de test
          </h3>
        </div>

        {loading ? (
          <div className="p-6">
            <LoadingSpinner />
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-3 py-8">
            <div className="text-center">
              <i className="fas fa-vial text-4xl text-gray-300 mb-3" />
              <h5 className="text-base font-semibold text-gray-600 mb-2 m-0">Aucun scénario trouvé</h5>
              <p className="text-gray-500 text-sm">
                {(search || statusFilter || projectFilter) 
                  ? "Aucun scénario ne correspond à vos critères de recherche"
                  : "Commencez par créer votre premier scénario de test"}
              </p>
              {!(search || statusFilter || projectFilter) && (!isTesteur || isAdmin) && (
                <Link
                  to={`${base}/scenarios/create`}
                  className="mt-3 inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-800 hover:bg-blue-700 no-underline"
                >
                  <i className="fas fa-plus mr-1" /> Créer un scénario
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  {canValidateScenarios && (
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200 w-8">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-file-alt mr-1" /> Titre
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-project-diagram mr-1" /> Projet
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-cube mr-1" /> Module
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-toggle-on mr-1" /> Statut
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-list-check mr-1" /> Cas
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-calendar-alt mr-1" /> Modifié
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider border-b-2 border-gray-200">
                    <i className="fas fa-cogs mr-1" /> Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    {canValidateScenarios && (
                      <td className="px-3 py-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selected.includes(s.id)}
                          onChange={() => toggleOne(s.id)}
                          className="form-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="flex items-center">
                        <div>
                          <Link
                            to={`${base}/scenarios/${s.id}`}
                            className="font-semibold text-gray-900 hover:text-blue-600 text-sm no-underline"
                          >
                            {s.title.length > 25 ? s.title.substring(0, 25) + '...' : s.title}
                          </Link>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {s.projectName ? (s.projectName.length > 15 ? s.projectName.substring(0, 15) + '...' : s.projectName) : `#${s.projectId}`}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {s.moduleName ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                          {s.moduleName.length > 15 ? s.moduleName.substring(0, 15) + '...' : s.moduleName}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {s.validationStatus === 'VALIDATED' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <i className="fas fa-check-circle mr-1" /> Validé
                        </span>
                      )}
                      {s.validationStatus === 'PENDING' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          <i className="fas fa-clock mr-1" /> En attente
                        </span>
                      )}
                      {s.validationStatus === 'REJECTED' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          <i className="fas fa-times-circle mr-1" /> Rejeté
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {s.testCasesCount || 0}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-500">
                      {s.updatedAt ? new Date(s.updatedAt).toLocaleDateString('fr-FR') : '—'}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center space-x-1">
                        <Link
                          to={`${base}/scenarios/${s.id}`}
                          className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-colors no-underline"
                          title="Voir les détails"
                        >
                          <i className="fas fa-eye text-xs" />
                        </Link>
                        {(!isTesteur || isAdmin) && (
                          <Link
                            to={`${base}/scenarios/${s.id}/edit`}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-colors no-underline"
                            title="Modifier"
                          >
                            <i className="fas fa-pencil-alt text-xs" />
                          </Link>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setScenarioToDelete({ id: s.id, name: s.title })
                              setDeleteModalOpen(true)
                            }}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-red-100 hover:bg-red-200 text-red-800 rounded-full transition-colors border-0 cursor-pointer"
                            title="Supprimer"
                          >
                            <i className="fas fa-trash-alt text-xs" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Confirmer la suppression"
        message={<>Êtes-vous sûr de vouloir supprimer le scénario <strong>{scenarioToDelete?.name}</strong> ?</>}
        warningText="Cette action supprimera également tous les cas de test associés. Cette action est irréversible."
        confirmText="Supprimer définitivement"
        onConfirm={handleDelete}
        onClose={() => setDeleteModalOpen(false)}
      />
    </LaravelPageShell>
  )
}
