import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  adminApi,
  bugsApi,
  campaignsApi,
  downloadCampaignReport,
  executionsApi,
  managerApi,
  projectsApi,
  scenariosApi,
  testCasesApi,
} from '../../../api/services'
import { CampaignProgressLineChart } from '../../../components/charts/CampaignProgressLineChart'
import { ExecutionStatusDoughnut } from '../../../components/charts/ExecutionStatusDoughnut'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { useFlash } from '../../../context/FlashContext'
import type {
  Bug,
  CampaignAssignment,
  Project,
  TestCampaign,
  TestCase,
  TestExecution,
  TestScenario,
  User,
} from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'
import { countExecutionsByStatus, normalizeCampaignStatus, normalizeExecutionStatus } from '../../../utils/status'

type TabId = 'scenarios' | 'testers' | 'executions' | 'bugs'

function formatDate(dateStr?: string) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('fr-FR')
}

function campaignDurationDays(start?: string, end?: string) {
  if (!start || !end) return null
  const diff = new Date(end).getTime() - new Date(start).getTime()
  return Math.max(1, Math.ceil(diff / 86400000))
}

export function CampaignDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const { canManageCampaigns } = usePermissions()
  const { flash } = useFlash()
  
  const [campaign, setCampaign] = useState<TestCampaign | null>(null)
  const [project, setProject] = useState<Project | null>(null)
  const [creator, setCreator] = useState<User | null>(null)
  const [assignments, setAssignments] = useState<CampaignAssignment[]>([])
  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [testers, setTesters] = useState<User[]>([])
  const [allUsers, setAllUsers] = useState<User[]>([])
  const [projectTestCases, setProjectTestCases] = useState<TestCase[]>([])
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [bugs, setBugs] = useState<Bug[]>([])
  
  const [tab, setTab] = useState<TabId>('scenarios')
  const [loading, setLoading] = useState(true)

  function reload() {
    return Promise.all([
      campaignsApi.get(Number(id)),
      campaignsApi.assignments(Number(id)),
      executionsApi.byCampaign(Number(id)),
      bugsApi.byCampaign(Number(id)).catch(() => [] as Bug[]),
    ]).then(async ([c, a, ex, b]) => {
      setCampaign(c)
      setAssignments(a)
      setExecutions(ex)
      setBugs(b)
      const [p, users] = await Promise.all([
        projectsApi.get(c.projectId).catch(() => null),
        canManageCampaigns ? adminApi.users.list().catch(() => [] as User[]) : Promise.resolve([] as User[]),
      ])
      setProject(p)
      setAllUsers(users)
      if (c.createdBy) {
        setCreator(users.find((u) => u.id === c.createdBy) || null)
      }
      if (c.projectId) {
        managerApi.testers.list(c.projectId).then(setTesters).catch(() => setTesters([]))
      }
    })
  }

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!campaign?.projectId) return
    const projectId = campaign.projectId
    scenariosApi.byProject(projectId).then(setScenarios).catch(() => setScenarios([]))
    testCasesApi.list({ projectId }).then(setProjectTestCases).catch(() => setProjectTestCases([]))
  }, [campaign?.projectId])

  const testCases = useMemo(() => {
    if (!campaign?.testCaseIds) return []
    return projectTestCases.filter((tc) => campaign.testCaseIds?.includes(tc.id))
  }, [projectTestCases, campaign])

  async function action(fn: () => Promise<unknown>, label: string) {
    try {
      await fn()
      flash('success', label)
      await reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  const campaignStatus = campaign ? normalizeCampaignStatus(campaign.status) : 'PLANNED'
  const statusCounts = useMemo(() => countExecutionsByStatus(executions), [executions])
  const passed = statusCounts.PASSED ?? 0
  const failed = statusCounts.FAILED ?? 0
  const blocked = statusCounts.BLOCKED ?? 0
  const skipped = statusCounts.SKIPPED ?? 0
  const rate = executions.length ? Math.round((passed / executions.length) * 100) : 0
  const executedCaseIds = new Set(executions.map((e) => e.testCaseId))
  const notExecuted = testCases.length - executedCaseIds.size
  const completionRate = testCases.length ? Math.round((executedCaseIds.size / testCases.length) * 100) : 0

  const scenarioStats = useMemo(() => {
    return scenarios
      .map((s) => {
        const cases = testCases.filter((tc) => tc.testScenarioId === s.id)
        const caseIds = cases.map((c) => c.id)
        const exs = executions.filter((e) => caseIds.includes(e.testCaseId))
        const executedIds = new Set(exs.map((e) => e.testCaseId))
        return {
          scenario: s,
          total: cases.length,
          executed: executedIds.size,
          passed: exs.filter((e) => normalizeExecutionStatus(e.status) === 'PASSED').length,
          failed: exs.filter((e) => normalizeExecutionStatus(e.status) === 'FAILED').length,
          blocked: exs.filter((e) => normalizeExecutionStatus(e.status) === 'BLOCKED').length,
          skipped: exs.filter((e) => normalizeExecutionStatus(e.status) === 'SKIPPED').length,
          notExecuted: cases.length - executedIds.size,
        }
      })
      .filter((s) => s.total > 0)
  }, [scenarios, testCases, executions])

  const testerStats = useMemo(() => {
    const executedByMap = new Map<number, TestExecution[]>()
    executions.forEach(e => {
      const uId = e.executedBy || e.testerId
      if (uId) {
        if (!executedByMap.has(uId)) executedByMap.set(uId, [])
        executedByMap.get(uId)!.push(e)
      }
    })
    
    // We want to list all assigned testers + anyone who executed
    const assignedIds = new Set(assignments.map(a => a.userId))
    const userIds = new Set([...Array.from(executedByMap.keys()), ...Array.from(assignedIds)])
    
    return Array.from(userIds).map(uId => {
      const user = allUsers.find(u => u.id === uId) || testers.find(t => t.id === uId) || { id: uId, name: `Utilisateur #${uId}`, email: '' }
      const exs = executedByMap.get(uId) || []
      return {
        tester: user as User,
        total_executed: exs.length,
        passed: exs.filter((e) => normalizeExecutionStatus(e.status) === 'PASSED').length,
        failed: exs.filter((e) => normalizeExecutionStatus(e.status) === 'FAILED').length,
        blocked: exs.filter((e) => normalizeExecutionStatus(e.status) === 'BLOCKED').length,
        skipped: exs.filter((e) => normalizeExecutionStatus(e.status) === 'SKIPPED').length,
      }
    }).sort((a, b) => b.total_executed - a.total_executed)
  }, [executions, assignments, allUsers, testers])

  if (loading) {
    return <LaravelPageShell><div className="p-12 text-center text-gray-500"><i className="fas fa-spinner fa-spin text-3xl mb-3 block" />Chargement...</div></LaravelPageShell>
  }
  if (!campaign) return <LaravelPageShell>Campagne non trouvée.</LaravelPageShell>

  const duration = campaignDurationDays(campaign.startDate, campaign.endDate)
  const canEdit = canManageCampaigns && campaignStatus !== 'COMPLETED' && campaignStatus !== 'CANCELLED'
  const canStart = canManageCampaigns && campaignStatus === 'PLANNED'
  const canComplete = canManageCampaigns && campaignStatus === 'IN_PROGRESS'

  const getStatusBadgeClass = (status: string) => {
    switch(status) {
      case 'PLANNED': return 'bg-blue-100 text-blue-800'
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800'
      case 'COMPLETED': return 'bg-green-100 text-green-800'
      default: return 'bg-red-100 text-red-800'
    }
  }

  const getStatusName = (status: string) => {
    switch(status) {
      case 'PLANNED': return 'Planifiée'
      case 'IN_PROGRESS': return 'En cours'
      case 'COMPLETED': return 'Terminée'
      case 'CANCELLED': return 'Annulée'
      default: return status
    }
  }

  return (
    <LaravelPageShell>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex gap-2 justify-end mb-6">
          <Link
            to={`${base}/campaigns${campaign.projectId ? `?projectId=${campaign.projectId}` : ''}`}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
          >
            <i className="fas fa-arrow-left mr-2" /> Retour à la liste
          </Link>
        </div>

        {/* En-tête de la campagne */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <h1 className="text-3xl font-bold text-gray-900 m-0">{campaign.name}</h1>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusBadgeClass(campaignStatus)}`}>
                  {getStatusName(campaignStatus)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-project-diagram text-gray-400" />
                  <span><strong>Projet :</strong> {project?.name || `#${campaign.projectId}`}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fas fa-user text-gray-400" />
                  <span><strong>Créé par :</strong> {creator?.name || 'N/A'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fas fa-calendar text-gray-400" />
                  <span><strong>Créé le :</strong> {formatDate(campaign.createdAt)}</span>
                </div>
                {campaign.startDate && (
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-play text-gray-400" />
                    <span><strong>Date début :</strong> {formatDate(campaign.startDate)}</span>
                  </div>
                )}
                {campaign.endDate && (
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-stop text-gray-400" />
                    <span><strong>Date fin :</strong> {formatDate(campaign.endDate)}</span>
                  </div>
                )}
                {duration !== null && (
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-clock text-gray-400" />
                    <span><strong>Durée :</strong> {duration} jours</span>
                  </div>
                )}
              </div>

              {campaign.description && (
                <div className="mt-4">
                  <p className="text-gray-700 m-0">{campaign.description}</p>
                </div>
              )}
            </div>

            {/* Actions */}
            {canManageCampaigns && (
              <div className="flex flex-wrap gap-2">
                {canStart && (
                  <button
                    onClick={() => action(() => campaignsApi.start(campaign.id), 'Campagne démarrée')}
                    className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors border-0 cursor-pointer flex items-center"
                  >
                    <i className="fas fa-play mr-2" />Démarrer
                  </button>
                )}

                {canComplete && (
                  <button
                    onClick={() => action(() => campaignsApi.complete(campaign.id), 'Campagne clôturée')}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors border-0 cursor-pointer flex items-center"
                  >
                    <i className="fas fa-check mr-2" />Clôturer
                  </button>
                )}

                {canEdit && (
                  <Link
                    to={`${base}/campaigns/${campaign.id}/edit`}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors no-underline flex items-center"
                  >
                    <i className="fas fa-edit mr-2" />Modifier
                  </Link>
                )}

                <button
                  onClick={() => downloadCampaignReport(campaign.id, 'pdf')}
                  className="bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center text-sm border-0 cursor-pointer"
                >
                  <i className="fas fa-file-pdf mr-2" />Exporter PDF
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Statistiques globales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                <i className="fas fa-tasks text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 m-0">Total cas de test</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{testCases.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
                <i className="fas fa-check-circle text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 m-0">Taux de réussite</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{rate}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-yellow-100 text-yellow-600 flex items-center justify-center">
                <i className="fas fa-percentage text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 m-0">Taux d'achèvement</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{completionRate}%</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-3 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                <i className="fas fa-bug text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600 m-0">Bugs signalés</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{bugs.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Graphiques de progression */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 m-0">Répartition des résultats</h3>
            <div className="flex justify-center h-[300px]">
              <ExecutionStatusDoughnut counts={{ passed, failed, blocked, skipped, not_executed: notExecuted }} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 m-0">Progression dans le temps</h3>
            <div className="flex justify-center h-[300px]">
              <CampaignProgressLineChart executions={executions} />
            </div>
          </div>
        </div>

        {/* Onglets de détails */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="border-b border-gray-200 overflow-x-auto">
            <nav className="flex space-x-8 px-6 min-w-max">
              <button
                onClick={() => setTab('scenarios')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap bg-transparent cursor-pointer ${tab === 'scenarios' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <i className="fas fa-list-alt mr-2" />Scénarios ({scenarioStats.length})
              </button>

              {canManageCampaigns && (
                <button
                  onClick={() => setTab('testers')}
                  className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap bg-transparent cursor-pointer ${tab === 'testers' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                >
                  <i className="fas fa-users mr-2" />Testeurs ({testerStats.length})
                </button>
              )}

              <button
                onClick={() => setTab('executions')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap bg-transparent cursor-pointer ${tab === 'executions' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <i className="fas fa-play-circle mr-2" />Exécutions ({executions.length})
              </button>

              <button
                onClick={() => setTab('bugs')}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap bg-transparent cursor-pointer ${tab === 'bugs' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
              >
                <i className="fas fa-bug mr-2" />Bugs ({bugs.length})
              </button>
            </nav>
          </div>

          <div className="p-6">
            {/* Onglet Scénarios */}
            {tab === 'scenarios' && (
              <div className="space-y-4 transition-opacity duration-300">
                {scenarioStats.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">Aucun scénario trouvé.</div>
                ) : scenarioStats.map((stat) => (
                  <div key={stat.scenario.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-3 gap-2">
                      <div>
                        <h4 className="font-semibold text-gray-900 m-0">{stat.scenario.title}</h4>
                        <p className="text-sm text-gray-600 m-0 mt-1">{stat.scenario.description || 'Aucune description'}</p>
                      </div>
                      <div className="sm:text-right">
                        <div className="text-sm text-gray-600">{stat.executed}/{stat.total} exécutés</div>
                        <div className="text-xs text-gray-500">
                          {stat.total > 0 ? Math.round((stat.executed / stat.total) * 100) : 0}% complété
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center text-sm">
                      <div className="bg-green-50 rounded p-2 border border-green-100">
                        <div className="font-semibold text-green-600">{stat.passed}</div>
                        <div className="text-green-600">Réussis</div>
                      </div>
                      <div className="bg-red-50 rounded p-2 border border-red-100">
                        <div className="font-semibold text-red-600">{stat.failed}</div>
                        <div className="text-red-600">Échoués</div>
                      </div>
                      <div className="bg-orange-50 rounded p-2 border border-orange-100">
                        <div className="font-semibold text-orange-600">{stat.blocked}</div>
                        <div className="text-orange-600">Bloqués</div>
                      </div>
                      <div className="bg-gray-50 rounded p-2 border border-gray-200">
                        <div className="font-semibold text-gray-600">{stat.skipped}</div>
                        <div className="text-gray-600">Ignorés</div>
                      </div>
                      <div className="bg-blue-50 rounded p-2 border border-blue-100 sm:col-span-1 col-span-2">
                        <div className="font-semibold text-blue-600">{stat.notExecuted}</div>
                        <div className="text-blue-600">Non exécutés</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Onglet Testeurs */}
            {tab === 'testers' && canManageCampaigns && (
              <div className="transition-opacity duration-300">
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 m-0">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Testeur</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total exécuté</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Réussis</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Échoués</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Bloqués</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ignorés</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {testerStats.length === 0 ? (
                        <tr><td colSpan={6} className="px-6 py-4 text-center text-gray-500">Aucun testeur.</td></tr>
                      ) : testerStats.map((stat, idx) => (
                        <tr key={stat.tester.id || idx}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center shrink-0">
                                <i className="fas fa-user text-gray-600 text-sm" />
                              </div>
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">{stat.tester.name}</div>
                                <div className="text-xs text-gray-500">{stat.tester.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{stat.total_executed}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">{stat.passed}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-red-600">{stat.failed}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-orange-600">{stat.blocked}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-600">{stat.skipped}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Onglet Exécutions */}
            {tab === 'executions' && (
              <div className="transition-opacity duration-300">
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="min-w-full divide-y divide-gray-200 m-0">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cas de test</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scénario</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exécuté par</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date d'exécution</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {executions.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-4 text-center text-gray-500">Aucune exécution.</td></tr>
                      ) : executions.slice(0, 50).map((ex) => {
                        const tc = testCases.find(t => t.id === ex.testCaseId)
                        const sc = scenarios.find(s => s.id === tc?.testScenarioId)
                        const exUser = allUsers.find(u => u.id === (ex.executedBy || ex.testerId))
                        
                        let badgeClass = 'bg-gray-100 text-gray-800'
                        const status = normalizeExecutionStatus(ex.status)
                        if (status === 'PASSED') badgeClass = 'bg-green-100 text-green-800'
                        else if (status === 'FAILED') badgeClass = 'bg-red-100 text-red-800'
                        else if (status === 'BLOCKED') badgeClass = 'bg-orange-100 text-orange-800'

                        let statusName = status
                        if (status === 'PASSED') statusName = 'Passed'
                        else if (status === 'FAILED') statusName = 'Failed'
                        else if (status === 'BLOCKED') statusName = 'Blocked'
                        else if (status === 'SKIPPED') statusName = 'Skipped'

                        return (
                          <tr key={ex.id}>
                            <td className="px-6 py-4 text-sm text-gray-900">{tc?.title || `#${ex.testCaseId}`}</td>
                            <td className="px-6 py-4 text-sm text-gray-600">{sc?.title || '--'}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${badgeClass}`}>
                                {statusName}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-600">{exUser?.name || '--'}</td>
                            <td className="px-6 py-4 text-sm text-gray-500">{formatDate(ex.executedAt || ex.executionDate)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  {executions.length > 50 && (
                    <div className="px-6 py-3 bg-gray-50 text-sm text-gray-500 border-t border-gray-200">
                      Affichage des 50 dernières exécutions sur {executions.length} au total.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Onglet Bugs */}
            {tab === 'bugs' && (
              <div className="transition-opacity duration-300">
                {bugs.length > 0 ? (
                  <div className="space-y-4">
                    {bugs.map((bug) => {
                      const reporter = allUsers.find(u => u.id === bug.reportedBy)
                      const sc = scenarios.find(s => testCases.find(t => t.id === bug.testCaseId)?.testScenarioId === s.id)
                      
                      let sevClass = 'bg-gray-100 text-gray-800'
                      if (bug.severity === 'CRITICAL') sevClass = 'bg-red-100 text-red-800'
                      else if (bug.severity === 'HIGH') sevClass = 'bg-orange-100 text-orange-800'
                      else if (bug.severity === 'MEDIUM') sevClass = 'bg-yellow-100 text-yellow-800'

                      let statClass = 'bg-gray-100 text-gray-800'
                      if (bug.status === 'OPEN') statClass = 'bg-red-100 text-red-800'
                      else if (bug.status === 'RESOLVED' || bug.status === 'CLOSED') statClass = 'bg-green-100 text-green-800'

                      return (
                        <div key={bug.id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 m-0">{bug.title}</h4>
                              {bug.description && <p className="text-sm text-gray-600 mt-1 m-0">{bug.description}</p>}
                              <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-gray-500">
                                <span className="flex items-center"><i className="fas fa-user mr-1" />{reporter?.name || '--'}</span>
                                <span className="flex items-center"><i className="fas fa-calendar mr-1" />{formatDate(bug.createdAt)}</span>
                                {sc && <span className="flex items-center"><i className="fas fa-list-alt mr-1" />{sc.title}</span>}
                              </div>
                            </div>
                            <div className="flex sm:flex-col space-x-2 sm:space-x-0 sm:space-y-2 shrink-0">
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full text-center ${sevClass}`}>
                                {bug.severity}
                              </span>
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full text-center ${statClass}`}>
                                {bug.status}
                              </span>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <i className="fas fa-bug text-4xl text-gray-300 mb-4 block" />
                    <p className="text-gray-500 m-0">Aucun bug signalé pour cette campagne</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
