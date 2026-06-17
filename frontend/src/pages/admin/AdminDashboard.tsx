import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi, downloadAdminStatsExport } from '../../api/services'
import { ExecutionsLineChart } from '../../components/charts/ExecutionsLineChart'
import { SeverityDoughnutChart } from '../../components/charts/SeverityDoughnutChart'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import type { DashboardStats } from '../../types/models'

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  function load() {
    adminApi.dashboardStats().then(setStats).catch(() => setStats(null))
    adminApi.dashboardRealtime().catch(() => {})
  }

  useEffect(() => {
    load()
    const t = setInterval(() => {
      adminApi.dashboardRealtime().catch(() => {})
    }, 30000)
    return () => clearInterval(t)
  }, [])

  const activeProjects = stats?.activeProjects ?? stats?.totalProjects ?? 0
  const activeCampaigns = stats?.activeCampaignsCount ?? stats?.totalCampaigns ?? 0
  const openBugs = stats?.openBugs ?? stats?.totalBugs ?? 0
  const exec = stats?.executionStats
  const chart = stats?.executionsChart

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('fr-FR')
  }

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    if (diffDays === 0) return "Aujourd'hui"
    if (diffDays === 1) return "Hier"
    if (diffDays < 7) return `Il y a ${diffDays} jours`
    return formatDate(dateStr)
  }

  return (
    <LaravelPageShell>
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-2">
                <i className="fas fa-tachometer-alt mr-2 text-blue-800"></i>
                Dashboard Administrateur
              </h1>
              <p className="text-gray-600">Vue d'ensemble du système de test</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => downloadAdminStatsExport('month', 'csv')}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm border-0 cursor-pointer"
              >
                <i className="fas fa-download mr-1"></i> Exporter stats
              </button>
              <button
                type="button"
                onClick={load}
                className="px-4 py-2 border border-gray-300 rounded-lg text-sm bg-white cursor-pointer"
              >
                <i className="fas fa-sync mr-1"></i> Actualiser
              </button>
            </div>
          </div>

          {/* Alerts */}
          {stats?.alerts && stats.alerts.length > 0 && (
            <div className="mb-6 space-y-2">
              {stats.alerts.map((alert, i) => (
                <div
                  key={i}
                  className={`bg-white border-l-4 rounded-lg p-4 shadow-md hover:shadow-lg transition-shadow duration-200 flex items-center justify-between ${
                    alert.type === 'danger' ? 'border-red-500' : 
                    alert.type === 'warning' ? 'border-yellow-500' : 'border-blue-500'
                  }`}
                >
                  <div className="flex items-center">
                    <i className={`fas fa-${alert.icon} mr-3 text-lg ${
                      alert.type === 'danger' ? 'text-red-500' : 
                      alert.type === 'warning' ? 'text-yellow-500' : 'text-blue-500'
                    }`}></i>
                    <div>
                      <h4 className="font-semibold text-gray-900">{alert.title}</h4>
                      <p className="text-sm text-gray-600">{alert.message}</p>
                    </div>
                  </div>
                  <Link to={alert.url} className="bg-gray-100 hover:bg-gray-200 text-gray-700 px-3 py-1 rounded-md text-sm transition-colors duration-200">
                    {alert.action}
                  </Link>
                </div>
              ))}
            </div>
          )}

          {/* Stats Cards */}
          {stats && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {/* Total Users */}
              <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-blue-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Total Utilisateurs</h3>
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                    <i className="fas fa-users text-white text-sm"></i>
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{stats.totalUsers}</div>
                <div className="text-xs text-gray-500 mt-1">
                  <span className="text-green-600">+{stats.userStats?.newUsersThisMonth ?? 0}</span> ce mois
                </div>
              </div>

              {/* Active Projects */}
              <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-purple-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Projets Actifs</h3>
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <i className="fas fa-folder-open text-white text-sm"></i>
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{activeProjects}</div>
                <div className="text-xs text-gray-500 mt-1">
                  sur {stats.totalProjects} total
                </div>
              </div>

              {/* Active Campaigns */}
              <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-cyan-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Campagnes Actives</h3>
                  <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center">
                    <i className="fas fa-play-circle text-white text-sm"></i>
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{activeCampaigns}</div>
                <div className="text-xs text-gray-500 mt-1">
                  sur {stats.totalCampaigns} total
                </div>
              </div>

              {/* Open Bugs */}
              <div className="bg-white rounded-lg p-4 shadow-md border-l-4 border-red-500 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">Bugs Ouverts</h3>
                  <div className="w-8 h-8 bg-gradient-to-r from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                    <i className="fas fa-bug text-white text-sm"></i>
                  </div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{openBugs}</div>
                <div className="text-xs text-gray-500 mt-1">
                  <span className="text-red-600">{stats.bugStats?.criticalBugs ?? 0}</span> critiques
                </div>
              </div>
            </div>
          )}

          {/* Charts */}
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Executions Chart */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-chart-line mr-2 text-blue-600"></i>
                    Exécutions des tests (30 derniers jours)
                  </h3>
                </div>
                <div className="p-6">
                  <ExecutionsLineChart
                    labels={chart?.labels ?? []}
                    data={chart?.data ?? []}
                  />
                </div>
              </div>

              {/* Bugs Chart */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-chart-bar mr-2 text-red-600"></i>
                    Bugs par sévérité
                  </h3>
                </div>
                <div className="p-6">
                  <SeverityDoughnutChart bugsBySeverity={stats.bugsBySeverity ?? {}} />
                </div>
              </div>
            </div>
          )}

          {/* Detailed Stats */}
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Users Stats */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-users mr-2 text-blue-600"></i>
                    Utilisateurs par rôle
                  </h3>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center text-sm text-gray-600">
                        <i className="fas fa-user-shield mr-2 text-gray-500"></i>
                        Administrateurs
                      </span>
                      <span className="font-semibold">{stats.userStats?.admins ?? 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center text-sm text-gray-600">
                        <i className="fas fa-user-tie mr-2 text-cyan-500"></i>
                        Managers
                      </span>
                      <span className="font-semibold">{stats.userStats?.managers ?? 0}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center text-sm text-gray-600">
                        <i className="fas fa-user-graduate mr-2 text-indigo-500"></i>
                        Testeurs
                      </span>
                      <span className="font-semibold">{stats.userStats?.testers ?? 0}</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Utilisateurs actifs</span>
                      <span className="font-semibold text-green-600">{stats.userStats?.activeUsers ?? 0}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm mt-1">
                      <span className="text-gray-600">Utilisateurs inactifs</span>
                      <span className="font-semibold text-gray-500">{stats.userStats?.inactiveUsers ?? 0}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Executions Stats */}
              {exec && (
                <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                      <i className="fas fa-check-circle mr-2 text-green-600"></i>
                      Exécutions de tests
                    </h3>
                  </div>
                  <div className="p-6">
                    <div className="text-center mb-4">
                      <div className="text-2xl font-bold text-gray-900">{exec.successRate}%</div>
                      <div className="text-xs text-gray-500">Taux de réussite</div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center text-gray-600">
                          <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                          Réussies
                        </span>
                        <span className="font-semibold">{exec.passedExecutions}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center text-gray-600">
                          <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
                          Échouées
                        </span>
                        <span className="font-semibold">{exec.failedExecutions}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center text-gray-600">
                          <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                          Bloquées
                        </span>
                        <span className="font-semibold">{exec.blockedExecutions}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="flex items-center text-gray-600">
                          <div className="w-3 h-3 bg-gray-400 rounded-full mr-2"></div>
                          Ignorées
                        </span>
                        <span className="font-semibold">{exec.skippedExecutions}</span>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-gray-200 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Aujourd'hui</span>
                        <span className="font-semibold">{exec.executionsToday}</span>
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-gray-600">Cette semaine</span>
                        <span className="font-semibold">{exec.executionsThisWeek}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Bugs by Priority */}
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-bug mr-2 text-red-600"></i>
                    Bugs par priorité
                  </h3>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    {Object.entries(stats.bugsByPriority ?? {}).map(([priority, count]) => (
                      <div key={priority} className="flex justify-between items-center">
                        <span className="flex items-center text-sm text-gray-600">
                          <div className={`w-3 h-3 rounded-full mr-2 ${
                            priority === 'urgent' ? 'bg-red-500' :
                            priority === 'high' ? 'bg-orange-500' :
                            priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}></div>
                          {priority.charAt(0).toUpperCase() + priority.slice(1)}
                        </span>
                        <span className="font-semibold">{count}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Nouveaux ce mois</span>
                      <span className="font-semibold text-red-600">{stats.bugStats?.newBugsThisMonth ?? 0}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm mt-1">
                      <span className="text-gray-600">Résolus ce mois</span>
                      <span className="font-semibold text-green-600">{stats.bugStats?.resolvedBugsThisMonth ?? 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Activity & Recent Projects */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Recent Activity */}
            {stats?.recentActivity && stats.recentActivity.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-clock mr-2 text-purple-600"></i>
                    Activité récente
                  </h3>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    {stats.recentActivity.map((activity, i) => (
                      <div key={i} className="flex items-start space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          activity.color === 'green' ? 'bg-green-100 text-green-600' :
                          activity.color === 'blue' ? 'bg-blue-100 text-blue-600' :
                          activity.color === 'purple' ? 'bg-purple-100 text-purple-600' :
                          activity.color === 'red' ? 'bg-red-100 text-red-600' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          <i className={`fas fa-${activity.icon} text-xs`}></i>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900">{activity.message}</p>
                          <p className="text-xs text-gray-500">{formatRelativeTime(activity.date)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Recent Projects */}
            {stats?.recentProjects && stats.recentProjects.length > 0 && (
              <div className="bg-white rounded-xl shadow-lg border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <i className="fas fa-folder mr-2 text-blue-600"></i>
                    Projets récents
                  </h3>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    {stats.recentProjects.map((project) => (
                      <div key={project.id} className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium text-gray-900 text-sm">{project.name}</h4>
                          <p className="text-xs text-gray-500">
                            Par {project.creator} • {formatRelativeTime(project.createdAt)}
                          </p>
                          <div className="flex space-x-4 text-xs text-gray-500 mt-1">
                            <span>{project.scenariosCount} scénarios</span>
                            <span>{project.campaignsCount} campagnes</span>
                          </div>
                        </div>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          project.status === 'active' ? 'bg-green-100 text-green-800' :
                          project.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {project.status.charAt(0).toUpperCase() + project.status.slice(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Active Campaigns */}
          {stats?.activeCampaigns && stats.activeCampaigns.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 mb-6">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <i className="fas fa-play-circle mr-2 text-green-600"></i>
                  Campagnes en cours
                </h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stats.activeCampaigns.map((campaign) => (
                    <div key={campaign.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                      <h4 className="font-medium text-gray-900 mb-2">{campaign.name}</h4>
                      <p className="text-sm text-gray-600 mb-3">{campaign.projectName}</p>
                      
                      <div className="mb-3">
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Progression</span>
                          <span>{campaign.completionRate}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${campaign.completionRate}%` }}></div>
                        </div>
                      </div>
                      
                      <div className="text-xs text-gray-500">
                        <p>{campaign.executedTestCases}/{campaign.totalTestCases} cas de test</p>
                        <p className="mt-1">Fin prévue: {campaign.endDate ? formatDate(campaign.endDate) : "N/A"}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
    </LaravelPageShell>
  )
}
