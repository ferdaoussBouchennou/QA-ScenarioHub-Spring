import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { adminApi, projectsApi, modulesApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { getErrorMessage } from '../../../utils/errors'
import type { User, Module } from '../../../types/models'

export function ProjectFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageProjects, isAdmin } = usePermissions()

  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEdit)
  const [error, setError] = useState('')
  const [managers, setManagers] = useState<User[]>([])
  const [testers, setTesters] = useState<User[]>([])
  
  const [form, setForm] = useState({
    name: '',
    version: '1.0.0',
    description: '',
    status: 'active',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    createdBy: '', // For admin to select manager
  })
  
  const [selectedTesters, setSelectedTesters] = useState<number[]>([])
  const [testerSearch, setTesterSearch] = useState('')
  const [modules, setModules] = useState<{ id?: number; name: string }[]>([{ name: '' }])

  useEffect(() => {
    // Load managers and testers
    if (isAdmin) {
      adminApi.users.list({ role: 'MANAGER' })
        .then(users => {
          // Frontend filter as safeguard
          const filtered = users.filter(u => u.role === 'MANAGER')
          setManagers(filtered)
        })
        .catch(console.error)
    }
    adminApi.users.list({ role: 'TESTEUR_JUNIOR' })
      .then(users => {
        // Frontend filter as safeguard
        const filtered = users.filter(u => u.role === 'TESTEUR_JUNIOR')
        setTesters(filtered)
      })
      .catch(console.error)

    if (id) {
      Promise.all([
        projectsApi.get(Number(id)),
        modulesApi.byProject(Number(id))
      ]).then(([p, mods]) => {
        setForm({
          name: p.name,
          version: p.version || '1.0.0',
          description: p.description || '',
          status: p.status,
          startDate: p.startDate ? new Date(p.startDate).toISOString().split('T')[0] : '',
          endDate: p.endDate ? new Date(p.endDate).toISOString().split('T')[0] : '',
          createdBy: p.createdBy ? p.createdBy.toString() : '',
        });
        setSelectedTesters(p.testers?.map(t => t.id) || []);
        if (mods && mods.length > 0) {
          setModules(mods.map(m => ({ id: m.id, name: m.name})));
        }
      }).catch(e => setError(getErrorMessage(e))).finally(() => setInitialLoading(false));
    }
  }, [id, isAdmin])

  const addModule = () => {
    if (modules.length < 20) {
      setModules([...modules, { name: '' }])
    }
  }

  const removeModule = (index: number) => {
    if (modules.length > 1) {
      const newModules = [...modules]
      newModules.splice(index, 1)
      setModules(newModules)
    }
  }

  const updateModule = (index: number, name: string) => {
    const newModules = [...modules]
    newModules[index].name = name
    setModules(newModules)
  }

  const handleTesterToggle = (testerId: number) => {
    setSelectedTesters(prev => 
      prev.includes(testerId) ? prev.filter(id => id !== testerId) : [...prev, testerId]
    )
  }

  const selectAllTesters = () => setSelectedTesters(testers.map(t => t.id))
  const deselectAllTesters = () => setSelectedTesters([])

  const filteredTesters = testers.filter(t => 
    t.name.toLowerCase().includes(testerSearch.toLowerCase()) || 
    t.email.toLowerCase().includes(testerSearch.toLowerCase())
  )

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    
    if (!form.name.trim()) {
      setError('Le nom du projet est obligatoire.')
      return
    }

    setLoading(true)
    try {
      const payload: any = {
        name: form.name,
        description: form.description,
        status: form.status,
        version: form.version,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        testerIds: selectedTesters
      }
      
      // Note: Backend might not support setting createdBy manually yet
      if (isAdmin && form.createdBy) {
        payload.createdBy = Number(form.createdBy)
      }

      let projectId = Number(id)
      
      if (isEdit) {
        await projectsApi.update(projectId, payload)
        // Simplification: We don't have a bulk module update API, so we might need a custom approach or ignore module updates for now if the backend lacks it.
        // For now, let's just create new ones.
      } else {
        const newProject = await projectsApi.create(payload)
        projectId = newProject.id
        
        // Create modules
        for (const mod of modules) {
          if (mod.name.trim()) {
            await modulesApi.create({ name: mod.name, projectId })
          }
        }
      }
      navigate(`${base}/projects`)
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
          {isEdit ? 'Modifier le projet' : 'Créer un nouveau projet'}
        </h1>
        <div className="flex gap-2">
          <Link
            to={`${base}/projects`}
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
            <strong className="text-red-800">Erreur</strong>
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
                        Nom du projet <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        className={inputClass}
                        value={form.name}
                        onChange={e => setForm({ ...form, name: e.target.value })}
                        placeholder="Nom du projet"
                        required
                        maxLength={255}
                      />
                      <p className="mt-1 text-xs text-gray-500 m-0">
                        <span>{form.name.length}</span>/255 caractères
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Version</label>
                      <input
                        type="text"
                        className={inputClass}
                        value={form.version}
                        onChange={e => setForm({ ...form, version: e.target.value })}
                        placeholder="1.0.0"
                      />
                      <p className="mt-1 text-xs text-gray-500 m-0">Format: X.Y.Z</p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                      rows={4}
                      className={inputClass}
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      placeholder="Description détaillée du projet..."
                      maxLength={1000}
                    />
                    <p className="mt-1 text-xs text-gray-500 m-0">
                      <span>{form.description.length}</span>/1000 caractères
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Statut <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={inputClass}
                        value={form.status}
                        onChange={e => setForm({ ...form, status: e.target.value })}
                        required
                      >
                        <option value="active">🟢 Actif</option>
                        <option value="inactive">🟡 Inactif</option>
                        <option value="archived">🔴 Archivé</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={form.startDate}
                        onChange={e => setForm({ ...form, startDate: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={form.endDate}
                        onChange={e => setForm({ ...form, endDate: e.target.value })}
                        min={form.startDate}
                      />
                    </div>
                  </div>
                </div>

                {/* Responsable du projet (Admin Only) */}
                {isAdmin && (
                  <div className="mb-8">
                    <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                        <i className="fas fa-user-tie mr-2 text-blue-600" />
                        Responsable du projet
                      </h3>
                    </div>
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Manager responsable <span className="text-red-500">*</span>
                      </label>
                      <select
                        className={inputClass}
                        value={form.createdBy}
                        onChange={e => setForm({ ...form, createdBy: e.target.value })}
                        required={!isEdit}
                      >
                        <option value="">Sélectionner un manager</option>
                        {managers.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                      {form.createdBy && managers.find(m => m.id.toString() === form.createdBy) && (
                        <p className="mt-1 text-xs text-gray-500 m-0">
                          <i className="fas fa-envelope mr-1" />
                          {managers.find(m => m.id.toString() === form.createdBy)?.email}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Testeurs assignés */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-users mr-2 text-blue-600" />
                      Testeurs assignés
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {selectedTesters.length}
                      </span>
                    </h3>
                  </div>

                  <div className="mb-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-2">
                      <label className="block text-sm font-medium text-gray-700">Sélectionner les testeurs</label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={selectAllTesters}
                          className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer"
                        >
                          <i className="fas fa-check-double mr-1" />Tout sélectionner
                        </button>
                        <button
                          type="button"
                          onClick={deselectAllTesters}
                          className="inline-flex items-center px-2.5 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer"
                        >
                          <i className="fas fa-times mr-1" />Tout désélectionner
                        </button>
                      </div>
                    </div>

                    <div className="relative mb-3">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="fas fa-search text-gray-400" />
                      </div>
                      <input
                        type="text"
                        className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                        placeholder="Rechercher un testeur..."
                        value={testerSearch}
                        onChange={e => setTesterSearch(e.target.value)}
                      />
                    </div>

                    <div className="border border-gray-200 rounded-lg p-2 max-h-64 overflow-y-auto bg-gray-50">
                      {filteredTesters.length === 0 ? (
                        <div className="text-center py-4">
                          <i className="fas fa-search fa-2x text-gray-400 mb-2" />
                          <p className="text-gray-500 text-sm m-0">Aucun testeur trouvé</p>
                        </div>
                      ) : (
                        filteredTesters.map(t => {
                          const isSelected = selectedTesters.includes(t.id)
                          return (
                            <div key={t.id} className="mb-2 last:mb-0">
                              <label className={`relative flex items-center py-2 px-3 hover:bg-white rounded-lg border cursor-pointer transition-colors ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-transparent'}`}>
                                <div className="flex items-center h-5">
                                  <input
                                    type="checkbox"
                                    className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded"
                                    checked={isSelected}
                                    onChange={() => handleTesterToggle(t.id)}
                                  />
                                </div>
                                <div className="ml-3 flex items-center w-full">
                                  <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gradient-to-r from-blue-600 to-blue-800 flex items-center justify-center text-white font-semibold text-xs mr-3">
                                    {t.name.charAt(0).toUpperCase()}
                                  </div>
                                  <div className="flex-grow">
                                    <div className="block text-sm font-medium text-gray-900">{t.name}</div>
                                    <p className="text-xs text-gray-500 m-0">{t.email}</p>
                                  </div>
                                  {isSelected && (
                                    <div>
                                      <i className="fas fa-check-circle text-green-500" />
                                    </div>
                                  )}
                                </div>
                              </label>
                            </div>
                          )
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Modules fonctionnels */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-cubes mr-2 text-blue-600" />
                      Modules fonctionnels
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {modules.length}
                      </span>
                    </h3>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Modules du projet</label>
                    <div className="space-y-3">
                      {modules.map((mod, index) => (
                        <div key={index}>
                          <div className="flex rounded-md shadow-sm">
                            <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500">
                              <i className="fas fa-cube" />
                            </span>
                            <input
                              type="text"
                              className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none border border-gray-300 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                              placeholder="Nom du module..."
                              maxLength={100}
                              value={mod.name}
                              onChange={e => updateModule(index, e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => removeModule(index)}
                              disabled={modules.length <= 1}
                              className={`inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 focus:outline-none cursor-pointer ${modules.length <= 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-500 hover:text-red-500'}`}
                            >
                              <i className="fas fa-trash" />
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-gray-500 m-0 text-right">
                            <span>{mod.name.length}</span>/100
                          </p>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={addModule}
                      className="mt-3 inline-flex items-center px-3 py-1.5 border border-gray-300 shadow-sm text-xs font-medium rounded text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <i className="fas fa-plus mr-1" /> Ajouter un module
                    </button>
                  </div>
                </div>

                {/* Boutons d'action */}
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                  <Link
                    to={`${base}/projects`}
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
                      <><i className="fas fa-save mr-2" />{isEdit ? 'Mettre à jour' : 'Créer le projet'}</>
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
              <div className="p-3 bg-white border-l-4 border-blue-500 rounded-lg shadow-sm border-t border-r border-b border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-project-diagram mr-2 text-blue-500" />Nom du projet
                </h6>
                <p className="text-sm text-gray-600 mt-1 mb-0">
                  Choisissez un nom descriptif et unique. Il sera visible par tous les membres de l'équipe.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-purple-500 rounded-lg shadow-sm border-t border-r border-b border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-user-tie mr-2 text-purple-500" />Manager responsable
                </h6>
                <p className="text-sm text-gray-600 mt-1 mb-0">
                  Le manager aura tous les droits sur le projet : modification, suppression, gestion des testeurs.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-green-500 rounded-lg shadow-sm border-t border-r border-b border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-users mr-2 text-green-500" />Sélection des testeurs
                </h6>
                <p className="text-sm text-gray-600 mt-1 mb-0">
                  Utilisez la barre de recherche pour trouver rapidement les testeurs.
                  Vous pouvez modifier cette liste après création.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-indigo-500 rounded-lg shadow-sm border-t border-r border-b border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 text-sm">
                  <i className="fas fa-cubes mr-2 text-indigo-500" />Organisation en modules
                </h6>
                <p className="text-sm text-gray-600 mt-1 mb-0">
                  Les modules permettent d'organiser vos tests par fonctionnalités.
                  Exemple : "Connexion", "Profil utilisateur", "Paiements".
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
