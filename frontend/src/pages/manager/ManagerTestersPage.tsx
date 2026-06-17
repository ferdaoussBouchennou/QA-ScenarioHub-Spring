import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { managerApi, projectsApi } from '../../api/services'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import type { User } from '../../types/api'
import type { Project } from '../../types/models'
import { getErrorMessage } from '../../utils/errors'

interface TesterWithProjects {
  tester: User
  assignedProjects: { id: number; name: string }[]
}

export function ManagerTestersPage() {
  const [testersData, setTestersData] = useState<TesterWithProjects[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  
  // Filters
  const [search, setSearch] = useState('')
  const [projectFilter, setProjectFilter] = useState<number | ''>('')
  const [assignmentStatus, setAssignmentStatus] = useState<string>('')
  
  const [selected, setSelected] = useState<number[]>([])
  const [loading, setLoading] = useState(true)

  // Modals
  const [assignModalTester, setAssignModalTester] = useState<User | null>(null)
  const [unassignModalTester, setUnassignModalTester] = useState<User | null>(null)
  const [showBulkAssign, setShowBulkAssign] = useState(false)
  const [showBulkUnassign, setShowBulkUnassign] = useState(false)

  // Form states for modals
  const [selectedProjectId, setSelectedProjectId] = useState<number | ''>('')

  useEffect(() => {
    projectsApi.list().then(setProjects).catch(console.error)
    loadTesters()
  }, [])

  async function loadTesters() {
    setLoading(true)
    try {
      const testers = await managerApi.testers.list()
      const enriched: TesterWithProjects[] = await Promise.all(
        testers.map(async (tester) => {
          try {
            const details = await managerApi.testers.get(tester.id)
            return {
              tester: details.tester,
              assignedProjects: details.assignedProjects || [],
            }
          } catch {
            return { tester, assignedProjects: [] }
          }
        }),
      )
      setTestersData(enriched)
    } catch (err) {
      console.error(err)
      setTestersData([])
    } finally {
      setLoading(false)
    }
  }

  // Client-side filtering to match Laravel functionality
  const filteredData = useMemo(() => {
    return testersData.filter(({ tester, assignedProjects }) => {
      // Search
      const q = search.toLowerCase()
      if (q && !tester.name.toLowerCase().includes(q) && !tester.email.toLowerCase().includes(q)) {
        return false
      }
      
      // Project Filter
      if (projectFilter !== '') {
        if (!assignedProjects.some(p => p.id === projectFilter)) return false
      }

      // Assignment Status Filter
      if (assignmentStatus === 'assigned' && assignedProjects.length === 0) return false
      if (assignmentStatus === 'not_assigned' && assignedProjects.length > 0) return false

      return true
    })
  }, [testersData, search, projectFilter, assignmentStatus])

  const assignedCount = useMemo(() => testersData.filter(d => d.assignedProjects.length > 0).length, [testersData])

  // Bulk Actions
  async function handleBulkAssign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProjectId || selected.length === 0) return
    try {
      await managerApi.testers.bulkAssign(Number(selectedProjectId), selected)
      setShowBulkAssign(false)
      setSelected([])
      setSelectedProjectId('')
      loadTesters()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  async function handleBulkUnassign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProjectId || selected.length === 0) return
    try {
      await managerApi.testers.bulkUnassign(Number(selectedProjectId), selected)
      setShowBulkUnassign(false)
      setSelected([])
      setSelectedProjectId('')
      loadTesters()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  // Individual Actions
  async function handleAssign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProjectId || !assignModalTester) return
    try {
      await managerApi.testers.assign(Number(selectedProjectId), assignModalTester.id)
      setAssignModalTester(null)
      setSelectedProjectId('')
      loadTesters()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  async function handleUnassign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProjectId || !unassignModalTester) return
    try {
      await managerApi.testers.unassign(Number(selectedProjectId), unassignModalTester.id)
      setUnassignModalTester(null)
      setSelectedProjectId('')
      loadTesters()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelected(filteredData.map(d => d.tester.id))
    } else {
      setSelected([])
    }
  }

  const toggleSelect = (id: number) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  return (
    <LaravelPageShell>
      {/* Header */}
      <div className="bg-white rounded-2xl shadow-xl border border-indigo-200 mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-700 to-indigo-600 px-6 py-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center m-0">
            <i className="fas fa-users mr-3" />
            Gestion des Testeurs
          </h1>
          <p className="text-purple-100 text-lg m-0">Assignez et gérez vos testeurs sur vos projets</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium uppercase tracking-wide m-0">Total Testeurs</p>
              <p className="text-3xl font-bold text-gray-800 mt-2 m-0">{testersData.length}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <i className="fas fa-users text-white text-xl" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium uppercase tracking-wide m-0">Assignés</p>
              <p className="text-3xl font-bold text-emerald-600 mt-2 m-0">{assignedCount}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-500 rounded-xl flex items-center justify-center">
              <i className="fas fa-user-check text-white text-xl" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium uppercase tracking-wide m-0">Disponibles</p>
              <p className="text-3xl font-bold text-amber-600 mt-2 m-0">{testersData.length - assignedCount}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-r from-amber-500 to-orange-500 rounded-xl flex items-center justify-center">
              <i className="fas fa-user-clock text-white text-xl" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-lg transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium uppercase tracking-wide m-0">Mes Projets</p>
              <p className="text-3xl font-bold text-blue-600 mt-2 m-0">{projects.length}</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl flex items-center justify-center">
              <i className="fas fa-project-diagram text-white text-xl" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <i className="fas fa-search text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-12 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              placeholder="Rechercher un testeur par nom ou email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="lg:w-56">
            <select
              className="block w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Tous les projets</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className="lg:w-48">
            <select
              className="block w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
              value={assignmentStatus}
              onChange={(e) => setAssignmentStatus(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="assigned">Assignés au projet</option>
              <option value="not_assigned">Non assignés</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selected.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-indigo-200 mb-6 p-4 animate-fade-in">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
            <span className="text-sm font-medium text-gray-700">
              <span className="font-bold text-indigo-600">{selected.length}</span> testeur(s) sélectionné(s)
            </span>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { setShowBulkAssign(true); setSelectedProjectId(''); }}
                className="bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-medium px-4 py-2 rounded-lg transition-colors flex items-center border-0 cursor-pointer"
              >
                <i className="fas fa-plus mr-2" /> Assigner au projet
              </button>
              <button
                type="button"
                onClick={() => { setShowBulkUnassign(true); setSelectedProjectId(''); }}
                className="bg-amber-100 hover:bg-amber-200 text-amber-800 font-medium px-4 py-2 rounded-lg transition-colors flex items-center border-0 cursor-pointer"
              >
                <i className="fas fa-minus mr-2" /> Retirer du projet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Testers List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-gray-50">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center m-0">
            <i className="fas fa-users mr-3 text-purple-600" />
            Testeurs ({filteredData.length})
          </h2>
          <label className="flex items-center text-sm text-gray-600 cursor-pointer">
            <input
              type="checkbox"
              className="mr-2 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              checked={selected.length === filteredData.length && filteredData.length > 0}
              onChange={handleSelectAll}
            />
            Tout sélectionner
          </label>
        </div>

        {loading ? (
          <div className="p-12"><LoadingSpinner /></div>
        ) : filteredData.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-users text-3xl text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">Aucun testeur trouvé</h3>
            <p className="text-gray-500">Essayez de modifier vos filtres de recherche.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredData.map(({ tester, assignedProjects }) => (
              <div key={tester.id} className="p-6 hover:bg-gray-50 transition-colors flex items-start gap-4">
                <div className="pt-1">
                  <input
                    type="checkbox"
                    className="rounded border-gray-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                    checked={selected.includes(tester.id)}
                    onChange={() => toggleSelect(tester.id)}
                  />
                </div>
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-semibold">{tester.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-lg font-semibold text-gray-900 m-0">{tester.name}</h3>
                        {tester.isActive ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                            <i className="fas fa-circle mr-1" style={{fontSize: '6px'}} /> Actif
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <i className="fas fa-circle mr-1" style={{fontSize: '6px'}} /> Inactif
                          </span>
                        )}
                      </div>
                      <p className="text-gray-500 text-sm mb-3 m-0">{tester.email}</p>
                      
                      <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                        <span className="flex items-center"><i className="fas fa-briefcase mr-1.5" /> Testeur Junior</span>
                        {tester.createdAt && (
                          <span className="flex items-center"><i className="fas fa-calendar mr-1.5" /> Rejoint le {new Date(tester.createdAt).toLocaleDateString('fr-FR')}</span>
                        )}
                      </div>

                      {assignedProjects.length > 0 ? (
                        <div>
                          <p className="text-xs font-medium text-indigo-700 mb-1.5 m-0 flex items-center">
                            <i className="fas fa-project-diagram mr-1" /> {assignedProjects.length} projet(s) assigné(s)
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {assignedProjects.map(p => (
                              <span key={p.id} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                                {p.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                            <i className="fas fa-user-clock mr-1.5" /> Disponible (Aucun projet)
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <Link to={`/manager/testers/${tester.id}`} className="inline-flex items-center justify-center w-8 h-8 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition-colors no-underline">
                        <i className="fas fa-eye" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => { setAssignModalTester(tester); setSelectedProjectId(''); }}
                        className="inline-flex items-center px-3 py-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors border-0 cursor-pointer text-sm font-medium"
                      >
                        <i className="fas fa-plus mr-1.5" /> Assigner
                      </button>
                      {assignedProjects.length > 0 && (
                        <button
                          type="button"
                          onClick={() => { setUnassignModalTester(tester); setSelectedProjectId(''); }}
                          className="inline-flex items-center px-3 py-1.5 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors border-0 cursor-pointer text-sm font-medium"
                        >
                          <i className="fas fa-minus mr-1.5" /> Retirer
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modals */}
      
      {/* Assign Modal */}
      {assignModalTester && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setAssignModalTester(null)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleAssign}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-emerald-100 sm:mx-0 sm:h-10 sm:w-10">
                      <i className="fas fa-user-plus text-emerald-600"></i>
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                        Assigner au projet
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500 mb-4">
                          Sélectionnez le projet auquel vous souhaitez assigner <strong>{assignModalTester.name}</strong>.
                        </p>
                        <select
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md border"
                          value={selectedProjectId}
                          onChange={e => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
                          required
                        >
                          <option value="">-- Choisir un projet --</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-emerald-600 text-base font-medium text-white hover:bg-emerald-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Assigner
                  </button>
                  <button type="button" onClick={() => setAssignModalTester(null)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Unassign Modal */}
      {unassignModalTester && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setUnassignModalTester(null)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleUnassign}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-amber-100 sm:mx-0 sm:h-10 sm:w-10">
                      <i className="fas fa-user-minus text-amber-600"></i>
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                        Retirer du projet
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500 mb-4">
                          Sélectionnez le projet duquel vous souhaitez retirer <strong>{unassignModalTester.name}</strong>.
                        </p>
                        <select
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-amber-500 focus:border-amber-500 sm:text-sm rounded-md border"
                          value={selectedProjectId}
                          onChange={e => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
                          required
                        >
                          <option value="">-- Choisir un projet --</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-amber-600 text-base font-medium text-white hover:bg-amber-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Retirer
                  </button>
                  <button type="button" onClick={() => setUnassignModalTester(null)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Assign Modal */}
      {showBulkAssign && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowBulkAssign(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleBulkAssign}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-emerald-100 sm:mx-0 sm:h-10 sm:w-10">
                      <i className="fas fa-users text-emerald-600"></i>
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                        Assignation en lot
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500 mb-4">
                          Assigner les <strong>{selected.length}</strong> testeurs sélectionnés à un projet.
                        </p>
                        <select
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md border"
                          value={selectedProjectId}
                          onChange={e => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
                          required
                        >
                          <option value="">-- Choisir un projet --</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-emerald-600 text-base font-medium text-white hover:bg-emerald-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Assigner ({selected.length})
                  </button>
                  <button type="button" onClick={() => setShowBulkAssign(false)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Unassign Modal */}
      {showBulkUnassign && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setShowBulkUnassign(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleBulkUnassign}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <div className="sm:flex sm:items-start">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-amber-100 sm:mx-0 sm:h-10 sm:w-10">
                      <i className="fas fa-user-minus text-amber-600"></i>
                    </div>
                    <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                      <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                        Désassignation en lot
                      </h3>
                      <div className="mt-2">
                        <p className="text-sm text-gray-500 mb-4">
                          Retirer les <strong>{selected.length}</strong> testeurs sélectionnés d'un projet.
                        </p>
                        <select
                          className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-amber-500 focus:border-amber-500 sm:text-sm rounded-md border"
                          value={selectedProjectId}
                          onChange={e => setSelectedProjectId(e.target.value ? Number(e.target.value) : '')}
                          required
                        >
                          <option value="">-- Choisir un projet --</option>
                          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-amber-600 text-base font-medium text-white hover:bg-amber-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Retirer ({selected.length})
                  </button>
                  <button type="button" onClick={() => setShowBulkUnassign(false)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm cursor-pointer">
                    Annuler
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

    </LaravelPageShell>
  )
}
