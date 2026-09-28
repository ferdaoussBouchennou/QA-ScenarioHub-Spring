import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  adminApi,
  campaignsApi,
  downloadExecutionsExport,
  executionsApi,
  projectsApi,
  scenariosApi,
  testCasesApi,
} from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { useFlash } from '../../../context/FlashContext'
import type { TestCampaign, TestCase, TestExecution, TestScenario, User } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'
import { normalizeExecutionStatus } from '../../../utils/status'

function formatDuration(seconds?: number) {
  if (!seconds) return '--'
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

function roleLabel(role?: string) {
  switch (role) {
    case 'ADMIN': return 'Admin'
    case 'MANAGER': return 'Manager'
    case 'TESTEUR_JUNIOR': return 'Testeur'
    default: return role || ''
  }
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '--'
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

function formatTime(dateStr?: string) {
  if (!dateStr) return '--'
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function formatRelative(dateStr?: string) {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return "Aujourd'hui"
  if (days === 1) return 'Hier'
  if (days < 7) return `Il y a ${days} j`
  if (days < 30) return `Il y a ${Math.floor(days / 7)} sem.`
  return `Il y a ${Math.floor(days / 30)} mois`
}

export function ExecutionsListPage() {
  const base = useBasePath()
  const [searchParams, setSearchParams] = useSearchParams()
  const projectId = searchParams.get('projectId')
  const campaignId = searchParams.get('campaignId')
  const { isAdmin, isManager, isTesteur } = usePermissions()
  const { flash } = useFlash()

  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [campaigns, setCampaigns] = useState<TestCampaign[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [projects, setProjects] = useState<{ id: number; name: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [campaignFilter, setCampaignFilter] = useState(campaignId || '')
  const [executorFilter, setExecutorFilter] = useState('')
  const [dateFromFilter, setDateFromFilter] = useState('')
  const [dateToFilter, setDateToFilter] = useState('')
  const [exportFormat, setExportFormat] = useState('csv')
  
  const [selected, setSelected] = useState<number[]>([])
  const [deleteCandidate, setDeleteCandidate] = useState<TestExecution | null>(null)

  useEffect(() => {
    Promise.all([
      campaignsApi.list().catch(() => [] as TestCampaign[]),
      testCasesApi.list().catch(() => [] as TestCase[]),
      scenariosApi.list().catch(() => [] as TestScenario[]),
      projectsApi.list().catch(() => []),
      isAdmin || isManager ? adminApi.users.list().catch(() => [] as User[]) : Promise.resolve([] as User[]),
    ]).then(([c, tc, sc, pr, us]) => {
      setCampaigns(c)
      setTestCases(tc)
      setScenarios(sc)
      setProjects(pr.map((p) => ({ id: p.id, name: p.name })))
      setUsers(us)
    })
  }, [isAdmin, isManager])

  useEffect(() => {
    setLoading(true)
    async function load() {
      if (campaignId) return executionsApi.byCampaign(Number(campaignId))
      if (projectId) return executionsApi.byProject(Number(projectId))
      return executionsApi.list()
    }
    load()
      .then(setExecutions)
      .catch(() => setExecutions([]))
      .finally(() => setLoading(false))
  }, [projectId, campaignId])

  const caseMap = useMemo(() => new Map(testCases.map((tc) => [tc.id, tc])), [testCases])
  const scenarioMap = useMemo(() => new Map(scenarios.map((s) => [s.id, s])), [scenarios])
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects])
  const campaignMap = useMemo(() => new Map(campaigns.map((c) => [c.id, c])), [campaigns])
  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users])

  const executors = useMemo(() => {
    const ids = new Set(executions.map((e) => e.executedBy || e.testerId).filter(Boolean) as number[])
    return users.filter((u) => ids.has(u.id))
  }, [executions, users])

  const filtered = useMemo(() => {
    return executions.filter((e) => {
      const tc = caseMap.get(e.testCaseId)
      const q = search.toLowerCase()
      const matchSearch = !q || (tc?.title.toLowerCase().includes(q))
      const matchStatus = !statusFilter || normalizeExecutionStatus(e.status) === statusFilter
      const matchCamp = !campaignFilter || String(e.campaignId) === campaignFilter
      const matchExec = !executorFilter || String(e.executedBy || e.testerId) === executorFilter
      let matchDate = true
      if (dateFromFilter && e.executedAt) {
        matchDate = new Date(e.executedAt) >= new Date(dateFromFilter)
      }
      return matchSearch && matchStatus && matchCamp && matchExec && matchDate
    })
  }, [executions, search, statusFilter, campaignFilter, executorFilter, dateFromFilter, caseMap])

  const stats = useMemo(() => {
    let passed = 0, failed = 0, blocked = 0, skipped = 0
    executions.forEach((e) => {
      const st = normalizeExecutionStatus(e.status)
      if (st === 'PASSED') passed++
      if (st === 'FAILED') failed++
      if (st === 'BLOCKED') blocked++
      if (st === 'SKIPPED') skipped++
    })
    return { passed, failed, blocked, skipped }
  }, [executions])

  const toggleSelect = (id: number) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }
  const toggleAll = () => {
    if (selected.length === filtered.length) setSelected([])
    else setSelected(filtered.map((e) => e.id))
  }

  async function handleDelete(id: number) {
    try {
      await executionsApi.remove(id)
      setExecutions((prev) => prev.filter((e) => e.id !== id))
      setSelected((prev) => prev.filter((x) => x !== id))
      flash('success', 'Exécution supprimée avec succès')
      setDeleteCandidate(null)
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  async function bulkDelete() {
    if (!window.confirm(`Supprimer ${selected.length} exécutions ?`)) return
    try {
      await Promise.all(selected.map((id) => executionsApi.remove(id)))
      setExecutions((prev) => prev.filter((e) => !selected.includes(e.id)))
      setSelected([])
      flash('success', `${selected.length} exécutions supprimées`)
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      await downloadExecutionsExport(exportFormat, campaignFilter ? Number(campaignFilter) : undefined)
      setShowExportModal(false)
      flash('success', 'Export lancé avec succès')
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setExporting(false)
    }
  }

  const getStatusBadge = (statusStr: string) => {
    const status = normalizeExecutionStatus(statusStr)
    let badgeClass = 'bg-gray-100 text-gray-800'
    let icon = ''
    let label: string = status
    
    if (status === 'PASSED') { badgeClass = 'bg-green-100 text-green-800'; icon = 'fa-check'; label = 'Réussie' }
    else if (status === 'FAILED') { badgeClass = 'bg-red-100 text-red-800'; icon = 'fa-times'; label = 'Échouée' }
    else if (status === 'BLOCKED') { badgeClass = 'bg-orange-100 text-orange-800'; icon = 'fa-exclamation-triangle'; label = 'Bloquée' }
    else if (status === 'SKIPPED') { badgeClass = 'bg-gray-100 text-gray-800'; icon = 'fa-minus'; label = 'Ignorée' }
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${badgeClass}`}>
        <i className={`fas ${icon} mr-1`} />{label}
      </span>
    )
  }

  const getCampaignStatusClass = (status: string) => {
    const s = status.toUpperCase()
    if (s === 'PLANNED') return 'bg-yellow-100 text-yellow-800'
    if (s === 'IN_PROGRESS') return 'bg-blue-100 text-blue-800'
    if (s === 'COMPLETED') return 'bg-green-100 text-green-800'
    return 'bg-gray-100 text-gray-800'
  }

  return (
    <LaravelPageShell>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-0">
          <i className="fas fa-tasks mr-2 text-blue-800" />
          Gestion des Exécutions
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowExportModal(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center text-sm border-0 cursor-pointer"
          >
            <i className="fas fa-download mr-2" />
            Exporter
          </button>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Total</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-tasks text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{executions.length}</div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-green-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Réussies</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-check-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.passed}</div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-red-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Échouées</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-times-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.failed}</div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-orange-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Bloquées</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-exclamation-triangle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.blocked}</div>
        </div>
        
        <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-gray-500 hover:shadow-lg transition-all duration-300">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">Ignorées</h3>
            <div className="w-8 h-8 bg-gradient-to-r from-gray-500 to-gray-600 rounded-lg flex items-center justify-center">
              <i className="fas fa-minus-circle text-white text-sm" />
            </div>
          </div>
          <div className="text-2xl font-bold text-gray-900">{stats.skipped}</div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
        <div className="p-4">
          <form onSubmit={e => e.preventDefault()} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="fas fa-search text-gray-400 text-sm" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Rechercher..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Tous les statuts</option>
                <option value="PASSED">Réussie</option>
                <option value="FAILED">Échouée</option>
                <option value="BLOCKED">Bloquée</option>
                <option value="SKIPPED">Ignorée</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={campaignFilter}
                onChange={e => {
                  setCampaignFilter(e.target.value)
                  if (e.target.value) setSearchParams({ campaignId: e.target.value })
                  else setSearchParams({})
                }}
              >
                <option value="">Toutes les campagnes</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={executorFilter}
                onChange={e => setExecutorFilter(e.target.value)}
              >
                <option value="">Tous les exécuteurs</option>
                {executors.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <input
                type="date"
                className="block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={dateFromFilter}
                onChange={e => setDateFromFilter(e.target.value)}
              />
            </div>

            <div className="md:col-span-1">
              <div className="flex gap-2">
                <button type="button" className="flex-1 bg-blue-800 hover:bg-blue-700 text-white font-medium px-3 py-2 text-sm rounded-md flex items-center justify-center border-0 cursor-pointer">
                  <i className="fas fa-filter mr-1 text-xs" /> Filtrer
                </button>
                {(search || statusFilter || campaignFilter || executorFilter || dateFromFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setStatusFilter('')
                      setCampaignFilter('')
                      setExecutorFilter('')
                      setDateFromFilter('')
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

      {/* Tableau des exécutions */}
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-6"><LoadingSpinner /></div>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200 w-10">
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 text-blue-600 cursor-pointer"
                      checked={filtered.length > 0 && selected.length === filtered.length}
                      onChange={toggleAll}
                    />
                  </th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200 w-1/4">Cas de test</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Campagne</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Statut</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Exécuteur</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Date</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Durée</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600 uppercase tracking-wider border-b border-gray-200">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                      <i className="fas fa-tasks text-3xl text-gray-300 mb-2 block" />
                      <p className="m-0">Aucune exécution trouvée</p>
                    </td>
                  </tr>
                ) : filtered.map((ex) => {
                  const tc = caseMap.get(ex.testCaseId)
                  const sc = scenarioMap.get(tc?.testScenarioId || 0)
                  const pName = projectMap.get(sc?.projectId || 0)
                  const camp = campaignMap.get(ex.campaignId || 0)
                  const executorId = ex.executedBy || ex.testerId
                  const exUser = userMap.get(executorId || 0)
                  
                  return (
                    <tr key={ex.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300 text-blue-600 cursor-pointer"
                          checked={selected.includes(ex.id)}
                          onChange={() => toggleSelect(ex.id)}
                        />
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8 bg-green-100 rounded-lg flex items-center justify-center mr-2">
                            <i className="fas fa-vial text-green-600 text-sm" />
                          </div>
                          <div className="min-w-0">
                            <Link to={`${base}/executions/${ex.id}`} className="font-semibold text-gray-900 hover:text-blue-600 truncate block no-underline">
                              {tc?.title ? (tc.title.length > 25 ? `${tc.title.slice(0, 25)}...` : tc.title) : `#${ex.testCaseId}`}
                            </Link>
                            <div className="text-gray-500 truncate text-[10px]">
                              {sc?.title ? (sc.title.length > 25 ? `${sc.title.slice(0, 25)}...` : sc.title) : '--'}
                            </div>
                            <div className="text-gray-400 truncate text-[10px]">
                              {pName ? (pName.length > 20 ? `${pName.slice(0, 20)}...` : pName) : '--'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        {camp ? (
                          <>
                            <div className="text-gray-900 truncate" title={camp.name}>
                              {camp.name.length > 15 ? `${camp.name.slice(0, 15)}...` : camp.name}
                            </div>
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium ${getCampaignStatusClass(camp.status)}`}>
                              {camp.status === 'IN_PROGRESS' ? 'En cours' : camp.status === 'PLANNED' ? 'Planifiée' : camp.status === 'COMPLETED' ? 'Terminée' : camp.status}
                            </span>
                          </>
                        ) : (
                          <span className="text-gray-400 text-sm">Test isolé</span>
                        )}
                      </td>

                      <td className="px-3 py-2">
                        {getStatusBadge(ex.status)}
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-6 w-6 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                            <span className="text-blue-600 font-semibold text-xs">
                              {exUser?.name ? exUser.name.charAt(0).toUpperCase() : '?'}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-gray-900 truncate">
                              {exUser?.name ? (exUser.name.length > 12 ? `${exUser.name.slice(0, 12)}...` : exUser.name) : 'Inconnu'}
                            </div>
                            <div className="text-gray-500 text-[10px]">
                              {roleLabel(exUser?.role)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        <div className="text-gray-900">{formatDate(ex.executedAt || ex.executionDate)}</div>
                        <div className="text-gray-500 text-[10px]">{formatTime(ex.executedAt || ex.executionDate)}</div>
                        <div className="text-gray-400 text-[10px]">{formatRelative(ex.executedAt || ex.executionDate)}</div>
                      </td>

                      <td className="px-3 py-2">
                        <div className="text-gray-900">
                          {ex.executionTime ? formatDuration(ex.executionTime) : <span className="text-gray-400">--</span>}
                        </div>
                      </td>

                      <td className="px-3 py-2">
                        <div className="flex items-center space-x-1">
                          <Link
                            to={`${base}/executions/${ex.id}`}
                            className="inline-flex items-center justify-center w-7 h-7 text-xs bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                            title="Voir les détails"
                          >
                            <i className="fas fa-eye text-xs" />
                          </Link>
                          
                          {(isAdmin || isManager || (isTesteur && executorId === exUser?.id)) && (
                            <Link
                              to={`${base}/executions/${ex.id}/edit`}
                              className="inline-flex items-center justify-center w-7 h-7 text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline"
                              title="Modifier"
                            >
                              <i className="fas fa-pencil-alt text-xs" />
                            </Link>
                          )}

                          {(isAdmin || isManager) && (
                            <button
                              type="button"
                              onClick={() => setDeleteCandidate(ex)}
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
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Actions en lot */}
        {selected.length > 0 && (
          <div className="px-3 py-2 bg-blue-50 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-blue-800">
                <span className="font-bold">{selected.length}</span> élément(s) sélectionné(s)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowExportModal(true)}
                  className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-md border-0 cursor-pointer"
                >
                  <i className="fas fa-download mr-1" />Exporter
                </button>
                {(isAdmin || isManager) && (
                  <button
                    type="button"
                    onClick={bulkDelete}
                    className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-sm rounded-md border-0 cursor-pointer"
                  >
                    <i className="fas fa-trash mr-1" />Supprimer
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!deleteCandidate}
        title="Confirmer la suppression"
        message={<>Êtes-vous sûr de vouloir supprimer l'exécution du cas de test <strong>{caseMap.get(deleteCandidate?.testCaseId || 0)?.title}</strong> ?</>}
        warningText="Cette action est irréversible et supprimera tous les résultats associés."
        confirmText="Supprimer définitivement"
        onConfirm={() => deleteCandidate && handleDelete(deleteCandidate.id)}
        onClose={() => setDeleteCandidate(null)}
      />

      {/* Modal d'export */}
      {showExportModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full m-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-indigo-600 flex items-center m-0">
                <i className="fas fa-download mr-2" />
                Exporter les exécutions
              </h3>
              <button type="button" onClick={() => setShowExportModal(false)} className="text-gray-400 hover:text-gray-600 bg-transparent border-0 cursor-pointer">
                <i className="fas fa-times text-lg" />
              </button>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Format d'export</label>
              <select
                className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                value={exportFormat}
                onChange={e => setExportFormat(e.target.value)}
              >
                <option value="csv">CSV</option>
                <option value="excel">Excel</option>
                <option value="pdf">PDF</option>
              </select>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Période</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  value={dateFromFilter}
                  onChange={e => setDateFromFilter(e.target.value)}
                  placeholder="Date début"
                />
                <input
                  type="date"
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                  value={dateToFilter}
                  onChange={e => setDateToFilter(e.target.value)}
                  placeholder="Date fin"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors border-0 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors flex items-center border-0 cursor-pointer disabled:opacity-70"
              >
                {exporting ? <><i className="fas fa-spinner fa-spin mr-2" />Export...</> : <><i className="fas fa-download mr-2" />Exporter</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </LaravelPageShell>
  )
}
