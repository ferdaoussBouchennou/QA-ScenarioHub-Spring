import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { scenariosApi, testCasesApi } from '../../../api/services'
import { LaravelPageShell, laravelInputClass } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import type { TestScenario, TestStep } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function TestCaseFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const scenarioId = searchParams.get('scenarioId')
  const isEdit = Boolean(id)
  const base = useBasePath()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(isEdit)
  const [error, setError] = useState('')
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [form, setForm] = useState({
    title: '',
    description: '',
    preconditions: '',
    expectedResult: '',
    testScenarioId: scenarioId ? Number(scenarioId) : 0,
    moduleId: undefined as number | undefined,
    steps: [{ stepNumber: 1, action: '', expectedResult: '' }] as TestStep[],
  })

  useEffect(() => {
    scenariosApi.list().then(setScenarios).catch(() => setScenarios([]))
  }, [])

  useEffect(() => {
    if (!id) return
    testCasesApi
      .get(Number(id))
      .then((tc) => {
        setForm({
          title: tc.title,
          description: tc.description || '',
          preconditions: tc.preconditions || '',
          expectedResult: tc.expectedResult || '',
          testScenarioId: tc.testScenarioId,
          moduleId: tc.moduleId,
          steps: tc.steps?.length
            ? tc.steps
            : [{ stepNumber: 1, action: '', expectedResult: '' }],
        })
      })
      .finally(() => setLoading(false))
  }, [id])

  function addStep() {
    setForm((f) => ({
      ...f,
      steps: [...f.steps, { stepNumber: f.steps.length + 1, action: '', expectedResult: '' }],
    }))
  }

  function removeStep(idx: number) {
    const newSteps = form.steps.filter((_, i) => i !== idx)
    setForm({ ...form, steps: newSteps })
  }

  function updateStep(idx: number, field: 'action' | 'expectedResult', value: string) {
    const steps = [...form.steps]
    steps[idx] = { ...steps[idx], [field]: value }
    setForm({ ...form, steps })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const body = {
        title: form.title,
        description: form.description,
        preconditions: form.preconditions,
        expectedResult: form.expectedResult,
        testScenarioId: form.testScenarioId,
        moduleId: form.moduleId || undefined,
        steps: form.steps.filter((s) => s.action.trim()),
      }
      if (isEdit) await testCasesApi.update(Number(id), body)
      else await testCasesApi.create(body)
      navigate(`${base}/scenarios/${form.testScenarioId}`)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <LaravelPageShell><div className="p-12 text-center"><LoadingSpinner /></div></LaravelPageShell>

  return (
    <LaravelPageShell>
      <div className="min-h-screen bg-gray-50 p-2">
        <div className="max-w-7xl mx-auto py-0">
          <div className="flex flex-col sm:flex-row justify-between items-start mb-5 gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center">
                <i className={`fas ${isEdit ? 'fa-edit' : 'fa-plus-circle'} mr-3 text-blue-800`}></i>
                {isEdit ? 'Modifier le cas de test' : 'Créer un nouveau cas de test'}
              </h1>
            </div>
            <Link
              to={`${base}/scenarios${scenarioId ? `/${scenarioId}` : ''}`}
              className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
            >
              <i className="fas fa-arrow-left mr-2"></i>
              Retour à la liste
            </Link>
          </div>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg">
              <div className="flex items-center mb-2">
                <i className="fas fa-exclamation-triangle text-red-500 mr-2"></i>
                <strong className="text-red-800">Erreurs de validation</strong>
              </div>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6">
              <form method="POST" onSubmit={handleSubmit} id="testCaseForm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre du cas de test <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className={laravelInputClass}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      required
                      placeholder="Ex: Connexion avec identifiants valides"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Scénario <span className="text-red-500">*</span>
                    </label>
                    <select
                      className={laravelInputClass}
                      value={form.testScenarioId || ''}
                      onChange={(e) => setForm({ ...form, testScenarioId: Number(e.target.value), moduleId: undefined })}
                      required
                    >
                      <option value="">Sélectionnez un scénario</option>
                      {scenarios.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title} ({s.projectName})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    className={laravelInputClass}
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Description détaillée du cas de test..."
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Préconditions <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className={laravelInputClass}
                    rows={3}
                    value={form.preconditions}
                    onChange={(e) => setForm({ ...form, preconditions: e.target.value })}
                    required
                    placeholder="Conditions qui doivent être remplies avant l'exécution du test..."
                  />
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Résultat attendu <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className={laravelInputClass}
                    rows={3}
                    value={form.expectedResult}
                    onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
                    required
                    placeholder="Décrivez le résultat attendu de ce cas de test..."
                  />
                </div>

                <div className="mb-8">
                  <div className="flex justify-between items-center mb-4">
                    <label className="block text-sm font-medium text-gray-700">
                      Étapes de test
                    </label>
                    <button
                      type="button"
                      id="addStepBtn"
                      onClick={addStep}
                      className="inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <i className="fas fa-plus mr-1"></i> Ajouter une étape
                    </button>
                  </div>

                  <div id="stepsContainer" className="space-y-4">
                    {form.steps.map((step, idx) => (
                      <div key={idx} className="step-item border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h6 className="text-sm font-medium text-gray-700 flex items-center">
                            <i className="fas fa-list-ol mr-2 text-blue-500"></i>Étape {idx + 1}
                          </h6>
                          <button
                            type="button"
                            className="remove-step inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                            onClick={() => removeStep(idx)}
                          >
                            <i className="fas fa-trash mr-1"></i> Supprimer
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              Action <span className="text-red-500">*</span>
                            </label>
                            <textarea
                              className={laravelInputClass}
                              rows={2}
                              placeholder="Décrivez l'action à effectuer..."
                              required
                              value={step.action}
                              onChange={(e) => updateStep(idx, 'action', e.target.value)}
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              Résultat attendu <span className="text-red-500">*</span>
                            </label>
                            <textarea
                              className={laravelInputClass}
                              rows={2}
                              placeholder="Résultat attendu pour cette étape..."
                              required
                              value={step.expectedResult}
                              onChange={(e) => updateStep(idx, 'expectedResult', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="text-center py-4" id="noStepsMessage" style={{ display: 'none' }}>
                    <p className="text-sm text-gray-500">
                      <i className="fas fa-info-circle mr-2"></i>
                      Aucune étape définie. Cliquez sur "Ajouter une étape" pour commencer.
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                  <Link
                    to={`${base}/scenarios${scenarioId ? `/${scenarioId}` : ''}`}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 no-underline"
                  >
                    <i className="fas fa-times mr-2"></i>Annuler
                  </Link>
                  <button
                    type="submit"
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <i className="fas fa-save mr-2"></i>
                    {isEdit ? 'Enregistrer les modifications' : 'Créer le cas de test'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
