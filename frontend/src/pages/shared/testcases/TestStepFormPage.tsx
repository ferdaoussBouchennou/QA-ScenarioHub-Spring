import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { testCasesApi, testStepsApi } from '../../../api/services'
import { useFlash } from '../../../context/FlashContext'
import { LaravelFormCard, LaravelFormField, LaravelGradientButton, LaravelPageShell, laravelInputClass } from '../../../components/laravel/LaravelPageShell'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { TestCase } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function TestStepFormPage() {
  const { id, testCaseId } = useParams()
  const isEdit = Boolean(id)
  const resolvedTestCaseId = testCaseId || '' // if new, it's in the route /test-cases/:testCaseId/steps/new
  
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects } = usePermissions()
  const { flash } = useFlash()

  const [testCase, setTestCase] = useState<TestCase | null>(null)
  const [form, setForm] = useState({
    action: '',
    expectedResult: '',
    stepNumber: 1
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  if (!canManageProjects) {
    navigate(`${base}/projects`)
    return null
  }

  useEffect(() => {
    async function init() {
      try {
        if (isEdit) {
          const step = await testStepsApi.get(Number(id))
          const tc = await testCasesApi.get(step.testCaseId!)
          setTestCase(tc)
          setForm({
            action: step.action,
            expectedResult: step.expectedResult || '',
            stepNumber: step.stepNumber
          })
        } else if (resolvedTestCaseId) {
          const tc = await testCasesApi.get(Number(resolvedTestCaseId))
          setTestCase(tc)
          const next = await testStepsApi.nextNumber(Number(resolvedTestCaseId))
          setForm(f => ({ ...f, stepNumber: next.nextStepNumber }))
        }
      } catch (e) {
        setError(getErrorMessage(e))
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [id, resolvedTestCaseId])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        testCaseId: testCase?.id,
        stepNumber: form.stepNumber,
        action: form.action,
        expectedResult: form.expectedResult || null
      }
      
      if (isEdit) {
        await testStepsApi.update(Number(id), payload)
        flash('success', 'Étape mise à jour')
      } else {
        await testStepsApi.create(payload)
        flash('success', 'Étape créée')
      }
      navigate(`${base}/test-cases/${testCase?.id}/steps`)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <LoadingSpinner />
  if (!testCase) return <p>Cas de test introuvable</p>

  return (
    <LaravelPageShell>
      <PageHeader title={isEdit ? "Modifier l'étape" : "Nouvelle étape"} icon="fa-shoe-prints" />
      
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="max-w-2xl">
        <LaravelFormCard title={`Cas de test : ${testCase.title}`} icon="fa-list">
          <LaravelFormField label="Numéro de l'étape" required>
            <input
              type="number"
              min="1"
              className={`${laravelInputClass} w-32`}
              value={form.stepNumber}
              onChange={(e) => setForm({ ...form, stepNumber: parseInt(e.target.value) || 1 })}
              required
            />
          </LaravelFormField>

          <LaravelFormField label="Action" required>
            <textarea
              className={laravelInputClass}
              rows={4}
              value={form.action}
              onChange={(e) => setForm({ ...form, action: e.target.value })}
              required
              placeholder="Ex: Cliquer sur le bouton Login..."
            />
          </LaravelFormField>

          <LaravelFormField label="Résultat attendu">
            <textarea
              className={laravelInputClass}
              rows={4}
              value={form.expectedResult}
              onChange={(e) => setForm({ ...form, expectedResult: e.target.value })}
              placeholder="Ex: L'utilisateur est redirigé vers le dashboard..."
            />
          </LaravelFormField>

          <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100 mt-6">
            <LaravelGradientButton type="submit" icon="fa-save">
              Enregistrer
            </LaravelGradientButton>
            <Link
              to={`${base}/test-cases/${testCase.id}/steps`}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50 no-underline transition-colors"
            >
              Annuler
            </Link>
          </div>
        </LaravelFormCard>
      </form>
    </LaravelPageShell>
  )
}
