import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { campaignsApi, managerApi, projectsApi, scenariosApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { Project, TestCampaign, TestScenario, User } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function ProjectDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects, canDeleteProjects, isAdmin } = usePermissions()
  const [project, setProject] = useState<Project | null>(null)
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [campaigns, setCampaigns] = useState<TestCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)

  function reload() {
    const projectId = Number(id)
    return Promise.all([
      projectsApi.get(projectId).then(setProject),
      scenariosApi.byProject(projectId).then(setScenarios),
      campaignsApi.byProject(projectId).then(setCampaigns)
    ])
  }

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [id])

  async function handleDelete() {
    try {
      await projectsApi.remove(Number(id))
      navigate(`${base}/projects`)
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  if (loading) {
    return <LaravelPageShell><div className="p-12 text-center text-gray-500"><i className="fas fa-spinner fa-spin text-3xl mb-3 block"></i>Chargement...</div></LaravelPageShell>
  }
  if (!project) return <LaravelPageShell><p>Projet introuvable</p></LaravelPageShell>

  const isCreatorOrAdmin = isAdmin || project.createdBy === null || true // Simplify for now

  return (
    <LaravelPageShell>
      <div className="max-w-7xl mx-auto">
        {/* En-tête avec actions */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2 m-0">{project.name}</h1>
              {project.description && (
                <p className="text-lg text-gray-600 m-0">{project.description}</p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {isCreatorOrAdmin && (
                <Link
                  to={`${base}/projects/${id}/edit`}
                  className="flex items-center px-4 py-2 bg-blue-700 border border-blue-800 rounded-lg shadow-sm text-sm font-medium text-white hover:bg-blue-600 transition-colors no-underline"
                >
                  <i className="fas fa-edit mr-2" /> Modifier
                </Link>
              )}
              <Link
                to={`${base}/projects`}
                className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors no-underline"
              >
                <i className="fas fa-arrow-left mr-2" /> Retour
              </Link>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(true)}
                  className="flex items-center px-4 py-2 bg-red-600 border border-red-800 rounded-lg shadow-sm text-sm font-medium text-white hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <i className="fas fa-trash mr-2" /> Supprimer
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Métriques rapides */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-project-diagram text-blue-600 text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-500 m-0">Statut</p>
                <div className="flex items-center mt-1">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    project.status === 'active' ? 'bg-green-100 text-green-800' :
                    project.status === 'inactive' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                  }`}>
                    <div className={`w-1.5 h-1.5 rounded-full mr-1 ${
                      project.status === 'active' ? 'bg-green-400' :
                      project.status === 'inactive' ? 'bg-yellow-400' : 'bg-gray-400'
                    }`}></div>
                    {project.status === 'active' ? 'Actif' :
                     project.status === 'inactive' ? 'Inactif' : 'Archivé'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-users text-green-600 text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-500 m-0">Testeurs</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{project.testers?.length || 0}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-list-check text-purple-600 text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-500 m-0">Scénarios</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{scenarios.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <i className="fas fa-rocket text-orange-600 text-xl" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-500 m-0">Campagnes</p>
                <p className="text-2xl font-bold text-gray-900 m-0">{campaigns.length}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Colonne principale */}
          <div className="lg:col-span-2 space-y-8">
            {/* Informations du projet */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
              <div className="px-6 py-5 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                  <i className="fas fa-info-circle mr-2 text-gray-500" />
                  Informations du projet
                </h3>
              </div>
              <div className="px-6 py-6">
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 m-0">
                  <div>
                    <dt className="text-sm font-medium text-gray-500 mb-1">Responsable</dt>
                    <dd className="text-sm text-gray-900 flex items-center m-0">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mr-3">
                        <span className="text-white text-xs font-semibold">
                          {project.manager?.name ? project.manager.name.charAt(0).toUpperCase() : 'M'}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium m-0">{project.manager?.name || 'Manager Inconnu'}</p>
                        <p className="text-xs text-gray-500 m-0">{project.manager?.email || '—'}</p>
                      </div>
                    </dd>
                  </div>

                  {project.version && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 mb-1">Version</dt>
                      <dd className="text-sm text-gray-900 m-0">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <i className="fas fa-tag mr-1" /> {project.version}
                        </span>
                      </dd>
                    </div>
                  )}

                  {project.startDate && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 mb-1">Date de début</dt>
                      <dd className="text-sm text-gray-900 m-0">
                        <i className="fas fa-calendar-alt mr-2 text-gray-400" />
                        {new Date(project.startDate).toLocaleDateString('fr-FR')}
                      </dd>
                    </div>
                  )}

                  {project.endDate && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 mb-1">Date de fin</dt>
                      <dd className="text-sm text-gray-900 m-0">
                        <i className="fas fa-calendar-alt mr-2 text-gray-400" />
                        {new Date(project.endDate).toLocaleDateString('fr-FR')}
                      </dd>
                    </div>
                  )}

                  <div>
                    <dt className="text-sm font-medium text-gray-500 mb-1">Créé le</dt>
                    <dd className="text-sm text-gray-900 m-0">
                      <i className="fas fa-clock mr-2 text-gray-400" />
                      {project.createdAt ? new Date(project.createdAt).toLocaleDateString('fr-FR') : '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-sm font-medium text-gray-500 mb-1">Modifié le</dt>
                    <dd className="text-sm text-gray-900 m-0">
                      <i className="fas fa-edit mr-2 text-gray-400" />
                      {project.updatedAt ? new Date(project.updatedAt).toLocaleDateString('fr-FR') : '—'}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Modules */}
            {project.modules && project.modules.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-5 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-cubes mr-2 text-gray-500" />
                    Modules ({project.modules.length})
                  </h3>
                </div>
                <div className="px-6 py-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {project.modules.map(module => (
                      <div key={module.id} className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200 hover:shadow-md transition-shadow">
                        <div className="flex items-center">
                          <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                          <span className="text-sm font-medium text-gray-900">{module.name}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Scénarios de test */}
            {scenarios.length > 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-list-check mr-2 text-gray-500" />
                    Scénarios de test ({scenarios.length})
                  </h3>
                  {(isAdmin || canManageProjects) && (
                    <Link
                      to={`${base}/scenarios/create?projectId=${project.id}`}
                      className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors no-underline"
                    >
                      <i className="fas fa-plus mr-1" /> Nouveau
                    </Link>
                  )}
                </div>
                <div className="divide-y divide-gray-200">
                  {scenarios.slice(0, 5).map(scenario => (
                    <Link
                      key={scenario.id}
                      to={`${base}/scenarios/${scenario.id}`}
                      className="block px-6 py-4 hover:bg-gray-50 transition-colors no-underline"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center mb-2">
                            <h4 className="text-sm font-medium text-gray-900 m-0">{scenario.title}</h4>
                            <div className="ml-2">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                <i className="fas fa-vial mr-1" /> Test
                              </span>
                            </div>
                          </div>
                          {scenario.description && (
                            <p className="text-sm text-gray-500 m-0">{scenario.description.length > 100 ? scenario.description.substring(0, 100) + '...' : scenario.description}</p>
                          )}
                          <div className="flex items-center mt-2 text-xs text-gray-400">
                            <i className="fas fa-clock mr-1" />
                            {scenario.createdAt ? new Date(scenario.createdAt).toLocaleDateString('fr-FR') : '—'}
                          </div>
                        </div>
                        <div className="ml-4">
                          <i className="fas fa-chevron-right text-gray-400" />
                        </div>
                      </div>
                    </Link>
                  ))}
                  
                  {scenarios.length > 5 && (
                    <div className="px-6 py-4 bg-gray-50 text-center">
                      <Link
                        to={`${base}/scenarios?projectId=${project.id}`}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium no-underline"
                      >
                        Voir tous les {scenarios.length} scénarios <i className="fas fa-arrow-right ml-1" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-12 text-center">
                  <i className="fas fa-list-check text-gray-300 text-4xl mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2 m-0">Aucun scénario de test</h3>
                  <p className="text-gray-500 mb-6 m-0">Commencez par créer votre premier scénario de test.</p>
                  {(isAdmin || canManageProjects) && (
                    <Link
                      to={`${base}/scenarios/create?projectId=${project.id}`}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors no-underline"
                    >
                      <i className="fas fa-plus mr-2" /> Créer un scénario
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Équipe */}
            {project.testers && project.testers.length > 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-5 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-users mr-2 text-gray-500" />
                    Équipe ({project.testers.length})
                  </h3>
                </div>
                <div className="px-6 py-6">
                  <div className="space-y-4">
                    {project.testers.map(tester => (
                      <div key={tester.id} className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-white text-sm font-semibold">
                            {tester.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate m-0">{tester.name}</p>
                          <p className="text-xs text-gray-500 truncate m-0">{tester.email}</p>
                        </div>
                        <div className="flex-shrink-0">
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <i className="fas fa-circle text-green-400 mr-1" style={{ fontSize: '6px' }} />
                            Actif
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-8 text-center">
                  <i className="fas fa-user-plus text-gray-300 text-3xl mb-3" />
                  <h3 className="text-sm font-medium text-gray-900 mb-2 m-0">Aucun testeur assigné</h3>
                  <p className="text-xs text-gray-500 m-0">Assignez des testeurs à ce projet.</p>
                </div>
              </div>
            )}

            {/* Campagnes récentes */}
            {campaigns.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-5 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-rocket mr-2 text-gray-500" />
                    Campagnes récentes
                  </h3>
                </div>
                <div className="divide-y divide-gray-200">
                  {campaigns.slice(0, 3).map(campaign => (
                    <div key={campaign.id} className="px-6 py-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-900 truncate m-0">{campaign.name}</h4>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ml-2 ${
                          campaign.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                          campaign.status === 'RUNNING' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {campaign.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 flex items-center m-0">
                        <i className="fas fa-clock mr-1" />
                        {campaign.createdAt ? new Date(campaign.createdAt).toLocaleDateString('fr-FR') : '—'}
                      </p>
                    </div>
                  ))}
                  
                  {campaigns.length > 3 && (
                    <div className="px-6 py-3 bg-gray-50 text-center">
                      <Link
                        to={`${base}/campaigns?projectId=${project.id}`}
                        className="text-xs text-blue-600 hover:text-blue-800 font-medium no-underline"
                      >
                        Voir toutes les campagnes
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Actions rapides */}
            {(isAdmin || canManageProjects) && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="px-6 py-5 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 m-0">Actions rapides</h3>
                </div>
                <div className="px-6 py-6">
                  <div className="space-y-3">
                    <Link
                      to={`${base}/scenarios/create?projectId=${project.id}`}
                      className="w-full inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors no-underline"
                    >
                      <i className="fas fa-plus mr-2" /> Nouveau scénario
                    </Link>
                    <Link
                      to={`${base}/campaigns/create?projectId=${project.id}`}
                      className="w-full inline-flex items-center justify-center px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors no-underline"
                    >
                      <i className="fas fa-rocket mr-2" /> Nouvelle campagne
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Confirmer la suppression"
        message={<>Êtes-vous sûr de vouloir supprimer le projet <strong>{project.name}</strong> ?</>}
        warningText="Cette action est irréversible et supprimera également tous les scénarios, cas de test et campagnes associés."
        confirmText="Supprimer définitivement"
        onConfirm={handleDelete}
        onClose={() => setDeleteModalOpen(false)}
      />
    </LaravelPageShell>
  )
}
