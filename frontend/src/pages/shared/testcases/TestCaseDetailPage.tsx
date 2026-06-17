import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { executionsApi, scenariosApi, testCasesApi } from '../../../api/services'
import { useFlash } from '../../../context/FlashContext'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { TestCase, TestExecution } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function TestCaseDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects } = usePermissions()
  const { flash } = useFlash()
  const [testCase, setTestCase] = useState<TestCase | null>(null)
  const [scenarioTitle, setScenarioTitle] = useState('')
  const [executions, setExecutions] = useState<TestExecution[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      testCasesApi.get(Number(id)),
      executionsApi.byTestCase(Number(id)).catch(() => [])
    ])
      .then(([tc, execs]) => {
        setTestCase(tc)
        setExecutions(execs as TestExecution[])
        return scenariosApi.get(tc.testScenarioId)
      })
      .then((s) => setScenarioTitle(s.title))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  async function handleDelete() {
    if (!confirm('Supprimer ce cas de test ?')) return
    try {
      const scenarioId = testCase?.testScenarioId
      await testCasesApi.remove(Number(id))
      navigate(`${base}/scenarios/${scenarioId}`)
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  if (loading) return <LoadingSpinner />
  if (!testCase) return <p>Cas de test introuvable</p>

  return (
    <LaravelPageShell>
      {/* Header */}
      <div className="bg-white rounded-xl shadow-lg border border-indigo-200 mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-800 to-indigo-800 px-6 py-8 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-900 bg-opacity-50 text-blue-100 text-xs font-bold px-2.5 py-1 rounded-md border border-blue-700">
                TC-{testCase.id}
              </span>
              <h1 className="text-3xl font-bold m-0">{testCase.title}</h1>
            </div>
            <p className="text-blue-100 text-sm m-0 flex items-center">
              <i className="fas fa-folder-open mr-2 opacity-75" />
              Scénario :{' '}
              <Link to={`${base}/scenarios/${testCase.testScenarioId}`} className="text-white hover:text-blue-200 underline ml-1 font-medium">
                {scenarioTitle}
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={`${base}/executions/create?testCaseId=${id}`}
              className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-sm font-medium transition-colors shadow-sm flex items-center no-underline"
            >
              <i className="fas fa-play mr-2" /> Exécuter
            </Link>
            {canManageProjects && (
              <>
                <Link
                  to={`${base}/test-cases/${id}/edit?scenarioId=${testCase.testScenarioId}`}
                  className="px-5 py-2.5 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-lg text-sm font-medium transition-colors backdrop-blur-sm border border-white border-opacity-20 flex items-center no-underline"
                >
                  <i className="fas fa-edit mr-2" /> Modifier
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('Dupliquer ce cas de test ?')) return
                    try {
                      const copy = await testCasesApi.duplicate(Number(id))
                      flash('success', 'Cas de test dupliqué avec succès')
                      navigate(`${base}/test-cases/${copy.id}`)
                    } catch(e) {
                      alert(getErrorMessage(e))
                    }
                  }}
                  className="px-5 py-2.5 bg-white bg-opacity-20 hover:bg-opacity-30 text-white rounded-lg text-sm font-medium transition-colors backdrop-blur-sm border border-white border-opacity-20 flex items-center border-0 cursor-pointer"
                >
                  <i className="fas fa-copy mr-2" /> Dupliquer
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Colonne Principale */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800 m-0 flex items-center">
                <i className="fas fa-align-left text-blue-600 mr-2" /> Description et Préconditions
              </h3>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Description</h4>
                <div className="bg-gray-50 rounded-lg p-4 text-gray-700 text-sm whitespace-pre-wrap border border-gray-100">
                  {testCase.description || <span className="text-gray-400 italic">Aucune description fournie</span>}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Préconditions</h4>
                <div className="bg-amber-50 rounded-lg p-4 text-amber-900 text-sm whitespace-pre-wrap border border-amber-100">
                  {testCase.preconditions ? (
                    <div className="flex items-start">
                      <i className="fas fa-exclamation-triangle text-amber-500 mt-0.5 mr-3" />
                      <div>{testCase.preconditions}</div>
                    </div>
                  ) : (
                    <span className="text-amber-600 italic">Aucune précondition</span>
                  )}
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Résultat attendu</h4>
                <div className="bg-emerald-50 rounded-lg p-4 text-emerald-900 text-sm whitespace-pre-wrap border border-emerald-100 font-medium">
                  <div className="flex items-start">
                    <i className="fas fa-check-circle text-emerald-500 mt-0.5 mr-3" />
                    <div>{testCase.expectedResult}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-800 m-0 flex items-center">
                <i className="fas fa-list-ol mr-2 text-indigo-600" />
                Étapes d'exécution ({testCase.steps?.length ?? 0})
              </h3>
              {canManageProjects && (
                <Link
                  to={`${base}/test-cases/${id}/steps`}
                  className="px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-sm font-medium transition-colors no-underline flex items-center"
                >
                  <i className="fas fa-tasks mr-2" /> Gérer les étapes
                </Link>
              )}
            </div>
            {!testCase.steps?.length ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-shoe-prints text-gray-400 text-2xl" />
                </div>
                <p className="text-gray-500 text-sm font-medium mb-4">Aucune étape définie pour ce cas de test.</p>
                {canManageProjects && (
                  <Link
                    to={`${base}/test-cases/${id}/steps`}
                    className="inline-flex px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium transition-colors no-underline"
                  >
                    Ajouter des étapes
                  </Link>
                )}
              </div>
            ) : (
              <div className="p-0">
                {testCase.steps.map((step, index) => (
                  <div key={step.stepNumber} className={`flex group ${index !== testCase.steps!.length - 1 ? 'border-b border-gray-100' : ''}`}>
                    <div className="w-16 flex-shrink-0 flex flex-col items-center py-4 bg-gray-50 border-r border-gray-100">
                      <span className="w-8 h-8 rounded-full bg-white border-2 border-indigo-200 text-indigo-700 flex items-center justify-center text-sm font-bold shadow-sm">
                        {step.stepNumber}
                      </span>
                    </div>
                    <div className="flex-1 py-4 px-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white hover:bg-gray-50 transition-colors">
                      <div>
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">Action</span>
                        <p className="text-sm text-gray-800 m-0 font-medium">{step.action}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">Résultat attendu</span>
                        {step.expectedResult ? (
                          <p className="text-sm text-emerald-700 m-0 flex items-start">
                            <i className="fas fa-check mt-1 mr-2 text-emerald-500 text-xs" />
                            {step.expectedResult}
                          </p>
                        ) : (
                          <span className="text-sm text-gray-400 italic">Non spécifié</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Colonne Latérale */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h3 className="font-semibold text-gray-800 m-0 flex items-center">
                <i className="fas fa-history text-gray-500 mr-2" /> Historique des exécutions
              </h3>
            </div>
            
            {executions.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-500">
                Ce cas de test n'a jamais été exécuté.
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-96 overflow-y-auto">
                {executions.map(exec => (
                  <Link 
                    key={exec.id} 
                    to={`${base}/executions/${exec.id}`}
                    className="block p-4 hover:bg-gray-50 transition-colors no-underline"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="scale-90 origin-left">
                        <StatusBadge status={exec.status} />
                      </div>
                      <span className="text-xs text-gray-500 font-medium">
                        {exec.executionDate ? new Date(exec.executionDate).toLocaleDateString('fr-FR') : 'Date inconnue'}
                      </span>
                    </div>
                    {exec.campaignId && (
                      <p className="text-xs text-gray-600 m-0 flex items-center">
                        <i className="fas fa-bullseye text-gray-400 mr-1.5" /> 
                        Campagne #{exec.campaignId}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                      <span className="flex items-center">
                        <i className="fas fa-user text-gray-400 mr-1" />
                        ID Testeur: {exec.testerId}
                      </span>
                      <i className="fas fa-chevron-right text-gray-300" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {canManageProjects && (
            <div className="bg-white rounded-xl shadow-sm border border-red-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-red-100 bg-red-50">
                <h3 className="font-semibold text-red-800 m-0 flex items-center">
                  <i className="fas fa-exclamation-triangle mr-2" /> Zone de danger
                </h3>
              </div>
              <div className="p-6">
                <p className="text-sm text-gray-600 mb-4">La suppression de ce cas de test supprimera également toutes ses étapes et l'historique d'exécution associé.</p>
                <button 
                  type="button" 
                  onClick={handleDelete} 
                  className="w-full px-4 py-2.5 bg-white border border-red-300 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 transition-colors cursor-pointer flex items-center justify-center"
                >
                  <i className="fas fa-trash-alt mr-2" /> Supprimer définitivement
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </LaravelPageShell>
  )
}
