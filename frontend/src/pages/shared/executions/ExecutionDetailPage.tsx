import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  adminApi,
  bugsApi,
  campaignsApi,
  executionsApi,
  projectsApi,
  scenariosApi,
  testCasesApi,
} from '../../../api/services'
import { ExecutionStatusBadge } from '../../../components/laravel/ExecutionStatusBadge'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import { useFlash } from '../../../context/FlashContext'
import { usePermissions } from '../../../hooks/usePermissions'
import type {
  Bug,
  BugPriority,
  BugSeverity,
  TestCampaign,
  TestCase,
  TestExecution,
  TestScenario,
  User,
} from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'
import { normalizeExecutionStatus } from '../../../utils/status'

function statusHeaderIcon(status: string) {
  const s = normalizeExecutionStatus(status)
  switch (s) {
    case 'PASSED':
      return { icon: 'fa-check-circle', color: 'text-green-400' }
    case 'FAILED':
      return { icon: 'fa-times-circle', color: 'text-red-400' }
    case 'BLOCKED':
      return { icon: 'fa-ban', color: 'text-yellow-400' }
    case 'SKIPPED':
      return { icon: 'fa-forward', color: 'text-blue-400' }
    default:
      return { icon: 'fa-play-circle', color: 'text-white' }
  }
}

function formatDuration(seconds?: number) {
  if (!seconds) return null
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s > 0 ? `${m}m ${s}s` : `${m}m`
}

