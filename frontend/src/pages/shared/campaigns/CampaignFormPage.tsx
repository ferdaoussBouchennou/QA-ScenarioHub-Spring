import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { campaignsApi, projectsApi, testCasesApi, managerApi, scenariosApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import { useFlash } from '../../../context/FlashContext'
import type { TestCase, TestScenario, User } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'

export function CampaignFormPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const isEdit = Boolean(id)
  const base = useBasePath()
  const navigate = useNavigate()
  const { canManageCampaigns } = usePermissions()
  const { flash } = useFlash()

  if (!canManageCampaigns) return <Navigate to={`${base}/campaigns`} replace />

  const [projects, setProjects] = useState<any[]>([])
  const [scenarios, setScenarios] = useState<TestScenario[]>([])
  const [testCases, setTestCases] = useState<TestCase[]>([])
  const [testers, setTesters] = useState<User[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(isEdit)

  // Collapse state for scenarios
  const [collapsedScenarios, setCollapsedScenarios] = useState<Record<number, boolean>>({})

  const [form, setForm] = useState({
    name: '',
    description: '',
    projectId: searchParams.get('projectId') || '',
    startDate: '',
    endDate: '',
    testCaseIds: [] as number[],
    testCaseAssignments: {} as Record<number, number[]>, // testCaseId -> array of testerIds
  })

  // Global assignment state
  const [globalAssignTester, setGlobalAssignTester] = useState<string>('')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    projectsApi.list().then(list => setProjects(list))
  }, [])

  useEffect(() => {
    if (id) {
      Promise.all([
        campaignsApi.get(Number(id)),
        campaignsApi.assignments(Number(id)),
      ]).then(([campaign, assignments]) => {
        const testCaseAssignments: Record<number, number[]> = {}
        assignments.forEach(assignment => {
          if (!testCaseAssignments[assignment.testCaseId]) {
            testCaseAssignments[assignment.testCaseId] = []
          }
          if (!testCaseAssignments[assignment.testCaseId].includes(assignment.userId)) {
            testCaseAssignments[assignment.testCaseId].push(assignment.userId)
          }
        })
        setForm({
          name: campaign.name,
          description: campaign.description || '',
          projectId: String(campaign.projectId),
          startDate: campaign.startDate ? campaign.startDate.split('T')[0] : '',
          endDate: campaign.endDate ? campaign.endDate.split('T')[0] : '',
          testCaseIds: campaign.testCaseIds || [],
          testCaseAssignments,
        })
      })
      .catch(e => setError(getErrorMessage(e)))
      .finally(() => setInitialLoading(false))
    }
  }, [id])

  useEffect(() => {
    if (form.projectId) {
      const pid = Number(form.projectId)
      Promise.all([
        scenariosApi.byProject(pid),
        testCasesApi.list({ projectId: pid }),
        managerApi.testers.list(pid),
      ]).then(([sList, tList, testerList]) => {
        setScenarios(sList)
        setTestCases(tList)
        setTesters(testerList)
      }).catch(err => {
        console.error(err)
        setScenarios([])
        setTestCases([])
        setTesters([])
      })
    } else {
      setScenarios([])
      setTestCases([])
      setTesters([])
    }
  }, [form.projectId])

  const handleTestCaseToggle = (testCaseId: number) => {
    setForm(prev => {
      const isSelected = prev.testCaseIds.includes(testCaseId)
      let newIds
      if (isSelected) {
        newIds = prev.testCaseIds.filter(id => id !== testCaseId)
      } else {
        newIds = [...prev.testCaseIds, testCaseId]
      }
      return { ...prev, testCaseIds: newIds }
    })
  }

  const handleTesterAssignmentToggle = (testCaseId: number, testerId: number) => {
    setForm(prev => {
      const assignments = { ...prev.testCaseAssignments }
      if (!assignments[testCaseId]) assignments[testCaseId] = []
      
      const isAssigned = assignments[testCaseId].includes(testerId)
      if (isAssigned) {
        assignments[testCaseId] = assignments[testCaseId].filter(id => id !== testerId)
      } else {
        assignments[testCaseId] = [...assignments[testCaseId], testerId]
      }
      
      // Implicitly check the test case if it's not checked and a tester is assigned
      let newTestCaseIds = [...prev.testCaseIds]
      if (!isAssigned && !newTestCaseIds.includes(testCaseId)) {
        newTestCaseIds.push(testCaseId)
      }
      
      return { ...prev, testCaseAssignments: assignments, testCaseIds: newTestCaseIds }
    })
  }

  const selectAll = () => {
    setForm(prev => ({
      ...prev,
      testCaseIds: testCases.map(t => t.id)
    }))
  }

  const deselectAll = () => {
    setForm(prev => ({
      ...prev,
      testCaseIds: []
    }))
  }

  const assignAllTo = () => {
    if (!globalAssignTester) return
    const testerId = Number(globalAssignTester)
    
    setForm(prev => {
      const assignments = { ...prev.testCaseAssignments }
      let newTestCaseIds = [...prev.testCaseIds]
      
      testCases.forEach(tc => {
        if (!assignments[tc.id]) assignments[tc.id] = []
        if (!assignments[tc.id].includes(testerId)) {
          assignments[tc.id].push(testerId)
        }
        if (!newTestCaseIds.includes(tc.id)) {
          newTestCaseIds.push(tc.id)
        }
      })
      
      return { ...prev, testCaseAssignments: assignments, testCaseIds: newTestCaseIds }
    })
  }

  const toggleScenario = (scenarioId: number) => {
    setCollapsedScenarios(prev => ({ ...prev, [scenarioId]: !prev[scenarioId] }))
  }

  const getFilteredScenarios = () => {
    if (!searchQuery) return scenarios
    const query = searchQuery.toLowerCase()
    
    // Check if scenario title or any of its test cases match
    return scenarios.filter(scenario => {
      const matchTitle = scenario.title.toLowerCase().includes(query)
      const scenarioCases = testCases.filter(t => t.testScenarioId === scenario.id)
      const matchCases = scenarioCases.some(tc => tc.title.toLowerCase().includes(query))
      return matchTitle || matchCases
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    
    if (!form.name.trim() || !form.projectId) {
      setError('Veuillez remplir les champs obligatoires.')
      window.scrollTo(0, 0)
      return
    }

    if (form.testCaseIds.length === 0) {
      setError('Veuillez sélectionner au moins un cas de test.')
      window.scrollTo(0, 0)
      return
    }

    setLoading(true)
    try {
      const body = {
        name: form.name,
        description: form.description,
        projectId: Number(form.projectId),
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        testCaseIds: form.testCaseIds,
        testCaseAssignments: form.testCaseAssignments,
      }
      if (isEdit) {
        await campaignsApi.update(Number(id), body)
        flash('success', 'Campagne mise à jour avec succès')
      } else {
        await campaignsApi.create(body)
        flash('success', 'Campagne créée avec succès')
      }
      navigate(`${base}/campaigns?projectId=${form.projectId}`)
    } catch (err) {
      setError(getErrorMessage(err))
      setLoading(false)
      window.scrollTo(0, 0)
    }
  }

  if (initialLoading) {
    return <LaravelPageShell><div className="p-12 text-center text-gray-500"><i className="fas fa-spinner fa-spin text-3xl mb-3 block" />Chargement...</div></LaravelPageShell>
  }

  const inputClass = "block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"

  // Workload calculations
  const totalAssignments = Object.values(form.testCaseAssignments).reduce((sum, arr) => sum + arr.length, 0)
  const workload: Record<string, number> = {}
  let uniqueTestersCount = 0

  testers.forEach(t => {
    let count = 0
    form.testCaseIds.forEach(tcId => {
      if (form.testCaseAssignments[tcId] && form.testCaseAssignments[tcId].includes(t.id)) {
        count++
      }
    })
    if (count > 0) {
      workload[t.name] = count
      uniqueTestersCount++
    }
  })

  const estimatedHours = form.testCaseIds.length * 0.5
  const estimatedDays = Math.ceil(estimatedHours / 8)
  const distributedDays = uniqueTestersCount > 0 ? Math.ceil(estimatedHours / (8 * uniqueTestersCount)) : 0

  const filteredScenarios = getFilteredScenarios()
  const selectedProject = projects.find(p => p.id === Number(form.projectId))

  return (
    <LaravelPageShell>
      <div className="max-w-7xl mx-auto">
        {/* En-tête */}
        <div className="flex flex-col sm:flex-row justify-between items-start mb-6 gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center mb-2 m-0">
              <i className={`fas ${isEdit ? 'fa-edit' : 'fa-plus-circle'} mr-2 text-blue-800`} />
              {isEdit ? 'Modifier la Campagne' : 'Créer une Campagne de Test'}
            </h1>
            <p className="text-gray-600 m-0">Configurez et lancez une {isEdit ? '' : 'nouvelle'} campagne de test pour votre projet.</p>
          </div>
          <Link
            to={`${base}/campaigns${form.projectId ? `?projectId=${form.projectId}` : ''}`}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
          >
            <i className="fas fa-arrow-left mr-2" /> Retour à la liste
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg">
            <div className="flex items-center">
              <i className="fas fa-exclamation-triangle text-red-500 mr-2" />
              <strong className="text-red-800">Erreur</strong>
            </div>
            <p className="text-sm text-red-700 mt-1 m-0">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Colonne principale */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Informations générales */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-info-circle mr-2 text-blue-600" />
                    Informations générales
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom de la campagne <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      className={inputClass}
                      value={form.name}
                      onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Ex: Tests de régression v2.1"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <textarea
                      rows={3}
                      className={inputClass}
                      value={form.description}
                      onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Décrivez l'objectif et le périmètre de cette campagne..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Projet <span className="text-red-500">*</span>
                    </label>
                    <select
                      className={inputClass}
                      value={form.projectId}
                      onChange={e => setForm(prev => ({ ...prev, projectId: e.target.value, testCaseIds: [], testCaseAssignments: {} }))}
                      required
                      disabled={isEdit}
                    >
                      <option value="">Sélectionnez un projet</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={form.startDate}
                        onChange={e => setForm(prev => ({ ...prev, startDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin prévue</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={form.endDate}
                        onChange={e => setForm(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Sélection des cas de test avec assignation */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-tasks mr-2 text-green-600" />
                    Cas de test et assignation des testeurs <span className="text-red-500">*</span>
                  </h3>
                  <p className="text-sm text-gray-600 mt-1 m-0">
                    Sélectionnez les cas de test et assignez-les à un ou plusieurs testeurs.
                  </p>
                </div>
                
                <div className="p-6">
                  {!form.projectId ? (
                    <div className="text-center py-8">
                      <i className="fas fa-clipboard-list text-4xl text-gray-300 mb-3" />
                      <p className="text-gray-500 m-0">Sélectionnez un projet pour voir les cas de test disponibles.</p>
                    </div>
                  ) : testCases.length === 0 ? (
                    <div className="text-center py-8">
                      <i className="fas fa-exclamation-circle text-4xl text-yellow-300 mb-3" />
                      <p className="text-gray-500 m-0">Ce projet n'a aucun cas de test disponible.</p>
                    </div>
                  ) : (
                    <div>
                      {/* Actions globales */}
                      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center space-x-4">
                          <button
                            type="button"
                            onClick={selectAll}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium bg-transparent border-0 cursor-pointer p-0"
                          >
                            <i className="fas fa-check-double mr-1" /> Tout sélectionner
                          </button>
                          <button
                            type="button"
                            onClick={deselectAll}
                            className="text-gray-600 hover:text-gray-800 text-sm font-medium bg-transparent border-0 cursor-pointer p-0"
                          >
                            <i className="fas fa-times mr-1" /> Tout désélectionner
                          </button>
                        </div>

                        <div className="flex items-center space-x-2">
                          <label className="text-sm text-gray-600">Assigner à tous :</label>
                          <select
                            className="text-sm border border-gray-300 rounded px-2 py-1"
                            value={globalAssignTester}
                            onChange={e => setGlobalAssignTester(e.target.value)}
                          >
                            <option value="">-- Choisir testeur --</option>
                            {testers.map(t => (
                              <option key={t.id} value={t.id}>{t.name}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={assignAllTo}
                            disabled={!globalAssignTester}
                            className="text-blue-600 hover:text-blue-800 text-sm bg-transparent border-0 cursor-pointer disabled:opacity-50 p-0"
                          >
                            <i className="fas fa-user-plus" />
                          </button>
                        </div>
                      </div>

                      {/* Recherche et Compteur */}
                      <div className="mb-4 flex flex-col sm:flex-row gap-3">
                        <div className="flex-1 relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <i className="fas fa-search text-gray-400 text-sm" />
                          </div>
                          <input
                            type="text"
                            className="block w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Rechercher dans les cas de test..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                          />
                        </div>
                        <div className="text-sm text-gray-600 flex items-center shrink-0">
                          <i className="fas fa-info-circle mr-1" />
                          <span className="font-bold mr-1">{form.testCaseIds.length}</span> cas de test sélectionnés
                        </div>
                      </div>

                      {/* Liste des cas de test */}
                      <div className="space-y-4 max-h-[600px] overflow-y-auto border border-gray-200 rounded-lg p-4 bg-gray-50/50">
                        {filteredScenarios.map(scenario => {
                          const scenarioTestCases = testCases.filter(t => t.testScenarioId === scenario.id)
                          if (scenarioTestCases.length === 0) return null

                          const isCollapsed = collapsedScenarios[scenario.id]

                          return (
                            <div key={scenario.id}>
                              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-3 rounded-lg mb-3 border border-blue-200">
                                <div className="flex items-center justify-between">
                                  <h4 className="font-semibold text-gray-900 flex items-center m-0">
                                    <i className="fas fa-layer-group mr-2 text-blue-600" />
                                    {scenario.title}
                                  </h4>
                                  <div className="flex items-center space-x-4">
                                    <span className="text-sm text-gray-600">{scenarioTestCases.length} cas de test</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleScenario(scenario.id)}
                                      className="text-blue-600 hover:text-blue-800 bg-transparent border-0 cursor-pointer p-0"
                                    >
                                      <i className={`fas fa-chevron-${isCollapsed ? 'left' : 'down'} transition-transform`} />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {!isCollapsed && (
                                <div className="space-y-3 mb-4 pl-2">
                                  {scenarioTestCases.map(tc => {
                                    const isChecked = form.testCaseIds.includes(tc.id)
                                    const assignedTestersCount = form.testCaseAssignments[tc.id]?.length || 0

                                    return (
                                      <div key={tc.id} className={`bg-white border rounded-lg p-4 transition-shadow ${isChecked ? 'border-blue-300 shadow-sm' : 'border-gray-200 hover:shadow-sm'}`}>
                                        <div className="flex flex-col xl:flex-row xl:items-start gap-4">
                                          
                                          {/* Sélection et informations du cas de test */}
                                          <div className="flex-1">
                                            <div className="flex items-start space-x-3">
                                              <input
                                                type="checkbox"
                                                className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 cursor-pointer"
                                                checked={isChecked}
                                                onChange={() => handleTestCaseToggle(tc.id)}
                                              />
                                              <div className="flex-1">
                                                <h5 className="text-sm font-medium text-gray-900 m-0 cursor-pointer" onClick={() => handleTestCaseToggle(tc.id)}>{tc.title}</h5>
                                                {tc.description && (
                                                  <div className="text-xs text-gray-500 mt-2">
                                                    {tc.description.length > 150 ? tc.description.substring(0, 150) + '...' : tc.description}
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>

                                          {/* Assignation des testeurs */}
                                          <div className={`transition-opacity duration-300 ${!isChecked ? 'opacity-50 pointer-events-none' : ''}`}>
                                            <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 min-w-[280px]">
                                              <div className="flex items-center justify-between mb-3">
                                                <label className="text-xs font-medium text-gray-700 flex items-center">
                                                  <i className="fas fa-users mr-1" /> Testeurs assignés
                                                </label>
                                                <span className="text-xs text-gray-500">{assignedTestersCount} assigné(s)</span>
                                              </div>

                                              <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                                                {testers.length > 0 ? testers.map(tester => {
                                                  const isTesterAssigned = form.testCaseAssignments[tc.id]?.includes(tester.id)
                                                  return (
                                                    <label key={tester.id} className="flex items-center space-x-2 text-sm cursor-pointer hover:bg-white rounded px-2 py-1">
                                                      <input
                                                        type="checkbox"
                                                        className="h-3 w-3 text-blue-600 rounded border-gray-300"
                                                        checked={isTesterAssigned || false}
                                                        onChange={() => handleTesterAssignmentToggle(tc.id, tester.id)}
                                                      />
                                                      <div className="flex items-center min-w-0">
                                                        <div className="w-5 h-5 bg-indigo-100 rounded-full flex items-center justify-center mr-2 shrink-0">
                                                          <i className="fas fa-user text-indigo-600" style={{fontSize: '9px'}} />
                                                        </div>
                                                        <span className="text-gray-700 truncate">{tester.name}</span>
                                                      </div>
                                                    </label>
                                                  )
                                                }) : (
                                                  <div className="text-xs text-gray-500 text-center py-2">
                                                    <i className="fas fa-user-slash mr-1" /> Aucun testeur disponible
                                                  </div>
                                                )}
                                              </div>

                                              {testers.length > 0 && (
                                                <div className="mt-3 pt-2 border-t border-gray-200">
                                                  <div className="flex items-center justify-between px-1">
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setForm(prev => {
                                                          const assignments = { ...prev.testCaseAssignments }
                                                          assignments[tc.id] = testers.map(t => t.id)
                                                          let newIds = [...prev.testCaseIds]
                                                          if (!newIds.includes(tc.id)) newIds.push(tc.id)
                                                          return { ...prev, testCaseAssignments: assignments, testCaseIds: newIds }
                                                        })
                                                      }}
                                                      className="text-xs text-blue-600 hover:text-blue-800 bg-transparent border-0 cursor-pointer p-0"
                                                    >
                                                      <i className="fas fa-check-double mr-1" /> Tous
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => {
                                                        setForm(prev => {
                                                          const assignments = { ...prev.testCaseAssignments }
                                                          assignments[tc.id] = []
                                                          return { ...prev, testCaseAssignments: assignments }
                                                        })
                                                      }}
                                                      className="text-xs text-gray-600 hover:text-gray-800 bg-transparent border-0 cursor-pointer p-0"
                                                    >
                                                      <i className="fas fa-times mr-1" /> Aucun
                                                    </button>
                                                  </div>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Colonne latérale */}
            <div className="space-y-6">
              
              {/* Résumé */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200 sticky top-4">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                    <i className="fas fa-chart-pie mr-2 text-purple-600" />
                    Résumé de la campagne
                  </h3>
                </div>
                <div className="p-6">
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Projet sélectionné :</span>
                      <span className="text-sm font-medium text-gray-900 truncate max-w-[150px]">{selectedProject?.name || '--'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Scénarios disponibles :</span>
                      <span className="text-sm font-medium text-gray-900">{scenarios.length || '--'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Cas de test disponibles :</span>
                      <span className="text-sm font-medium text-gray-900">{testCases.length || '--'}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-gray-100">
                      <span className="text-sm text-gray-600">Cas de test sélectionnés :</span>
                      <span className="text-sm font-bold text-blue-600">{form.testCaseIds.length}</span>
                    </div>
                    <div className="flex justify-between items-center py-2">
                      <span className="text-sm text-gray-600">Assignations totales :</span>
                      <span className="text-sm font-bold text-green-600">{totalAssignments}</span>
                    </div>
                  </div>

                  {/* Répartition des testeurs */}
                  <div className="mt-4 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                    <div className="flex items-center mb-2">
                      <i className="fas fa-users text-blue-600 mr-2" />
                      <span className="text-sm font-medium text-blue-800">Répartition des testeurs</span>
                    </div>
                    <div className="text-xs text-blue-700">
                      {Object.keys(workload).length === 0 ? (
                        <div className="text-center text-gray-500 py-2">
                          <i className="fas fa-user-slash block mb-1" />
                          Aucune assignation
                        </div>
                      ) : (
                        <div className="space-y-1 mt-2">
                          {Object.entries(workload).map(([name, count]) => (
                            <div key={name} className="flex justify-between items-center bg-white/50 px-2 py-1 rounded">
                              <span className="truncate pr-2">{name}</span>
                              <span className="font-medium shrink-0">{count} cas</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Indicateur de charge */}
                  <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <div className="flex items-center mb-2">
                      <i className="fas fa-clock text-yellow-600 mr-2" />
                      <span className="text-sm font-medium text-yellow-800">Charge estimée</span>
                    </div>
                    <div className="text-xs text-yellow-700 space-y-1">
                      <div><span className="font-bold">{estimatedDays || '--'}</span> jours pour 1 testeur</div>
                      <div className="pt-1 border-t border-yellow-200">
                        Avec assignations actuelles : <span className="font-bold">{distributedDays || '--'}</span> jours
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="bg-white rounded-lg shadow-md border border-gray-200">
                <div className="p-6">
                  <div className="space-y-3">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-3 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center border-0 cursor-pointer disabled:opacity-70 disabled:transform-none"
                    >
                      {loading ? (
                        <><i className="fas fa-spinner fa-spin mr-2" /> Enregistrement...</>
                      ) : (
                        <><i className="fas fa-save mr-2" /> {isEdit ? 'Enregistrer les modifications' : 'Créer la campagne'}</>
                      )}
                    </button>

                    <Link
                      to={`${base}/campaigns${form.projectId ? `?projectId=${form.projectId}` : ''}`}
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium px-4 py-3 rounded-lg transition-colors duration-200 flex items-center justify-center no-underline"
                    >
                      <i className="fas fa-times mr-2" /> Annuler
                    </Link>
                  </div>
                </div>
              </div>
              
            </div>
          </div>
        </form>
      </div>
    </LaravelPageShell>
  )
}
