import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { bugsApi } from '../../../api/services'
import { useBasePath } from '../../../hooks/useBasePath'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LaravelStatCard } from '../../../components/laravel/LaravelStatCard'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import type { Bug } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function BugsListPage() {
  const base = useBasePath()
  const [bugs, setBugs] = useState<Bug[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    bugsApi
      .list()
      .then(setBugs)
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const open = bugs.filter((b) => b.status === 'OPEN' || b.status === 'IN_PROGRESS').length

  return (
    <LaravelPageShell>
      <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-6">
        <i className="fas fa-bug mr-2 text-red-600" />
        Gestion des bugs
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <LaravelStatCard title="Total bugs" value={bugs.length} borderClass="border-red-500" icon="fa-bug" iconGradient="from-red-500 to-red-600" />
        <LaravelStatCard title="Ouverts / en cours" value={open} borderClass="border-yellow-500" icon="fa-exclamation-triangle" iconGradient="from-yellow-500 to-yellow-600" />
        <LaravelStatCard title="Résolus" value={bugs.filter((b) => b.status === 'RESOLVED' || b.status === 'CLOSED').length} borderClass="border-green-500" icon="fa-check" iconGradient="from-green-500 to-green-600" />
      </div>

      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div className="bg-white rounded-xl shadow-lg border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900 m-0">Liste des bugs</h3>
        </div>
        {loading ? (
          <div className="p-8">
            <LoadingSpinner />
          </div>
        ) : bugs.length === 0 ? (
          <p className="p-8 text-center text-gray-500">Aucun bug enregistré.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Titre</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Sévérité</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Priorité</th>
                  <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600 uppercase">Statut</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bugs.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      <Link to={`${base}/bugs/${b.id}`} className="text-blue-700 no-underline">
                        {b.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.priority} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 flex items-center justify-end gap-3">
                      <Link to={`${base}/bugs/${b.id}`} className="text-blue-600 hover:text-blue-900" title="Détails">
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
