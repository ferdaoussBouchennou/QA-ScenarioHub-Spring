import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { managerApi, projectsApi } from '../../api/services'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { getErrorMessage } from '../../utils/errors'
import type { User } from '../../types/api'

interface ProjectSummary {
  id: number
  name: string
  status: string
}

export function ManagerTesterShowPage() {
  const { id } = useParams()
  const [tester, setTester] = useState<User | null>(null)
  const [assignedProjects, setAssignedProjects] = useState<ProjectSummary[]>([])
  const [availableProjects, setAvailableProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [assigning, setAssigning] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')
  const [showAssignForm, setShowAssignForm] = useState(false)

  function reload() {
    return managerApi.testers.get(Number(id)).then((d) => {
      setTester(d.tester)
      setAssignedProjects((d.assignedProjects ?? []) as ProjectSummary[])
      setAvailableProjects((d.availableProjects ?? []) as ProjectSummary[])
    })
  }

  useEffect(() => {
    reload().catch(() => setTester(null)).finally(() => setLoading(false))
  }, [id])

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProjectId) return
    setAssigning(true)
    try {
      await projectsApi.addTester(Number(selectedProjectId), Number(id))
      setSelectedProjectId('')
      setShowAssignForm(false)
      await reload()
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setAssigning(false)
    }
  }

  async function handleUnassign(projectId: number, projectName: string) {
    if (!confirm(`Retirer ce testeur du projet "${projectName}" ?`)) return
    try {
      await projectsApi.removeTester(projectId, Number(id))
      await reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function handleDirectAssign(projectId: number, projectName: string) {
    if (!confirm(`Assigner ce testeur au projet "${projectName}" ?`)) return
    try {
      await projectsApi.addTester(projectId, Number(id))
      await reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  if (loading) return <LoadingSpinner />
  if (!tester) return <p>Testeur introuvable</p>

  const initials = tester.name.split(' ').map((n) => n.charAt(0).toUpperCase()).slice(0, 2).join('')

  return (
    <LaravelPageShell>
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-700 to-indigo-600 rounded-xl px-6 py-8 text-white mb-6 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Link
              to="/manager/testers"
              className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-all no-underline"
            >
              <i className="fas fa-arrow-left" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2 mb-1">
                <i className="fas fa-user-graduate" /> Profil du Testeur
              </h1>
              <p className="text-purple-100 text-sm">Détails et gestion des assignations</p>
            </div>
          </div>
          <Link
            to="/manager/testers"
            className="bg-white/20 hover:bg-white/30 text-white font-medium px-4 py-2 rounded-xl transition-all no-underline text-sm"
          >
            <i className="fas fa-list mr-2" /> Liste des testeurs
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Profile + Assigned Projects */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile card */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-user-circle text-purple-600" /> Informations personnelles
              </h3>
            </div>
            <div className="p-6">
              {/* Avatar */}
              <div className="text-center mb-6">
                <div className="w-24 h-24 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-semibold text-3xl">{initials}</span>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-1">{tester.name}</h3>
                <p className="text-gray-600 mb-4">{tester.email}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                    <i className="fas fa-user-graduate mr-1" /> Testeur Junior
                  </span>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${tester.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    <i className="fas fa-circle mr-1 text-xs" /> {tester.isActive ? 'Actif' : 'Inactif'}
                  </span>
                </div>
              </div>
              {/* Details grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-hashtag mr-1" /> ID Testeur
                  </label>
                  <p className="text-sm font-medium text-gray-900">#{tester.id}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    <i className="fas fa-envelope mr-1" /> Contact
                  </label>
                  <a href={`mailto:${tester.email}`} className="text-sm font-medium text-purple-600">
                    {tester.email}
                  </a>
                </div>
                {tester.createdAt && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <label className="block text-xs font-medium text-gray-500 mb-1">
                      <i className="fas fa-calendar-plus mr-1" /> Rejoint le
                    </label>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(tester.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Assigned projects */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-project-diagram text-purple-600" /> Projets assignés ({assignedProjects.length})
              </h3>
            </div>
            {assignedProjects.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-project-diagram text-2xl text-gray-400" />
                </div>
                <h4 className="text-lg font-semibold text-gray-800 mb-2">Aucun projet assigné</h4>
                <p className="text-gray-600">Ce testeur n'est assigné à aucun projet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {assignedProjects.map((project) => (
                  <div key={project.id} className="p-6 hover:bg-gray-50 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="text-lg font-semibold text-gray-800">{project.name}</h4>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                            project.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                            project.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {project.status === 'active' ? 'Actif' : project.status === 'completed' ? 'Terminé' : project.status}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnassign(project.id, project.name)}
                        className="bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded-lg transition-all flex items-center text-sm font-medium border-0 cursor-pointer"
                      >
                        <i className="fas fa-minus mr-1" /> Retirer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
          {/* Quick actions */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-bolt text-purple-600" /> Actions rapides
              </h3>
            </div>
            <div className="p-6 space-y-3">
              {availableProjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAssignForm(!showAssignForm)}
                  className="w-full flex items-center justify-center px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-xl transition-all border-0 cursor-pointer"
                >
                  <i className="fas fa-plus mr-2" /> Assigner à un projet
                </button>
              )}
              {showAssignForm && (
                <form onSubmit={handleAssign} className="bg-gray-50 rounded-lg p-4 space-y-3">
                  <select
                    className="block w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    required
                  >
                    <option value="">-- Choisir un projet --</option>
                    {availableProjects.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAssignForm(false)}
                      className="flex-1 px-3 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm border-0 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={assigning}
                      className="flex-1 px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm border-0 cursor-pointer disabled:opacity-50"
                    >
                      {assigning ? 'En cours...' : 'Confirmer'}
                    </button>
                  </div>
                </form>
              )}
              <a
                href={`mailto:${tester.email}`}
                className="w-full flex items-center justify-center px-4 py-3 bg-blue-100 hover:bg-blue-200 text-blue-700 font-medium rounded-xl transition-all no-underline"
              >
                <i className="fas fa-envelope mr-2" /> Contacter par email
              </a>
            </div>
          </div>

          {/* Stats */}
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <i className="fas fa-chart-bar text-purple-600" /> Statistiques
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-500">Projets assignés</span>
                <span className="text-2xl font-bold text-purple-600">{assignedProjects.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-500">Projets disponibles</span>
                <span className="text-2xl font-bold text-emerald-600">{availableProjects.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-500">Statut</span>
                <span className={`text-sm font-medium ${tester.isActive ? 'text-emerald-600' : 'text-red-600'}`}>
                  {tester.isActive ? 'Actif' : 'Inactif'}
                </span>
              </div>
            </div>
          </div>

          {/* Available projects */}
          {availableProjects.length > 0 && (
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <i className="fas fa-plus-circle text-purple-600" /> Projets disponibles ({availableProjects.length})
                </h3>
              </div>
              <div className="divide-y divide-gray-200 max-h-80 overflow-y-auto">
                {availableProjects.map((project) => (
                  <div key={project.id} className="p-4 hover:bg-gray-50 transition-all">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-gray-800 truncate">{project.name}</h4>
                        <p className="text-xs text-gray-500 mt-1">Statut: {project.status}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDirectAssign(project.id, project.name)}
                        className="ml-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-2 py-1 rounded text-xs font-medium transition-all border-0 cursor-pointer"
                      >
                        <i className="fas fa-plus mr-1" /> Assigner
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </LaravelPageShell>
  )
}
