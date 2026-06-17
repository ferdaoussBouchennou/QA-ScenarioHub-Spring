import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { testeurApi, bugsApi } from '../../api/services'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useFlash } from '../../context/FlashContext'
import type { TesterExecutionResult, BugSeverity, BugPriority } from '../../types/models'
import { getErrorMessage } from '../../utils/errors'

function formatDate(value?: string) {
  if (!value) return '—'
  return value.slice(0, 16).replace('T', ' ')
}

function formatDuration(seconds?: number) {
  if (!seconds) return '—'
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}m ${remainingSeconds}s`
}

export function TesterResultDetailPage() {
  const { id } = useParams()
  const { flash } = useFlash()
  const [result, setResult] = useState<TesterExecutionResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showBug, setShowBug] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [bugForm, setBugForm] = useState({
    title: '',
    description: '',
    severity: 'MEDIUM' as BugSeverity,
    priority: 'MEDIUM' as BugPriority,
    stepsToReproduce: '',
    expectedBehavior: '',
    actualBehavior: '',
  })

  useEffect(() => {
    if (!id) return

    testeurApi.results
      .get(Number(id))
      .then((data) => {
        setResult(data)
        setError('')
      })
      .catch((err) => {
        setResult(null)
        setError(getErrorMessage(err))
      })
      .finally(() => setLoading(false))
  }, [id])

  async function reportBug(e: FormEvent) {
    e.preventDefault()
    if (!result) return
    setSubmitting(true)
    try {
      await bugsApi.create({
        ...bugForm,
        testExecutionId: result.id,
        testCaseId: result.testCaseId,
        campaignId: result.campaignId,
      })
      flash('success', 'Bug signalé avec succès')
      setShowBug(false)
      setBugForm({ title: '', description: '', severity: 'MEDIUM', priority: 'MEDIUM', stepsToReproduce: '', expectedBehavior: '', actualBehavior: '' })
    } catch (err) {
      flash('error', getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <LaravelPageShell>
        <div className="p-8">
          <LoadingSpinner />
        </div>
      </LaravelPageShell>
    )
  }

  if (!result) {
    return (
      <LaravelPageShell>
        <div className="bg-white rounded-lg shadow-md border p-8 text-center">
          <p className={error ? 'text-red-600 mb-4' : 'text-gray-600 mb-4'}>
            {error || 'Résultat introuvable.'}
          </p>
          <Link to="/testeur/results" className="text-blue-700 no-underline">
            Retour à mes résultats
          </Link>
        </div>
      </LaravelPageShell>
    )
  }

  return (
    <LaravelPageShell>
      <div className="bg-white rounded-xl shadow-md border mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-800 to-purple-800 px-6 py-8 text-white">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center">
                <i className="fas fa-poll mr-3" />
                Résultat #{result.id}
              </h1>
              <p className="text-indigo-100 mb-0">
                {result.testCaseTitle || `Cas #${result.testCaseId}`} • {result.projectName || 'Projet non renseigné'}
              </p>
            </div>
            <StatusBadge status={result.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md border p-6">
          <p className="text-sm text-gray-500 mb-1">Projet</p>
          <p className="font-semibold text-gray-900 mb-0">{result.projectName || '—'}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md border p-6">
          <p className="text-sm text-gray-500 mb-1">Campagne</p>
          <p className="font-semibold text-gray-900 mb-0">{result.campaignName || 'Sans campagne'}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md border p-6">
          <p className="text-sm text-gray-500 mb-1">Date d'exécution</p>
          <p className="font-semibold text-gray-900 mb-0">{formatDate(result.executedAt)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        <div className="xl:col-span-2 bg-white rounded-lg shadow-md border p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Contexte du résultat</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500 mb-1">Cas de test</p>
                <p className="font-medium text-gray-900 mb-0">{result.testCaseTitle || `Cas #${result.testCaseId}`}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Scénario</p>
                <p className="font-medium text-gray-900 mb-0">{result.scenarioTitle || '—'}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Durée</p>
                <p className="font-medium text-gray-900 mb-0">{formatDuration(result.executionTime)}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Étapes</p>
                <p className="font-medium text-gray-900 mb-0">{result.totalSteps}</p>
              </div>
            </div>
          </div>

          {result.notes && (
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Notes</h4>
              <p className="text-sm text-gray-700 whitespace-pre-wrap mb-0">{result.notes}</p>
            </div>
          )}

          {result.environmentInfo && (
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Environnement</h4>
              <p className="text-sm text-gray-700 whitespace-pre-wrap mb-0">{result.environmentInfo}</p>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-md border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Résumé des étapes</h3>
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Réussies</span>
              <span className="font-semibold text-green-600">{result.passedSteps}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Échouées</span>
              <span className="font-semibold text-red-600">{result.failedSteps}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Bloquées</span>
              <span className="font-semibold text-orange-600">{result.blockedSteps}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Ignorées</span>
              <span className="font-semibold text-gray-700">{result.skippedSteps}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold m-0">Détail des étapes exécutées</h3>
        </div>

        {result.stepExecutions.length === 0 ? (
          <p className="p-6 text-sm text-gray-500 mb-0">Aucune étape détaillée n'a été enregistrée pour cette exécution.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {result.stepExecutions.map((step, index) => (
              <div key={`${step.testStepId || 'step'}-${index}`} className="p-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 mb-1">
                      Étape {step.stepNumber ?? index + 1}
                    </p>
                    <p className="text-xs text-gray-500 mb-0">{formatDate(step.executedAt)}</p>
                  </div>
                  <StatusBadge status={step.status} />
                </div>
                {step.actualResult && <p className="text-sm text-gray-700 mt-3 mb-0">{step.actualResult}</p>}
                {step.notes && <p className="text-xs text-gray-500 mt-2 mb-0">Notes: {step.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-sm mb-6">
        <Link to="/testeur/results" className="text-blue-700 no-underline">
          Retour à mes résultats
        </Link>
        <button
          type="button"
          onClick={() => setShowBug(!showBug)}
          className={`px-3 py-1.5 rounded text-sm border-0 cursor-pointer transition-colors ${showBug ? 'bg-red-700 text-white' : 'bg-red-50 text-red-700 hover:bg-red-100'}`}
        >
          <i className="fas fa-bug mr-1" /> {showBug ? 'Annuler' : 'Signaler un bug'}
        </button>
      </div>

      {showBug && (
        <div className="bg-white rounded-xl shadow-lg border border-red-200 mb-6 overflow-hidden">
          <div className="bg-gradient-to-r from-red-700 to-orange-700 px-6 py-4">
            <h2 className="text-lg font-bold text-white m-0">
              <i className="fas fa-bug mr-2" /> Signaler un bug
            </h2>
          </div>
          <form onSubmit={reportBug} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Titre du bug *</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                placeholder="Ex: Étape 3 retourne une erreur 500..."
                value={bugForm.title}
                onChange={(e) => setBugForm({ ...bugForm, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                rows={3}
                value={bugForm.description}
                onChange={(e) => setBugForm({ ...bugForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sévérité</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={bugForm.severity} onChange={(e) => setBugForm({ ...bugForm, severity: e.target.value as BugSeverity })}>
                  <option value="LOW">Faible</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="CRITICAL">Critique</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priorité</label>
                <select className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" value={bugForm.priority} onChange={(e) => setBugForm({ ...bugForm, priority: e.target.value as BugPriority })}>
                  <option value="LOW">Basse</option>
                  <option value="MEDIUM">Moyenne</option>
                  <option value="HIGH">Haute</option>
                  <option value="URGENT">Urgente</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Étapes pour reproduire</label>
              <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" rows={3} placeholder="1. Aller sur...&#10;2. Cliquer sur..." value={bugForm.stepsToReproduce} onChange={(e) => setBugForm({ ...bugForm, stepsToReproduce: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Comportement attendu</label>
                <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" rows={3} value={bugForm.expectedBehavior} onChange={(e) => setBugForm({ ...bugForm, expectedBehavior: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Comportement observé</label>
                <textarea className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" rows={3} value={bugForm.actualBehavior} onChange={(e) => setBugForm({ ...bugForm, actualBehavior: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={submitting} className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-medium hover:bg-red-800 border-0 cursor-pointer disabled:opacity-60">
                <i className="fas fa-save mr-2" />{submitting ? 'Enregistrement...' : 'Créer le bug'}
              </button>
              <button type="button" onClick={() => setShowBug(false)} className="px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg text-sm cursor-pointer hover:bg-gray-50">Annuler</button>
            </div>
          </form>
        </div>
      )}
    </LaravelPageShell>
  )
}
