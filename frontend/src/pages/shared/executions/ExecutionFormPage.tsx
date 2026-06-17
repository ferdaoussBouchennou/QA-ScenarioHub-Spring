import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { executionsApi, testCasesApi } from '../../../api/services'
import { Alert } from '../../../components/ui/Alert'
import {
  LaravelBackButton,
  LaravelFormCard,
  LaravelFormField,
  LaravelGradientButton,
  LaravelPageShell,
  laravelInputClass,
} from '../../../components/laravel/LaravelPageShell'
import type { ExecutionStatus, TestCase, TestStep } from '../../../types/models'
import { useBasePath } from '../../../hooks/useBasePath'
import { getErrorMessage } from '../../../utils/errors'
import { normalizeExecutionStatus } from '../../../utils/status'

const STATUSES: ExecutionStatus[] = ['PASSED', 'FAILED', 'BLOCKED', 'SKIPPED']

const statusLabels: Record<ExecutionStatus, string> = {
  PASSED: 'Réussie',
  FAILED: 'Échouée',
  BLOCKED: 'Bloquée',
  SKIPPED: 'Ignorée',
}

export function ExecutionFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const [searchParams] = useSearchParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const testCaseIdParam = searchParams.get('testCaseId')
  const campaignIdParam = searchParams.get('campaignId')
  const [testCase, setTestCase] = useState<TestCase | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(isEdit)
  const [form, setForm] = useState({
    testCaseId: testCaseIdParam || '',
    campaignId: campaignIdParam || '',
    status: 'PASSED' as ExecutionStatus,
    notes: '',
    environmentInfo: '',
    stepExecutions: [] as { stepNumber: number; testStepId?: number; status: ExecutionStatus; actualResult: string; notes: string }[],
  })

  useEffect(() => {
    if (isEdit && id) {
      executionsApi
        .get(Number(id))
        .then((ex) => {
          setForm({
            testCaseId: String(ex.testCaseId),
            campaignId: ex.campaignId ? String(ex.campaignId) : '',
            status: normalizeExecutionStatus(ex.status),
            notes: ex.notes || '',
            environmentInfo: ex.environmentInfo || '',
            stepExecutions: (ex.stepExecutions || []).map((s) => ({
              stepNumber: s.stepNumber,
              testStepId: s.testStepId,
              status: normalizeExecutionStatus(s.status),
              actualResult: s.actualResult || '',
              notes: s.notes || '',
            })),
          })
          return testCasesApi.get(ex.testCaseId)
        })
        .then(setTestCase)
        .catch((e) => setError(getErrorMessage(e)))
        .finally(() => setLoading(false))
      return
    }

    if (testCaseIdParam) {
      testCasesApi.get(Number(testCaseIdParam)).then((tc) => {
        setTestCase(tc)
        setForm((f) => ({
          ...f,
          testCaseId: String(tc.id),
          campaignId: campaignIdParam || f.campaignId,
          stepExecutions: (tc.steps || []).map((s: TestStep) => ({
            stepNumber: s.stepNumber,
            testStepId: s.id,
            status: 'PASSED' as ExecutionStatus,
            actualResult: '',
            notes: '',
          })),
        }))
      })
    }
  }, [testCaseIdParam, campaignIdParam, id, isEdit])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const body = {
        testCaseId: Number(form.testCaseId),
        campaignId: form.campaignId ? Number(form.campaignId) : null,
        status: form.status,
        notes: form.notes,
        environmentInfo: form.environmentInfo,
        stepExecutions: form.stepExecutions,
      }
      if (isEdit && id) {
        await executionsApi.update(Number(id), body)
        navigate(`${base}/executions/${id}`)
      } else {
        const created = await executionsApi.create(body)
        navigate(`${base}/executions/${created.id}`)
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) {
    return (
      <LaravelPageShell>
        <p className="text-gray-500 text-sm">Chargement…</p>
      </LaravelPageShell>
    )
  }

  return (
    <LaravelPageShell>
      <div className="flex gap-2 justify-end mb-6">
        <LaravelBackButton to={isEdit && id ? `${base}/executions/${id}` : `${base}/executions`} label="Retour" />
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center m-0">
          <i className={`fas ${isEdit ? 'fa-edit' : 'fa-play'} mr-2 text-blue-800`} />
          {isEdit ? "Modifier l'exécution" : 'Nouvelle exécution'}
        </h1>
      </div>

      {error && <Alert type="error" message={error} />}
      <form onSubmit={handleSubmit} className="max-w-3xl">
        <LaravelFormCard title={isEdit ? 'Modifier' : 'Exécution de test'} icon="fa-play">
          {testCase && (
            <p className="text-sm text-gray-600 mb-4">
              Cas : <strong>{testCase.title}</strong>
            </p>
          )}
          {!testCaseIdParam && !isEdit && (
            <LaravelFormField label="ID cas de test" required>
              <input className={laravelInputClass} value={form.testCaseId} onChange={(e) => setForm({ ...form, testCaseId: e.target.value })} required />
            </LaravelFormField>
          )}
          <LaravelFormField label="ID campagne (optionnel)">
            <input className={laravelInputClass} value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })} />
          </LaravelFormField>
          <LaravelFormField label="Résultat global" required>
            <select className={laravelInputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as ExecutionStatus })}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
          </LaravelFormField>
          <LaravelFormField label="Notes">
            <textarea className={laravelInputClass} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </LaravelFormField>
          <LaravelFormField label="Environnement">
            <input className={laravelInputClass} value={form.environmentInfo} onChange={(e) => setForm({ ...form, environmentInfo: e.target.value })} />
          </LaravelFormField>

          {form.stepExecutions.length > 0 && (
            <div className="space-y-3 mb-4">
              <h3 className="font-semibold text-gray-900 text-sm m-0">Étapes</h3>
              {form.stepExecutions.map((se, idx) => (
                <div key={idx} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                  <p className="text-xs text-gray-500 mb-2 m-0">Étape {se.stepNumber}</p>
                  <select
                    className={`${laravelInputClass} mb-2`}
                    value={se.status}
                    onChange={(e) => {
                      const steps = [...form.stepExecutions]
                      steps[idx] = { ...se, status: e.target.value as ExecutionStatus }
                      setForm({ ...form, stepExecutions: steps })
                    }}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {statusLabels[s]}
                      </option>
                    ))}
                  </select>
                  <input
                    className={laravelInputClass}
                    placeholder="Résultat réel"
                    value={se.actualResult}
                    onChange={(e) => {
                      const steps = [...form.stepExecutions]
                      steps[idx] = { ...se, actualResult: e.target.value }
                      setForm({ ...form, stepExecutions: steps })
                    }}
                  />
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2 border-t border-gray-100">
            <LaravelGradientButton type="submit" icon="fa-save">
              {isEdit ? 'Mettre à jour' : "Enregistrer l'exécution"}
            </LaravelGradientButton>
            <Link to={`${base}/executions`} className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 no-underline hover:bg-gray-50">
              Annuler
            </Link>
          </div>
        </LaravelFormCard>
      </form>
    </LaravelPageShell>
  )
}
