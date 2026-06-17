import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { bugsApi, managerApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useBasePath } from '../../../hooks/useBasePath'
import { useFlash } from '../../../context/FlashContext'
import { usePermissions } from '../../../hooks/usePermissions'
import type { Bug, User } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function BugDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { flash } = useFlash()
  const { canManageProjects } = usePermissions()
  const [bug, setBug] = useState<Bug | null>(null)
  const [testers, setTesters] = useState<User[]>([])
  const [assignTo, setAssignTo] = useState('')
  const [loading, setLoading] = useState(true)

  function reload() {
    return bugsApi.get(Number(id)).then(setBug)
  }

  useEffect(() => {
    Promise.all([reload(), managerApi.testers.list().catch(() => [])])
      .then(([, t]) => setTesters(t))
      .finally(() => setLoading(false))
  }, [id])

  async function action(fn: () => Promise<unknown>, label: string) {
    try {
      await fn()
      flash('success', label)
      await reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  if (loading) return <LoadingSpinner />
  if (!bug) return <p>Bug introuvable</p>

  return (
    <LaravelPageShell>
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-red-700 to-orange-700 px-6 py-6 text-white">
          <h1 className="text-2xl font-bold mb-2">{bug.title}</h1>
          <StatusBadge status={bug.status} />
        </div>
        <div className="p-4 flex flex-wrap gap-2">
          {bug.status !== 'RESOLVED' && bug.status !== 'CLOSED' && (
            <button
              type="button"
              className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm border-0 cursor-pointer"
              onClick={() => action(() => bugsApi.resolve(Number(id)), 'Bug résolu')}
            >
              Marquer résolu
            </button>
          )}
          {(bug.status === 'RESOLVED' || bug.status === 'CLOSED') && (
            <button
              type="button"
              className="px-3 py-1.5 bg-yellow-600 text-white rounded-lg text-sm border-0 cursor-pointer"
              onClick={() => action(() => bugsApi.reopen(Number(id)), 'Bug réouvert')}
            >
              Réouvrir
            </button>
          )}
          {canManageProjects && (
            <button
              type="button"
              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm border-0 cursor-pointer"
              onClick={() => {
                if (confirm('Supprimer ce bug ?')) {
                  bugsApi.remove(Number(id)).then(() => navigate(`${base}/bugs`))
                }
              }}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-5">
          <h3 className="font-semibold mb-3">Description</h3>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{bug.description || '—'}</p>
        </div>
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-5">
          <h3 className="font-semibold mb-3">Métadonnées</h3>
          <ul className="text-sm space-y-2 list-none p-0 m-0">
            <li>
              <strong>Sévérité :</strong> <StatusBadge status={bug.severity} />
            </li>
            <li>
              <strong>Priorité :</strong> {bug.priority}
            </li>
            <li>
              <strong>Assigné à :</strong> #{bug.assignedTo ?? '—'}
            </li>
            <li>
              <strong>Cas de test :</strong>{' '}
              {bug.testCaseId ? (
                <Link to={`${base}/test-cases/${bug.testCaseId}`} className="text-blue-700">
                  #{bug.testCaseId}
                </Link>
              ) : (
                '—'
              )}
            </li>
          </ul>
          {canManageProjects && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!assignTo) return
                action(() => bugsApi.assign(Number(id), Number(assignTo)), 'Bug assigné')
              }}
            >
              <select
                className="border rounded px-2 py-1 text-sm flex-1"
                value={assignTo}
                onChange={(e) => setAssignTo(e.target.value)}
              >
                <option value="">Assigner à…</option>
                {testers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="px-3 py-1 bg-blue-800 text-white rounded text-sm border-0 cursor-pointer">
                Assigner
              </button>
            </form>
          )}
        </div>
      </div>

      {(bug.stepsToReproduce || bug.expectedBehavior || bug.actualBehavior) && (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-5 mb-6">
          <h3 className="font-semibold mb-3">Détails du bug</h3>
          {bug.stepsToReproduce && (
            <div className="mb-3">
              <p className="text-xs text-gray-500 uppercase">Étapes</p>
              <p className="text-sm whitespace-pre-wrap">{bug.stepsToReproduce}</p>
            </div>
          )}
          {bug.expectedBehavior && (
            <div className="mb-3">
              <p className="text-xs text-gray-500 uppercase">Comportement attendu</p>
              <p className="text-sm whitespace-pre-wrap">{bug.expectedBehavior}</p>
            </div>
          )}
          {bug.actualBehavior && (
            <div>
              <p className="text-xs text-gray-500 uppercase">Comportement observé</p>
              <p className="text-sm whitespace-pre-wrap">{bug.actualBehavior}</p>
            </div>
          )}
        </div>
      )}

      <Link to={`${base}/bugs`} className="text-sm text-gray-600 no-underline">
        ← Retour aux bugs
      </Link>
    </LaravelPageShell>
  )
}
