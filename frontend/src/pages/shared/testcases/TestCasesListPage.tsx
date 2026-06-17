import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { projectsApi, scenariosApi, testCasesApi } from '../../../api/services'
import { LaravelGradientButton, LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { Project, TestCase, TestScenario } from '../../../types/models'

export function TestCasesListPage() {
  const base = useBasePath()
  const { canManageProjects } = usePermissions()
  const [searchParams, setSearchParams] = useSearchParams()
  const [cases, setCases] = useState<TestCase[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState(searchParams.get('search') || '')

  const projectId = searchParams.get('projectId') || ''
  const scenarioId = searchParams.get('scenarioId') || ''

  useEffect(() => {
    projectsApi.list().then(setProjects).catch(() => setProjects([]))
    scenariosApi.list().then(setScenarios).catch(() => setScenarios([]))
  }, [])

  useEffect(() => {
    setLoading(true)
    testCasesApi
      .list({
        projectId: projectId ? Number(projectId) : undefined,
        scenarioId: scenarioId ? Number(scenarioId) : undefined,
      })
      .then(setCases)
      .catch(() => setCases([]))
      .finally(() => setLoading(false))
  }, [projectId, scenarioId])

  const scenarioMap = useMemo(() => {
    const m = new Map<number, TestScenario>()
    scenarios.forEach((s) => m.set(s.id, s))
    return m
  }, [scenarios])

  const projectMap = useMemo(() => {
    const m = new Map<number, Project>()
    projects.forEach((p) => m.set(p.id, p))
    return m
  }, [projects])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return cases
    return cases.filter((tc) => {
      const scenario = scenarioMap.get(tc.testScenarioId)
      const project = scenario ? projectMap.get(scenario.projectId) : undefined
      return (
        tc.title.toLowerCase().includes(q) ||
        (tc.description || '').toLowerCase().includes(q) ||
        (scenario?.title || '').toLowerCase().includes(q) ||
        (project?.name || '').toLowerCase().includes(q)
      )
    })
  }, [cases, search, scenarioMap, projectMap])

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next)
  }

  return (
    <LaravelPageShell>
      <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-2">
            <i className="fas fa-clipboard-list mr-2 text-blue-800" />
            Cas de test
          </h1>
          <p className="text-gray-600">Liste des cas de test (hors contexte scénario)</p>
        </div>
        {canManageProjects && (
          <LaravelGradientButton to={`${base}/test-cases/create`}>Nouveau cas de test</LaravelGradientButton>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-4 mb-6 flex flex-wrap gap-3">
        <input
          className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-[180px]"
          placeholder="Rechercher…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="border rounded-lg px-3 py-2 text-sm"
          value={projectId}
          onChange={(e) => updateFilter('projectId', e.target.value)}
        >
          <option value="">Tous les projets</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          className="border rounded-lg px-3 py-2 text-sm"
          value={scenarioId}
          onChange={(e) => updateFilter('scenarioId', e.target.value)}
        >
          <option value="">Tous les scénarios</option>
          {scenarios
            .filter((s) => !projectId || String(s.projectId) === projectId)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : filtered.length === 0 ? (
        <p className="text-gray-500 text-sm">Aucun cas de test</p>
      ) : (
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-4 py-3">Titre</th>
                <th className="text-left px-4 py-3">Scénario</th>
                <th className="text-left px-4 py-3">Projet</th>
                <th className="text-left px-4 py-3">Étapes</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((tc) => {
                const scenario = scenarioMap.get(tc.testScenarioId)
                const project = scenario ? projectMap.get(scenario.projectId) : undefined
                return (
                  <tr key={tc.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">
                      <Link to={`${base}/test-cases/${tc.id}`} className="text-blue-700 no-underline">
                        {tc.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {scenario ? (
                        <Link to={`${base}/scenarios/${scenario.id}`} className="text-blue-700 no-underline">
                          {scenario.title}
                        </Link>
                      ) : (
                        `#${tc.testScenarioId}`
                      )}
                    </td>
                    <td className="px-4 py-3">{project?.name ?? '—'}</td>
                    <td className="px-4 py-3">{tc.steps?.length ?? 0}</td>
                    <td className="px-4 py-3 flex items-center justify-end gap-3">
                      <Link to={`${base}/test-cases/${tc.id}`} className="text-blue-600 hover:text-blue-900" title="Détails">
                        <i className="fas fa-eye text-lg" />
                      </Link>
                      {canManageProjects && (
                        <Link
                          to={`${base}/test-cases/${tc.id}/edit?scenarioId=${tc.testScenarioId}`}
                          className="text-gray-500 hover:text-gray-900"
                          title="Modifier"
                        >
                          <i className="fas fa-edit text-lg" />
                        </Link>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </LaravelPageShell>
  )
}
