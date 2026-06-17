import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { managerApi } from '../../api/services'
import { ExecutionsLineChart } from '../../components/charts/ExecutionsLineChart'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LaravelStatCard } from '../../components/laravel/LaravelStatCard'
import { StatusBadge } from '../../components/ui/StatusBadge'

function formatDate(value?: string) {
  if (!value) return '—'
  return value.slice(0, 16).replace('T', ' ')
}

export function ManagerDashboard() {
  const [data, setData] = useState<Record<string, unknown> | null>(null)

  useEffect(() => {
    managerApi.dashboardStats().then(setData).catch(() => setData(null))
  }, [])

  const general = (data?.generalStats as Record<string, number>) || {}
  const alerts = (data?.alerts as { title: string; message: string; url: string; type: string }[]) || []
  const recentExecutions =
    (data?.recentExecutions as {
      id: number
      status: string
      projectName?: string
      testCaseTitle?: string
      executorName?: string
      campaignName?: string
      executedAt?: string
    }[]) || []
  const activeCampaigns =
    (data?.activeCampaigns as {
      id: number
      name: string
      projectName?: string
      totalTestCases: number
      executedCount: number
      completionRate: number
      successRate: number
    }[]) || []
  const projectsStats =
    (data?.projectsStats as {
      projectId: number
      projectName: string
      testCasesCount: number
      testersCount: number
      completionRate: number
      openBugsCount: number
      activeCampaignsCount: number
    }[]) || []
  const testersActivity =
    (data?.testersActivity as {
      id: number
      name: string
      executionsCount: number
      bugsReported: number
      successRate: number
      assignedProjects: number
      lastActivity?: string
    }[]) || []
  const bugsStats =
    (data?.bugsStats as {
      totalBugs: number
      openBugs: number
      criticalBugs: number
      recentBugs: { id: number; title: string; severity: string; projectName?: string; reporterName?: string; createdAt?: string }[]
    }) || { totalBugs: 0, openBugs: 0, criticalBugs: 0, recentBugs: [] }
  const campaignsProgress =
    (data?.campaignsProgress as {
      id: number
      name: string
      projectName?: string
      completionRate: number
      successRate: number
      totalTestCases: number
      executedTestCases: number
    }[]) || []
  const charts = data?.chartsData as { labels: string[]; passed: number[]; failed: number[] } | undefined
  const chartPoints =
    charts?.labels.map((label, i) => ({
      date: label,
      total: (charts.passed[i] ?? 0) + (charts.failed[i] ?? 0),
      passed: charts.passed[i] ?? 0,
      failed: charts.failed[i] ?? 0,
    })) ?? []

  return (
    <LaravelPageShell>
      <div className="bg-white rounded-2xl shadow-xl border border-indigo-200 mb-6 overflow-hidden">
        <div className="bg-gradient-to-r from-purple-700 to-indigo-600 px-6 py-8">
          <h1 className="text-2xl font-bold text-white">Tableau de bord Manager</h1>
          <p className="text-blue-100">Vue d&apos;ensemble de vos projets et équipes</p>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="mb-6 space-y-2">
          {alerts.map((a, i) => {
            const typeMap: Record<string, { border: string; bg: string; text: string; icon: string; btn: string }> = {
              danger:  { border: 'border-red-500',    bg: 'bg-red-50',    text: 'text-red-700',    icon: 'fa-exclamation-circle text-red-500',  btn: 'bg-red-100 hover:bg-red-200 text-red-800' },
              warning: { border: 'border-yellow-500', bg: 'bg-yellow-50', text: 'text-yellow-800', icon: 'fa-exclamation-triangle text-yellow-500', btn: 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800' },
              info:    { border: 'border-blue-500',   bg: 'bg-blue-50',   text: 'text-blue-800',   icon: 'fa-info-circle text-blue-500',  btn: 'bg-blue-100 hover:bg-blue-200 text-blue-800' },
              success: { border: 'border-green-500',  bg: 'bg-green-50',  text: 'text-green-800',  icon: 'fa-check-circle text-green-500', btn: 'bg-green-100 hover:bg-green-200 text-green-800' },
            }
            const cfg = typeMap[a.type] ?? typeMap['info']
            return (
              <div key={i} className={`${cfg.bg} border-l-4 ${cfg.border} rounded-lg p-4 shadow-sm flex items-center justify-between gap-4`}>
                <div className="flex items-start gap-3">
                  <i className={`fas ${cfg.icon} mt-0.5 shrink-0`} />
                  <div>
                    <h4 className={`font-semibold m-0 ${cfg.text}`}>{a.title}</h4>
                    <p className="text-sm text-gray-600 m-0 mt-0.5">{a.message}</p>
                  </div>
                </div>
                <Link to={a.url} className={`text-sm ${cfg.btn} px-3 py-1.5 rounded-md no-underline font-medium transition-colors whitespace-nowrap shrink-0`}>
                  <i className="fas fa-arrow-right mr-1" /> Voir
                </Link>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <LaravelStatCard title="Projets" value={general.totalProjects ?? 0} subtitle={`${general.activeProjects ?? 0} actifs`} borderClass="border-blue-500" icon="fa-project-diagram" iconGradient="from-blue-500 to-blue-600" />
        <LaravelStatCard title="Testeurs" value={general.totalTesters ?? 0} borderClass="border-green-500" icon="fa-users" iconGradient="from-green-500 to-green-600" />
        <LaravelStatCard title="Cas de test" value={general.totalTestCases ?? 0} subtitle={`${general.executedTestCases ?? 0} exécutés`} borderClass="border-yellow-500" icon="fa-play" iconGradient="from-yellow-500 to-yellow-600" />
        <LaravelStatCard title="Bugs" value={general.totalBugs ?? 0} subtitle={`${general.criticalBugs ?? 0} critiques`} borderClass="border-red-500" icon="fa-bug" iconGradient="from-red-500 to-red-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Mes projets</h3>
          {projectsStats.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun projet trouvé</p>
          ) : (
            <div className="space-y-4">
              {projectsStats.slice(0, 5).map((project) => (
                <div key={project.projectId} className="border-l-4 border-blue-500 pl-4 py-2">
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <Link to={`/manager/projects/${project.projectId}`} className="font-medium text-blue-700 no-underline">
                        {project.projectName}
                      </Link>
                      <p className="text-sm text-gray-600 mt-1 mb-0">
                        {project.testCasesCount} cas de test • {project.testersCount} testeurs • {project.activeCampaignsCount} campagnes actives
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-indigo-700">{project.completionRate}%</div>
                      <div className="text-xs text-gray-500">{project.openBugsCount} bugs ouverts</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Exécutions (30 jours)</h3>
          <ExecutionsLineChart labels={charts?.labels ?? []} data={chartPoints} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Campagnes actives</h3>
          {activeCampaigns.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune campagne en cours</p>
          ) : (
            <ul className="space-y-2 list-none p-0 m-0 text-sm">
              {activeCampaigns.map((c) => (
                <li key={c.id} className="border rounded-lg p-3">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <div>
                      <Link to={`/manager/campaigns/${c.id}`} className="text-blue-700 no-underline font-medium">
                        {c.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-1 mb-0">{c.projectName || 'Projet non renseigné'}</p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                      {c.completionRate}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: `${c.completionRate}%` }} />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-2">
                    <span>
                      {c.executedCount}/{c.totalTestCases} tests
                    </span>
                    <span>{c.successRate}% réussite</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Activité des testeurs</h3>
          {testersActivity.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune activité récente</p>
          ) : (
            <div className="space-y-3">
              {testersActivity.slice(0, 5).map((tester) => (
                <div key={tester.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <Link to={`/manager/testers/${tester.id}`} className="font-medium text-blue-700 no-underline">
                      {tester.name}
                    </Link>
                    <p className="text-sm text-gray-600 mt-1 mb-0">
                      {tester.executionsCount} exécutions • {tester.bugsReported} bugs • {tester.assignedProjects} projets
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-purple-700">{tester.successRate}%</div>
                    <div className="text-xs text-gray-500">{formatDate(tester.lastActivity)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Bugs récents</h3>
          {bugsStats.recentBugs.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun bug récent</p>
          ) : (
            <div className="space-y-3">
              {bugsStats.recentBugs.slice(0, 5).map((bug) => (
                <div key={bug.id} className="flex items-start justify-between p-3 border rounded-lg gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge status={bug.severity} />
                      <span className="text-xs text-gray-500">{formatDate(bug.createdAt)}</span>
                    </div>
                    <p className="font-medium text-gray-900 mb-1">{bug.title}</p>
                    <p className="text-xs text-gray-600 mb-0">
                      {bug.projectName || 'Projet'}{bug.reporterName ? ` • ${bug.reporterName}` : ''}
                    </p>
                  </div>
                  <Link to={`/manager/bugs/${bug.id}`} className="text-blue-700 no-underline text-sm font-medium">
                    Voir
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-lg border p-6">
          <h3 className="font-semibold mb-4">Progression des campagnes</h3>
          {campaignsProgress.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune campagne disponible</p>
          ) : (
            <div className="space-y-3">
              {campaignsProgress.slice(0, 5).map((campaign) => (
                <div key={campaign.id} className="border rounded-lg p-3">
                  <div className="flex justify-between items-start gap-3 mb-2">
                    <div>
                      <Link to={`/manager/campaigns/${campaign.id}`} className="text-blue-700 no-underline font-medium">
                        {campaign.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-1 mb-0">{campaign.projectName || 'Projet non renseigné'}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-indigo-700">{campaign.completionRate}%</div>
                      <div className="text-xs text-gray-500">{campaign.successRate}% réussite</div>
                    </div>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${campaign.completionRate}%` }} />
                  </div>
                  <div className="text-xs text-gray-500 mt-2">
                    {campaign.executedTestCases}/{campaign.totalTestCases} cas exécutés
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg border p-6 mt-6">
        <h3 className="font-semibold mb-4">Exécutions récentes</h3>
        {recentExecutions.length === 0 ? (
          <p className="text-sm text-gray-500">Aucune exécution récente</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2">Exécution</th>
                <th className="text-left px-3 py-2">Projet</th>
                <th className="text-left px-3 py-2">Testeur</th>
                <th className="text-left px-3 py-2">Campagne</th>
                <th className="text-left px-3 py-2">Statut</th>
                <th className="text-left px-3 py-2">Date</th>
              </tr>
            </thead>
            <tbody>
              {recentExecutions.map((ex) => (
                <tr key={ex.id} className="border-t">
                  <td className="px-3 py-2">
                    <Link to={`/manager/executions/${ex.id}`} className="text-blue-700 no-underline font-medium">
                      {ex.testCaseTitle || `#${ex.id}`}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{ex.projectName || '—'}</td>
                  <td className="px-3 py-2">{ex.executorName || '—'}</td>
                  <td className="px-3 py-2">{ex.campaignName || 'Sans campagne'}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={ex.status} />
                  </td>
                  <td className="px-3 py-2 text-gray-600">{formatDate(ex.executedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </LaravelPageShell>
  )
}