export function ExecutionDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { flash } = useFlash()
  const { isAdmin, isManager } = usePermissions()
  const canManage = isAdmin || isManager

  const [execution, setExecution] = useState<TestExecution | null>(null)
  const [testCase, setTestCase] = useState<TestCase | null>(null)
  const [scenario, setScenario] = useState<TestScenario | null>(null)
  const [projectName, setProjectName] = useState('')
  const [campaign, setCampaign] = useState<TestCampaign | null>(null)
  const [executor, setExecutor] = useState<User | null>(null)
  const [bugs, setBugs] = useState<Bug[]>([])
  const [loading, setLoading] = useState(true)
  const [showBug, setShowBug] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [bugForm, setBugForm] = useState({
    title: '',
    description: '',
    severity: 'MEDIUM' as BugSeverity,
    priority: 'MEDIUM' as BugPriority,
    stepsToReproduce: '',
    expectedBehavior: '',
    actualBehavior: '',
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function load() {
      const ex = await executionsApi.get(Number(id))
      setExecution(ex)
      const [tc, users, bugList] = await Promise.all([
        testCasesApi.get(ex.testCaseId).catch(() => null),
        canManage ? adminApi.users.list().catch(() => [] as User[]) : Promise.resolve([] as User[]),
        bugsApi.list().catch(() => [] as Bug[]),
      ])
      setTestCase(tc)
      setBugs(bugList.filter((b) => b.testExecutionId === ex.id))
      const execId = ex.executedBy || ex.testerId
      if (execId) setExecutor(users.find((u) => u.id === execId) || null)

      if (tc) {
        const sc = await scenariosApi.get(tc.testScenarioId).catch(() => null)
        setScenario(sc)
        if (sc) {
          const p = await projectsApi.get(sc.projectId).catch(() => null)
          setProjectName(p?.name || '')
        }
      }
      if (ex.campaignId) {
        campaignsApi.get(ex.campaignId).then(setCampaign).catch(() => setCampaign(null))
      }
    }
    load().finally(() => setLoading(false))
  }, [id, canManage])

  const stepStats = useMemo(() => {
    const steps = execution?.stepExecutions || []
    const passed = steps.filter((s) => normalizeExecutionStatus(s.status) === 'PASSED').length
    const failed = steps.filter((s) => normalizeExecutionStatus(s.status) === 'FAILED').length
    const blocked = steps.filter((s) => normalizeExecutionStatus(s.status) === 'BLOCKED').length
    const skipped = steps.filter((s) => normalizeExecutionStatus(s.status) === 'SKIPPED').length
    const total = steps.length
    const successRate = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0
    return { passed, failed, blocked, skipped, total, successRate }
  }, [execution])

  async function reportBug(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await bugsApi.create({
        ...bugForm,
        testExecutionId: Number(id),
        testCaseId: execution?.testCaseId,
        campaignId: execution?.campaignId,
      })
      flash('success', 'Bug signalé avec succès')
      setShowBug(false)
      setBugForm({
        title: '',
        description: '',
        severity: 'MEDIUM',
        priority: 'MEDIUM',
        stepsToReproduce: '',
        expectedBehavior: '',
        actualBehavior: '',
      })
      const bugList = await bugsApi.list().catch(() => [] as Bug[])
      setBugs(bugList.filter((b) => b.testExecutionId === Number(id)))
    } catch (err) {
      flash('error', getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    try {
      await executionsApi.remove(Number(id))
      flash('success', 'Exécution supprimée')
      navigate(`${base}/executions`)
    } catch (err) {
      flash('error', getErrorMessage(err))
    }
  }

  async function handleReExecute() {
    try {
      const created = await executionsApi.reExecute(Number(id))
      navigate(`${base}/executions/${created.id}`)
    } catch (err) {
      flash('error', getErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner />
  if (!execution) return <p>Exécution introuvable</p>

  const headerIcon = statusHeaderIcon(execution.status)
  const executedAt = execution.executedAt || execution.executionDate
  const duration = formatDuration(execution.executionTime)

  return (
    <LaravelPageShell>
      {/* Header — comme admin/executions/show.blade.php */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200 mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-800 to-indigo-800 px-6 py-6">
          <div className="flex flex-col lg:flex-row justify-between items-start gap-4">
            <div className="text-white">
              <h1 className="text-xl md:text-2xl font-bold mb-2 flex items-center m-0">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mr-3">
                  <i className={`fas ${headerIcon.icon} ${headerIcon.color}`} />
                </div>
                Détails de l'Exécution{canManage ? ' (Admin)' : ''}
              </h1>
              <p className="text-purple-100 text-sm mb-3 m-0">
                Cas de test: {testCase?.title || `#${execution.testCaseId}`}
              </p>
              <div className="flex items-center flex-wrap gap-2">
                <ExecutionStatusBadge status={execution.status} />
                <span className="bg-white/20 text-white px-3 py-1 rounded-full text-xs font-medium">
                  ID #{execution.id}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 w-full lg:w-auto">
              {executedAt && (
                <div className="bg-white/10 rounded-lg px-4 py-3 text-white border border-white/20">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center mr-2">
                      <i className="fas fa-clock" />
                    </div>
                    <div>
                      <div className="font-medium text-sm">
                        {new Date(executedAt).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                      <div className="text-purple-100 text-xs">Date d'exécution</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Link
                  to={`${base}/executions`}
                  className="bg-white/20 hover:bg-white/30 text-white font-medium px-4 py-2 rounded-lg text-sm no-underline inline-flex items-center border border-white/20"
                >
                  <i className="fas fa-arrow-left mr-2" />
                  Retour
                </Link>
                <Link
                  to={`${base}/executions/${id}/edit`}
                  className="bg-white/20 hover:bg-white/30 text-white font-medium px-4 py-2 rounded-lg text-sm no-underline inline-flex items-center border border-white/20"
                >
                  <i className="fas fa-edit mr-2" />
                  Modifier
                </Link>
                <button
                  type="button"
                  onClick={handleReExecute}
                  className="bg-green-600 hover:bg-green-700 text-white font-medium px-4 py-2 rounded-lg text-sm border-0 cursor-pointer inline-flex items-center"
                >
                  <i className="fas fa-redo mr-2" />
                  Ré-exécuter
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg text-sm border-0 cursor-pointer inline-flex items-center"
                  >
                    <i className="fas fa-trash mr-2" />
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Informations du test */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-md border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200 bg-blue-50">
            <h2 className="text-base font-bold text-gray-800 flex items-center m-0">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3">
                <i className="fas fa-list-check text-white text-sm" />
              </div>
              Informations du Test
            </h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-4 text-gray-600 text-xs">
              {projectName && (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-purple-100 rounded-md flex items-center justify-center">
                    <i className="fas fa-folder text-purple-600 text-xs" />
                  </div>
                  <span className="font-medium">{projectName}</span>
                </div>
              )}
              {scenario && (
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 bg-indigo-100 rounded-md flex items-center justify-center">
                    <i className="fas fa-bookmark text-indigo-600 text-xs" />
                  </div>
                  <span className="font-medium">{scenario.title}</span>
                </div>
              )}
            </div>

            {campaign && (
              <div className="flex items-center gap-2 text-xs">
                <div className="w-6 h-6 bg-green-100 rounded-md flex items-center justify-center">
                  <i className="fas fa-rocket text-green-600 text-xs" />
                </div>
                <span className="text-gray-700">
                  Campagne:{' '}
                  <Link to={`${base}/campaigns/${campaign.id}`} className="font-medium text-blue-700 no-underline">
                    {campaign.name}
                  </Link>
                </span>
              </div>
            )}

            {testCase?.description && (
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <h4 className="text-sm font-semibold text-gray-800 mb-2 flex items-center m-0">
                  <i className="fas fa-file-alt text-blue-600 mr-2" />
                  Description du cas de test
                </h4>
                <p className="text-gray-700 text-xs m-0">{testCase.description}</p>
              </div>
            )}

            {testCase?.preconditions && (
              <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                <h4 className="text-sm font-semibold text-gray-800 mb-2 flex items-center m-0">
                  <i className="fas fa-exclamation-triangle text-orange-600 mr-2" />
                  Préconditions
                </h4>
                <p className="text-orange-800 text-xs m-0">{testCase.preconditions}</p>
              </div>
            )}

            {testCase?.expectedResult && (
              <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                <h4 className="text-sm font-semibold text-gray-800 mb-2 flex items-center m-0">
                  <i className="fas fa-bullseye text-green-600 mr-2" />
                  Résultat attendu global
                </h4>
                <p className="text-green-800 text-xs m-0">{testCase.expectedResult}</p>
              </div>
            )}

            {execution.notes && (
              <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                <h4 className="text-sm font-semibold text-gray-800 mb-2 m-0">Notes d'exécution</h4>
                <p className="text-gray-700 text-xs whitespace-pre-wrap m-0">{execution.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar stats + détails */}
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-md border border-gray-200">
            <div className="px-4 py-3 border-b border-gray-200 bg-purple-50">
              <h3 className="text-base font-bold text-gray-800 flex items-center m-0">
                <div className="w-6 h-6 bg-purple-600 rounded-lg flex items-center justify-center mr-2">
                  <i className="fas fa-chart-pie text-white text-xs" />
                </div>
                Statistiques
              </h3>
            </div>
            <div className="p-4">
              {stepStats.total > 0 ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: 'Réussies', value: stepStats.passed, cls: 'bg-green-50 border-green-200 text-green-600' },
                      { label: 'Échouées', value: stepStats.failed, cls: 'bg-red-50 border-red-200 text-red-600' },
                      { label: 'Bloquées', value: stepStats.blocked, cls: 'bg-orange-50 border-orange-200 text-orange-600' },
                      { label: 'Ignorées', value: stepStats.skipped, cls: 'bg-gray-50 border-gray-200 text-gray-600' },
                    ].map((box) => (
                      <div key={box.label} className={`text-center p-2 rounded border ${box.cls}`}>
                        <div className="text-lg font-bold">{box.value}</div>
                        <div className="text-xs">{box.label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 bg-gray-50 rounded border">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs font-medium text-gray-700">Taux de réussite</span>
                      <span className="text-sm font-bold text-purple-600">{stepStats.successRate}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full transition-all"
                        style={{ width: `${stepStats.successRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-gray-500 text-xs">
                  <i className="fas fa-info-circle mb-2 block" />
                  Aucune étape détaillée
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border border-gray-200">
            <div className="px-4 py-3 border-b border-gray-200 bg-indigo-50">
              <h3 className="text-base font-bold text-gray-800 flex items-center m-0">
                <div className="w-6 h-6 bg-indigo-600 rounded-lg flex items-center justify-center mr-2">
                  <i className="fas fa-info-circle text-white text-xs" />
                </div>
                Détails
              </h3>
            </div>
            <div className="p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                <span className="font-medium text-gray-700">Exécuteur</span>
                <span className="text-gray-900">{executor?.name || `#${execution.executedBy}`}</span>
              </div>
              {duration && (
                <div className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                  <span className="font-medium text-gray-700">Temps total</span>
                  <span className="text-gray-900">{duration}</span>
                </div>
              )}
              {execution.environmentInfo && (
                <div className="p-2 bg-gray-50 rounded text-xs">
                  <span className="font-medium text-gray-700 block mb-1">Environnement</span>
                  <pre className="text-gray-600 whitespace-pre-wrap m-0 font-sans">{execution.environmentInfo}</pre>
                </div>
              )}
              {bugs.length > 0 && (
                <div className="p-2 bg-red-50 border border-red-200 rounded text-xs">
                  <span className="font-medium text-red-700 block mb-1">Bugs signalés</span>
                  <span className="font-bold text-red-800">{bugs.length} bug(s)</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBug(!showBug)}
            className={`w-full px-4 py-2 rounded-lg text-sm font-medium border-0 cursor-pointer ${
              showBug ? 'bg-red-700 text-white' : 'bg-red-50 text-red-700 hover:bg-red-100'
            }`}
          >
            <i className="fas fa-bug mr-2" />
            {showBug ? 'Annuler' : 'Signaler un bug'}
          </button>
        </div>
      </div>

      {/* Étapes exécutées */}
      {execution.stepExecutions && execution.stepExecutions.length > 0 && (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
          <div className="px-4 py-3 border-b border-gray-200">
            <h3 className="text-base font-bold text-gray-800 m-0 flex items-center">
              <i className="fas fa-shoe-prints text-indigo-600 mr-2" />
              Étapes exécutées ({execution.stepExecutions.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-100">
            {execution.stepExecutions.map((s, i) => (
              <div key={i} className="px-4 py-3 flex items-start gap-3">
                <span className="text-gray-400 text-xs font-bold w-6 shrink-0 mt-1">#{s.stepNumber}</span>
                <div className="flex-1 min-w-0">
                  <ExecutionStatusBadge status={s.status} />
                  {s.actualResult && <p className="text-gray-600 mt-2 mb-0 text-xs">{s.actualResult}</p>}
                  {s.notes && <p className="text-gray-500 mt-1 mb-0 text-xs italic">{s.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bug form */}
      {showBug && (
        <div className="bg-white rounded-lg shadow-md border border-red-200 mb-6 overflow-hidden">
          <div className="bg-gradient-to-r from-red-700 to-orange-700 px-4 py-3">
            <h2 className="text-base font-bold text-white m-0">
              <i className="fas fa-bug mr-2" />
              Signaler un bug
            </h2>
          </div>
          <form onSubmit={reportBug} className="p-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Titre du bug *</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                value={bugForm.title}
                onChange={(e) => setBugForm({ ...bugForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                rows={3}
                value={bugForm.description}
                onChange={(e) => setBugForm({ ...bugForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Sévérité</label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  value={bugForm.severity}
                  onChange={(e) => setBugForm({ ...bugForm, severity: e.target.value as BugSeverity })}
                >
                  <option value="LOW">Faible</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="CRITICAL">Critique</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Priorité</label>
                <select
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  value={bugForm.priority}
                  onChange={(e) => setBugForm({ ...bugForm, priority: e.target.value as BugPriority })}
                >
                  <option value="LOW">Basse</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm border-0 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Enregistrement…' : 'Créer le bug'}
              </button>
              <button
                type="button"
                onClick={() => setShowBug(false)}
                className="px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg text-sm cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 z-50 flex items-center justify-center" onClick={() => setDeleteOpen(false)}>
          <div className="relative mx-auto p-5 border w-96 shadow-lg rounded-lg bg-white" onClick={(e) => e.stopPropagation()}>
            <h5 className="text-base font-semibold text-red-600 m-0 mb-4">Confirmer la suppression</h5>
            <p className="text-sm text-gray-700">
              Supprimer l'exécution du cas <strong>{testCase?.title || `#${execution.testCaseId}`}</strong> ?
            </p>
            <div className="flex justify-end gap-3 mt-4">
              <button type="button" className="px-4 py-2 bg-gray-300 rounded-lg text-sm border-0 cursor-pointer" onClick={() => setDeleteOpen(false)}>
                Annuler
              </button>
              <button type="button" className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm border-0 cursor-pointer" onClick={handleDelete}>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </LaravelPageShell>
  )
}
