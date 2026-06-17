import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { testeurApi } from '../../api/services'
import { SimpleBarChart } from '../../components/charts/SimpleBarChart'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { useAuth } from '../../context/AuthContext'

function StatusDot({ status }: { status: string }) {
  const map: Record<string, string> = {
    PASSED: 'bg-green-500',
    FAILED: 'bg-red-500',
    BLOCKED: 'bg-orange-500',
    SKIPPED: 'bg-gray-400',
    IN_PROGRESS: 'bg-blue-500',
  }
  return <span className={`inline-block w-2 h-2 rounded-full ${map[status] ?? 'bg-gray-300'}`} />
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    PASSED: { label: 'Réussi', cls: 'bg-green-100 text-green-700' },
    FAILED: { label: 'Échoué', cls: 'bg-red-100 text-red-700' },
    BLOCKED: { label: 'Bloqué', cls: 'bg-orange-100 text-orange-700' },
    SKIPPED: { label: 'Ignoré', cls: 'bg-gray-100 text-gray-600' },
    IN_PROGRESS: { label: 'En cours', cls: 'bg-blue-100 text-blue-700' },
  }
  const cfg = map[status] ?? { label: status, cls: 'bg-gray-100 text-gray-600' }
  return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cfg.cls}`}>{cfg.label}</span>
}

export function TesteurDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    testeurApi.dashboardStats().then(setData).catch(() => setData(null))
  }, [])

  const stats = (data?.stats as Record<string, number>) || {}
  const projects = (data?.projects as { id: number; name: string; status?: string }[]) || []
  const activeCampaigns =
    (data?.activeCampaigns as { id: number; name: string; projectName?: string; myExecutions?: number; endDate?: string }[]) || []
  const recentExecutions = (data?.recentExecutions as { id: number; status: string; testCaseTitle?: string; executedAt?: string }[]) || []
  const recentBugs = (data?.recentBugs as { id: number; title: string; priority?: string; status?: string }[]) || []
  const pendingTasks =
    (data?.pendingTasks as { title: string; subtitle?: string; url?: string; type?: string; dueDate?: string }[]) || []
  const chart = data?.chartData as { labels: string[]; values: number[] } | undefined

  const successRate = stats.monthlySuccessRate ?? 0
  const totalExec = stats.monthlyExecutions ?? 0

  return (
    <LaravelPageShell>
      {/* === Hero / Identity Card === */}
      <div className="bg-white rounded-xl shadow-md border mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-800 to-purple-800 px-6 py-8 text-white">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-3xl font-bold shrink-0">
                {user?.name?.charAt(0).toUpperCase() ?? 'T'}
              </div>
              <div>
                <h1 className="text-2xl font-bold m-0">Bonjour, {user?.name ?? 'Testeur'} 👋</h1>
                <p className="text-indigo-200 text-sm m-0">{user?.email}</p>
                <span className="mt-1 inline-flex items-center gap-1 text-xs bg-white/20 px-2 py-0.5 rounded-full">
                  <i className="fas fa-user-graduate" /> Testeur Junior
                </span>
              </div>
            </div>
            {/* Quick actions */}
            <div className="flex flex-wrap gap-2">
              <Link
                to="/testeur/executions"
                className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-white/15 text-white no-underline border border-white/20 hover:bg-white/25 transition-colors"
              >
                <i className="fas fa-play-circle mr-2" /> Mes exécutions
              </Link>
              <Link
                to="/testeur/results"
                className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-white text-indigo-800 no-underline hover:bg-indigo-50 transition-colors"
              >
                <i className="fas fa-clipboard-check mr-2" /> Mes résultats
              </Link>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="px-6 py-3 bg-indigo-50 flex items-center gap-4 text-sm">
          <span className="text-indigo-700 font-medium whitespace-nowrap">Taux de réussite ce mois :</span>
          <div className="flex-1 bg-indigo-200 rounded-full h-2 max-w-xs">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all duration-700"
              style={{ width: `${successRate}%` }}
            />
          </div>
          <span className="font-bold text-indigo-800">{successRate}%</span>
        </div>
      </div>

      {/* === Stats Row === */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Exécutions ce mois', value: totalExec, icon: 'fa-vial', color: 'from-indigo-500 to-indigo-600', border: 'border-indigo-500', sub: `${successRate}% réussite` },
          { label: 'Bugs signalés', value: stats.monthlyBugs ?? 0, icon: 'fa-bug', color: 'from-red-500 to-red-600', border: 'border-red-500', sub: `${stats.monthlyCriticalBugs ?? 0} critiques` },
          { label: 'Projets actifs', value: stats.activeProjects ?? 0, icon: 'fa-folder-open', color: 'from-blue-500 to-blue-600', border: 'border-blue-500', sub: 'assignés' },
          { label: 'Campagnes actives', value: stats.activeCampaigns ?? 0, icon: 'fa-play-circle', color: 'from-purple-500 to-purple-600', border: 'border-purple-500', sub: 'en cours' },
        ].map((card) => (
          <div key={card.label} className={`bg-white rounded-xl shadow-md border-l-4 ${card.border} p-4 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200`}>
            <div className="flex items-start justify-between mb-2">
              <p className="text-xs font-semibold uppercase text-gray-500 tracking-wide m-0">{card.label}</p>
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${card.color} flex items-center justify-center shrink-0`}>
                <i className={`fas ${card.icon} text-white text-sm`} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900 m-0">{card.value}</p>
            <p className="text-xs text-gray-400 mt-1 m-0">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* === Chart + Pending Tasks === */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Activity chart */}
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-chart-bar text-indigo-500" /> Activité (7 jours)
            </h3>
            <Link to="/testeur/results" className="text-sm text-indigo-600 no-underline hover:underline">
              Voir tous →
            </Link>
          </div>
          <div className="p-6">
            <SimpleBarChart labels={chart?.labels ?? []} values={chart?.values ?? []} label="Exécutions" />
          </div>
        </div>

        {/* Pending tasks */}
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-tasks text-orange-500" /> Tâches en attente
            </h3>
            <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
              {pendingTasks.length} tâche(s)
            </span>
          </div>
          <div className="p-4 space-y-2">
            {pendingTasks.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <i className="fas fa-check-circle text-3xl mb-2 block text-green-400" />
                <p className="text-sm m-0">Aucune tâche en attente !</p>
              </div>
            ) : (
              pendingTasks.map((t, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    t.type === 'bug' ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'
                  }`}>
                    <i className={`fas ${t.type === 'bug' ? 'fa-bug' : 'fa-vial'} text-sm`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    {t.url ? (
                      <Link to={t.url} className="text-sm font-medium text-gray-800 no-underline hover:text-indigo-700 block truncate">
                        {t.title}
                      </Link>
                    ) : (
                      <p className="text-sm font-medium text-gray-800 m-0 truncate">{t.title}</p>
                    )}
                    {t.subtitle && <p className="text-xs text-gray-500 m-0 mt-0.5">{t.subtitle}</p>}
                  </div>
                  {t.dueDate && (
                    <span className="text-xs text-orange-600 bg-orange-50 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
                      <i className="fas fa-clock mr-1" />{t.dueDate}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* === Active Campaigns === */}
      {activeCampaigns.length > 0 && (
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-rocket text-purple-500" /> Campagnes actives
            </h3>
            <Link to="/testeur/campaigns" className="text-sm text-indigo-600 no-underline hover:underline">
              Toutes les campagnes →
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {activeCampaigns.map((c) => (
              <div key={c.id} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center shrink-0">
                  <i className="fas fa-flag text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/testeur/campaigns/${c.id}`} className="text-sm font-semibold text-gray-800 no-underline hover:text-indigo-700">
                    {c.name}
                  </Link>
                  {c.projectName && (
                    <p className="text-xs text-gray-500 m-0 mt-0.5">
                      <i className="fas fa-folder mr-1" />{c.projectName}
                    </p>
                  )}
                </div>
                {c.myExecutions !== undefined && (
                  <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full whitespace-nowrap">
                    {c.myExecutions} exécution(s)
                  </span>
                )}
                {c.endDate && (
                  <span className="text-xs text-gray-400 whitespace-nowrap">
                    <i className="fas fa-calendar mr-1" /> {c.endDate}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === Bottom 3 columns === */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Projects */}
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-folder text-blue-500" /> Mes projets
            </h3>
          </div>
          <div className="divide-y divide-gray-50">
            {projects.length === 0 ? (
              <p className="px-6 py-4 text-sm text-gray-400">Aucun projet assigné</p>
            ) : (
              projects.map((p) => (
                <div key={p.id} className="px-6 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                    <i className="fas fa-folder text-blue-600 text-xs" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Link to={`/testeur/projects/${p.id}`} className="text-sm font-medium text-gray-800 no-underline hover:text-blue-700 block truncate">
                      {p.name}
                    </Link>
                    {p.status && <p className="text-xs text-gray-400 m-0">{p.status}</p>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent executions */}
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-history text-indigo-500" /> Activité récente
            </h3>
            <Link to="/testeur/results" className="text-xs text-indigo-600 no-underline hover:underline">
              Tout voir →
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentExecutions.length === 0 ? (
              <p className="px-6 py-4 text-sm text-gray-400">Aucune exécution récente</p>
            ) : (
              recentExecutions.map((e) => (
                <div key={e.id} className="px-6 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors">
                  <StatusDot status={e.status} />
                  <div className="flex-1 min-w-0">
                    <Link to={`/testeur/results/${e.id}`} className="text-sm font-medium text-gray-700 no-underline hover:text-indigo-700 block truncate">
                      {e.testCaseTitle ?? `Exécution #${e.id}`}
                    </Link>
                    {e.executedAt && (
                      <p className="text-xs text-gray-400 m-0">{new Date(e.executedAt).toLocaleDateString('fr-FR')}</p>
                    )}
                  </div>
                  <StatusBadge status={e.status} />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent bugs */}
        <div className="bg-white rounded-xl shadow-lg border overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800 m-0 flex items-center gap-2">
              <i className="fas fa-bug text-red-500" /> Bugs récents
            </h3>
            <Link to="/testeur/bugs" className="text-xs text-indigo-600 no-underline hover:underline">
              Tout voir →
            </Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentBugs.length === 0 ? (
              <p className="px-6 py-4 text-sm text-gray-400">Aucun bug récent</p>
            ) : (
              recentBugs.map((b) => (
                <div key={b.id} className="px-6 py-3 hover:bg-gray-50 transition-colors">
                  <p className="text-sm font-medium text-gray-800 m-0 truncate">{b.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {b.priority && (
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        b.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                        b.priority === 'HIGH' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {b.priority}
                      </span>
                    )}
                    {b.status && <span className="text-xs text-gray-400">{b.status}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
