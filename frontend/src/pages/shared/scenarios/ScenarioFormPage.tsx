import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { modulesApi, projectsApi, scenariosApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { getErrorMessage } from '../../../utils/errors'
import type { Module } from '../../../types/models'

export function ScenarioFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isEdit = Boolean(id)
  const base = useBasePath()
  const navigate = useNavigate()
  const { isAdmin } = usePermissions()

  const [projects, setProjects] = useState<{ id: number; name: string }[]>([])
  const [modules, setModules] = useState<Module[]>([])
  
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEdit)
  const [error, setError] = useState('')
  
  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: searchParams.get('projectId') || '',
    moduleId: '',
  })

  useEffect(() => {
    projectsApi.list().then((list) => setProjects(list.map((p) => ({ id: p.id, name: p.name }))))
  }, [])

  useEffect(() => {
    if (form.projectId) {
      modulesApi.byProject(Number(form.projectId))
        .then(setModules)
        .catch(() => setModules([]))
    } else {
      setModules([])
    }
  }, [form.projectId])

  useEffect(() => {
    if (id) {
      scenariosApi.get(Number(id)).then((s) => {
        setForm({
          title: s.title,
          description: s.description || '',
          projectId: String(s.projectId),
          moduleId: s.moduleId ? String(s.moduleId) : '',
        })
      })
      .catch(e => setError(getErrorMessage(e)))
      .finally(() => setInitialLoading(false))
    }
  }, [id])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    
    if (!form.title.trim() || !form.projectId) {
      setError('Veuillez remplir les champs obligatoires (Titre et Projet).')
      return
    }

    setLoading(true)
    const body = {
      title: form.title,
      description: form.description,
      projectId: Number(form.projectId),
      moduleId: form.moduleId ? Number(form.moduleId) : null,
    }

    try {
      if (isEdit) {
        await scenariosApi.update(Number(id), body)
      } else {
        await scenariosApi.create(body)
      }
      navigate(`${base}/scenarios?projectId=${form.projectId}`)
    } catch (err) {
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  if (initialLoading) {
    return <LaravelPageShell><div className="p-6 text-center">Chargement...</div></LaravelPageShell>
  }

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"

  return (
    <LaravelPageShell>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start mb-5 gap-4">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center m-0">
          <i className={`fas ${isEdit ? 'fa-edit' : 'fa-plus-circle'} mr-3 text-blue-800`} />
          {isEdit ? 'Modifier le scénario' : 'Créer un nouveau scénario'}
        </h1>
        <div className="flex gap-2">
          <Link
            to={`${base}/scenarios${form.projectId ? `?projectId=${form.projectId}` : ''}`}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
          >
            <i className="fas fa-arrow-left mr-2" />
            Retour à la liste
          </Link>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg">
          <div className="flex items-center mb-2">
            <i className="fas fa-exclamation-triangle text-red-500 mr-2" />
            <strong className="text-red-800">Erreur de validation</strong>
          </div>
          <p className="text-sm text-red-700 m-0">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Formulaire principal */}
        <div className="lg:w-2/3">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6">
              <form onSubmit={handleSubmit} noValidate>
                
                {/* Informations générales */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-info-circle mr-2 text-blue-600" />
                      Informations générales
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Projet <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={`${inputClass} ${error && !form.projectId ? 'border-red-500' : ''}`}
                        value={form.projectId}
                        onChange={(e) => setForm({ ...form, projectId: e.target.value, moduleId: '' })}
                        required
                        disabled={isEdit}
                      >
                        <option value="">Sélectionner un projet</option>
                        {projects.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Module fonctionnel
                      </label>
                      <select
                        className={inputClass}
                        value={form.moduleId}
                        onChange={(e) => setForm({ ...form, moduleId: e.target.value })}
                        disabled={!form.projectId}
                      >
                        <option value="">Sélectionner un module</option>
                        {modules.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs text-gray-500 m-0">
                        {!form.projectId ? (
                          <><i className="fas fa-info-circle mr-1" />Sélectionnez d'abord un projet</>
                        ) : modules.length === 0 ? (
                          <><i className="fas fa-exclamation-triangle text-yellow-500 mr-1" />Ce projet n'a pas de modules</>
                        ) : (
                          <><i className="fas fa-check-circle text-green-500 mr-1" />{modules.length} module(s) disponible(s)</>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Titre du scénario <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className={`${inputClass} ${error && !form.title ? 'border-red-500' : ''}`}
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="Titre du scénario"
                      required
                      maxLength={255}
                    />
                    <p className="mt-1 text-xs text-gray-500 m-0">Exemple: "Connexion utilisateur avec email valide"</p>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                      rows={4}
                      className={inputClass}
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Description détaillée du scénario..."
                      maxLength={1000}
                    />
                    <p className="mt-1 text-xs text-gray-500 m-0">Décrivez l'objectif et le contexte du scénario de test</p>
                  </div>
                </div>

                {/* Information administrateur */}
                {isAdmin && !isEdit && (
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6 rounded-lg">
                    <div className="flex items-center">
                      <i className="fas fa-info-circle text-blue-500 mr-2" />
                      <strong className="text-blue-800">Information :</strong>
                    </div>
                    <p className="text-sm text-blue-700 mt-1 m-0">
                      En tant qu'administrateur, ce scénario sera automatiquement marqué comme <strong>validé</strong> après création.
                    </p>
                  </div>
                )}

                {/* Boutons d'action */}
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                  <Link
                    to={`${base}/scenarios${form.projectId ? `?projectId=${form.projectId}` : ''}`}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 no-underline"
                  >
                    <i className="fas fa-times mr-2" />Annuler
                  </Link>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer disabled:opacity-70 flex items-center"
                  >
                    {loading ? (
                      <><i className="fas fa-spinner fa-spin mr-2" />Enregistrement...</>
                    ) : (
                      <><i className="fas fa-save mr-2" />{isEdit ? 'Mettre à jour' : 'Créer le scénario'}</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Aide et conseils */}
        <div className="lg:w-1/3">
          <div className="bg-white rounded-xl shadow border border-gray-200 p-6 sticky top-[80px]">
            <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center m-0">
              <i className="fas fa-lightbulb mr-2 text-yellow-500" />
              Conseils & Aide
            </h5>
            <div className="space-y-4">
              <div className="p-3 bg-white border-l-4 border-blue-500 rounded-lg shadow-sm">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-project-diagram mr-2 text-blue-500" />Projet
                </h6>
                <p className="text-sm text-gray-600 mt-1 m-0">
                  Sélectionnez le projet auquel ce scénario de test appartient. La liste des modules se mettra à jour automatiquement.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-purple-500 rounded-lg shadow-sm">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-cube mr-2 text-purple-500" />Module
                </h6>
                <p className="text-sm text-gray-600 mt-1 m-0">
                  Choisissez le module fonctionnel spécifique concerné par ce scénario. Optionnel mais recommandé.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-green-500 rounded-lg shadow-sm">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-heading mr-2 text-green-500" />Titre du scénario
                </h6>
                <p className="text-sm text-gray-600 mt-1 m-0">
                  Utilisez un titre clair et descriptif. Exemple: "Connexion utilisateur avec email valide".
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-indigo-500 rounded-lg shadow-sm">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-clipboard-list mr-2 text-indigo-500" />Description
                </h6>
                <p className="text-sm text-gray-600 mt-1 m-0">
                  Décrivez en détail l'objectif du scénario et le contexte d'utilisation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
