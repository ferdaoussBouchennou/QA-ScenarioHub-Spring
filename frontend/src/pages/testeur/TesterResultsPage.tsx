import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { testeurApi } from '../../api/services'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LaravelStatCard } from '../../components/laravel/LaravelStatCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { TesterExecutionResult } from '../../types/models'
import { getErrorMessage } from '../../utils/errors'

function formatDate(value?: string) {
  if (!value) return '—'
  return value.slice(0, 16).replace('T', ' ')
}

export function TesterResultsPage() {
  const [results, setResults] = useState<TesterExecutionResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    testeurApi.results
      .list()
      .then((data) => {
        setResults(data)
        setError('')
      })
      .catch((err) => {
        setResults([])
        setError(getErrorMessage(err))
      })
      .finally(() => setLoading(false))
  }, [])

  const summary = useMemo(() => {
    const total = results.length
    const passed = results.filter((result) => result.status === 'PASSED').length
    const failed = results.filter((result) => result.status === 'FAILED').length
    const blocked = results.filter((result) => result.status === 'BLOCKED').length
    const skipped = results.filter((result) => result.status === 'SKIPPED').length
    const successRate = total > 0 ? Math.round((passed / total) * 100) : 0

    return { total, passed, failed, blocked, skipped, successRate }
  }, [results])

  return (
    <LaravelPageShell>
      <div className="bg-white rounded-xl shadow-md border mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-800 to-purple-800 px-6 py-8 text-white">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center">
                <i className="fas fa-clipboard-check mr-3" />
                Mes résultats de test
              </h1>
              <p className="text-indigo-100 mb-0">
                Consultez uniquement les exécutions que vous avez réellement réalisées.
              </p>
            </div>
            <Link
              to="/testeur/executions"
              className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-white/15 text-white no-underline border border-white/20"
            >
              <i className="fas fa-tasks mr-2" />
              Voir les exécutions
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <LaravelStatCard title="Total" value={summary.total} borderClass="border-blue-500" icon="fa-list" iconGradient="from-blue-500 to-blue-600" />
        <LaravelStatCard title="Réussies" value={summary.passed} borderClass="border-green-500" icon="fa-check-circle" iconGradient="from-green-500 to-green-600" />
        <LaravelStatCard title="Échouées" value={summary.failed} borderClass="border-red-500" icon="fa-times-circle" iconGradient="from-red-500 to-red-600" />
        <LaravelStatCard title="Bloquées" value={summary.blocked} borderClass="border-orange-500" icon="fa-ban" iconGradient="from-orange-500 to-orange-600" />
        <LaravelStatCard title="Taux de réussite" value={`${summary.successRate}%`} borderClass="border-purple-500" icon="fa-chart-line" iconGradient="from-purple-500 to-purple-600" />
      </div>

      <div className="bg-white rounded-lg shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold m-0">Liste de mes résultats</h3>
            <p className="text-sm text-gray-500 mt-1 mb-0">
              Résultats triés du plus récent au plus ancien.
            </p>
          </div>
          <span className="text-sm text-gray-500">{summary.skipped} ignorée(s)</span>
        </div>

        {loading ? (
          <div className="p-8">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">{error}</div>
        ) : results.length === 0 ? (
          <EmptyState
            message="Aucun résultat de test n'est encore disponible pour votre compte."
            action={
              <Link to="/testeur/executions" className="text-blue-700 no-underline text-sm">
                Accéder aux exécutions
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Résultat</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Projet</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Campagne</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Cas de test</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Statut</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Étapes</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Date</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold uppercase text-gray-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {results.map((result) => (
                  <tr key={result.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">#{result.id}</td>
                    <td className="px-4 py-3 text-gray-700">{result.projectName || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{result.campaignName || 'Sans campagne'}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{result.testCaseTitle || `Cas #${result.testCaseId}`}</div>
                      <div className="text-xs text-gray-500">{result.scenarioTitle || 'Scénario non renseigné'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={result.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {result.totalSteps > 0
                        ? `${result.passedSteps}/${result.totalSteps} validées`
                        : 'Aucune étape'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{formatDate(result.executedAt)}</td>
                    <td className="px-4 py-3 flex items-center gap-3">
                      <Link to={`/testeur/results/${result.id}`} className="text-blue-600 hover:text-blue-900" title="Détails">
                        <i className="fas fa-eye text-lg" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </LaravelPageShell>
  )
}
