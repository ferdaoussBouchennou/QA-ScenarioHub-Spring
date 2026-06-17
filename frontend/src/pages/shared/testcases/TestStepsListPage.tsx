import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { testCasesApi, testStepsApi } from '../../../api/services'
import { useFlash } from '../../../context/FlashContext'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { TestCase, TestStep } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function TestStepsListPage() {
  const { testCaseId } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects } = usePermissions()
  const { flash } = useFlash()

  const [testCase, setTestCase] = useState<TestCase | null>(null)
  const [steps, setSteps] = useState<TestStep[]>([])
  const [loading, setLoading] = useState(true)

  if (!canManageProjects) {
    navigate(`${base}/test-cases/${testCaseId}`)
    return null
  }

  function loadData() {
    if (!testCaseId) return Promise.resolve()
    return Promise.all([
      testCasesApi.get(Number(testCaseId)),
      testStepsApi.byTestCase(Number(testCaseId))
    ])
      .then(([tc, st]) => {
        setTestCase(tc)
        setSteps(st)
      })
      .catch((e) => {
        flash('error', getErrorMessage(e))
      })
  }

  useEffect(() => {
    loadData().finally(() => setLoading(false))
  }, [testCaseId])

  async function handleDelete(stepId: number) {
    if (!confirm('Supprimer cette étape ?')) return
    try {
      await testStepsApi.remove(stepId)
      flash('success', 'Étape supprimée')
      loadData()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function moveStep(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === steps.length - 1) return

    const newSteps = [...steps]
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    
    // Swap
    const temp = newSteps[index]
    newSteps[index] = newSteps[targetIndex]
    newSteps[targetIndex] = temp

    // Update step numbers sequentially to match array order
    const updatedSteps = newSteps.map((s, i) => ({
      ...s,
      stepNumber: i + 1
    }))

    setSteps(updatedSteps) // Optimistic UI update

    try {
      const payload = updatedSteps.map(s => ({
        id: s.id!,
        step_number: s.stepNumber
      }))
      await testStepsApi.reorder(payload)
      flash('success', 'Ordre mis à jour')
    } catch (e) {
      alert(getErrorMessage(e))
      loadData() // Revert on failure
    }
  }

  if (loading) return <LoadingSpinner />
  if (!testCase) return <p>Cas de test introuvable</p>

  return (
    <LaravelPageShell>
      <PageHeader 
        title={`Étapes : ${testCase.title}`} 
        icon="fa-list-ol"
        action={{ label: 'Nouvelle étape', to: `${base}/test-cases/${testCaseId}/steps/create` }}
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        {steps.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <i className="fas fa-shoe-prints text-4xl mb-3 text-gray-300"></i>
            <p>Aucune étape définie pour ce cas de test.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200 m-0 p-0 list-none">
            {steps.map((step, idx) => (
              <li key={step.id} className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center hover:bg-gray-50 transition-colors">
                <div className="flex flex-col gap-1 items-center bg-gray-100 rounded-lg p-1 shrink-0">
                  <button 
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, 'up')}
                    className="p-1 text-gray-500 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed border-0 bg-transparent cursor-pointer"
                  >
                    <i className="fas fa-chevron-up"></i>
                  </button>
                  <span className="font-bold text-sm text-gray-700 w-6 text-center">{step.stepNumber}</span>
                  <button 
                    disabled={idx === steps.length - 1}
                    onClick={() => moveStep(idx, 'down')}
                    className="p-1 text-gray-500 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed border-0 bg-transparent cursor-pointer"
                  >
                    <i className="fas fa-chevron-down"></i>
                  </button>
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 m-0 whitespace-pre-wrap">{step.action}</p>
                  {step.expectedResult && (
                    <p className="text-sm text-gray-600 mt-2 mb-0 border-l-2 border-green-400 pl-3">
                      <span className="text-xs uppercase text-green-700 font-bold block mb-1">Résultat attendu</span>
                      <span className="whitespace-pre-wrap">{step.expectedResult}</span>
                    </p>
                  )}
                </div>

                <div className="flex gap-2 shrink-0 self-end md:self-auto">
                  <Link
                    to={`${base}/test-steps/${step.id}/edit`}
                    className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                    title="Modifier"
                  >
                    <i className="fas fa-edit"></i>
                  </Link>
                  <button
                    onClick={() => handleDelete(step.id!)}
                    className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors border-0 bg-transparent cursor-pointer"
                    title="Supprimer"
                  >
                    <i className="fas fa-trash-alt"></i>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Link to={`${base}/test-cases/${testCaseId}`} className="text-sm text-gray-600 inline-block no-underline hover:text-gray-900">
        <i className="fas fa-arrow-left mr-2"></i> Retour au cas de test
      </Link>
    </LaravelPageShell>
  )
}
