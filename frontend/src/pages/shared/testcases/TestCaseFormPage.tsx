import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { modulesApi, scenariosApi, testCasesApi } from '../../../api/services'
import { LaravelFormCard, LaravelFormField, LaravelGradientButton, LaravelPageShell, laravelInputClass } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import type { Module, TestScenario, TestStep } from '../../../types/models'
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
  const [scenarioTitle, setScenarioTitle] = useState('')
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [modules, setModules] = useState<Module[]>([])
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
    if (!scenarioId) {
      scenariosApi.list().then(setScenarios).catch(() => setScenarios([]))
    }
  }, [scenarioId])

  useEffect(() => {
    const sid = scenarioId ? Number(scenarioId) : form.testScenarioId
    if (!sid) {
      setScenarioTitle('')
      setModules([])
      return
    }
    scenariosApi.get(sid).then((s) => {
      setScenarioTitle(s.title)
      return modulesApi.byProject(s.projectId).then(setModules)
    })
  }, [scenarioId, form.testScenarioId])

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
        return scenariosApi.get(tc.testScenarioId)
      })
      .then((s) => setScenarioTitle(s.title))
      .finally(() => setLoading(false))
  }, [id])

  function addStep() {
    setForm((f) => ({
      ...f,
      steps: [...f.steps, { stepNumber: f.steps.length + 1, action: '', expectedResult: '' }],
    }))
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
      if (scenarioId || searchParams.get('scenarioId')) {
        navigate(`${base}/scenarios/${form.testScenarioId}`)
      } else if (isEdit) {
        navigate(`${base}/test-cases/${id}`)
      } else {
        navigate(`${base}/test-cases`)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner />

  return (
    <LaravelPageShell>
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-2">
            <i className="fas fa-clipboard-check mr-2 text-blue-800" />
            {isEdit ? 'Modifier le cas de test' : 'Nouveau cas de test'}
          </h1>
          {scenarioTitle && (
            <p className="text-gray-600">
              Scénario : <span className="font-medium">{scenarioTitle}</span>
            </p>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="max-w-3xl">
        <LaravelFormCard title={isEdit ? 'Cas de test' : 'Nouveau cas de test'} icon="fa-clipboard-check">
        {!scenarioId && !isEdit && (
          <LaravelFormField label="Scénario" required>
            <select
              className={laravelInputClass}
              value={form.testScenarioId || ''}
              onChange={(e) => setForm({ ...form, testScenarioId: Number(e.target.value), moduleId: undefined })}
              required
            >
              <option value="">Choisir un scénario</option>
              {scenarios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </LaravelFormField>
        )}
        {modules.length > 0 && (
          <LaravelFormField label="Module">
            <select
              className={laravelInputClass}
              value={form.moduleId ?? ''}
              onChange={(e) =>
                setForm({ ...form, moduleId: e.target.value ? Number(e.target.value) : undefined })
              }
            >
              <option value="">— Aucun —</option>
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </LaravelFormField>
        )}
        <LaravelFormField label="Titre" required>
          <input className={laravelInputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </LaravelFormField>
        <LaravelFormField label="Description">
          <textarea className={laravelInputClass} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </LaravelFormField>
        <LaravelFormField label="Préconditions">
          <textarea className={laravelInputClass} rows={2} value={form.preconditions} onChange={(e) => setForm({ ...form, preconditions: e.target.value })} />
        </LaravelFormField>
        <LaravelFormField label="Résultat attendu" required>
          <textarea className={laravelInputClass} rows={2} value={form.expectedResult} onChange={(e) => setForm({ ...form, expectedResult: e.target.value })} required />
        </LaravelFormField>

        <div>
          <div className="flex justify-between items-center mb-2">
            <h3 className="font-semibold text-gray-900">Étapes de test</h3>
            <button type="button" className="text-sm text-blue-700 border-0 bg-transparent cursor-pointer" onClick={addStep}>
              + Ajouter une étape
            </button>
          </div>
          {form.steps.map((step, idx) => (
            <div key={idx} className="border border-gray-200 rounded-lg p-3 mb-2">
              <span className="text-xs font-bold text-gray-500">Étape {step.stepNumber}</span>
              <input
                className={laravelInputClass + ' mt-1'}
                placeholder="Action"
                value={step.action}
                onChange={(e) => {
                  const steps = [...form.steps]
                  steps[idx] = { ...step, action: e.target.value }
                  setForm({ ...form, steps })
                }}
              />
              <input
                className={laravelInputClass + ' mt-2'}
                placeholder="Résultat attendu"
                value={step.expectedResult || ''}
                onChange={(e) => {
                  const steps = [...form.steps]
                  steps[idx] = { ...step, expectedResult: e.target.value }
                  setForm({ ...form, steps })
                }}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-100 mt-4">
          <LaravelGradientButton type="submit" icon="fa-save">
            {isEdit ? 'Mettre à jour' : 'Créer le cas de test'}
          </LaravelGradientButton>
          <Link
            to={
              scenarioId || searchParams.get('scenarioId')
                ? `${base}/scenarios/${form.testScenarioId}`
                : isEdit
                  ? `${base}/test-cases/${id}`
                  : `${base}/test-cases`
            }
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 no-underline text-sm hover:bg-gray-50"
          >
            Annuler
          </Link>
        </div>
        </LaravelFormCard>
      </form>
    </LaravelPageShell>
  )
}
