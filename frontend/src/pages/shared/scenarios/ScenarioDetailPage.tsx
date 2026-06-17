import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { scenariosApi, testCasesApi } from '../../../api/services'
import { LaravelPageShell } from '../../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../../components/ui/LoadingSpinner'
import { ConfirmModal } from '../../../components/ui/ConfirmModal'
import { useBasePath } from '../../../hooks/useBasePath'
import { usePermissions } from '../../../hooks/usePermissions'
import type { TestCase, TestScenario } from '../../../types/models'
import { getErrorMessage } from '../../../utils/errors'
import { useFlash } from '../../../context/FlashContext'

export function ScenarioDetailPage() {
  const { id } = useParams()
  const base = useBasePath()
  const navigate = useNavigate()
  const { canValidateScenarios, isAdmin, isManager, isTesteurJunior } = usePermissions()
  const { flash } = useFlash()
  
  const [scenario, setScenario] = useState<TestScenario | null>(null)
  const [cases, setCases] = useState<TestCase[]>([])
  const [loading, setLoading] = useState(true)
  
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  
  // Calculate stats
  const casesValidated = cases.filter(c => c.validationStatus === 'VALIDATED').length
  const casesPending = cases.filter(c => c.validationStatus === 'PENDING').length
  const casesRejected = cases.filter(c => c.validationStatus === 'REJECTED').length

  function reload() {
    return Promise.all([
      scenariosApi.get(Number(id)), 
      testCasesApi.byScenario(Number(id))
    ]).then(([s, c]) => {
      setScenario(s)
      setCases(c)
    })
  }

  useEffect(() => {
    reload()
      .catch(e => flash('error', getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [id])

  async function handleValidate() {
    try {
      await scenariosApi.validate(Number(id))
      flash('success', 'Scénario validé avec succès')
      reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function handleReject(e: React.FormEvent) {
    e.preventDefault()
    if (!rejectReason.trim()) return alert('Indiquez une raison de rejet')
    try {
      await scenariosApi.reject(Number(id), rejectReason)
      flash('success', 'Scénario rejeté')
      setRejectModalOpen(false)
      reload()
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  async function handleDelete() {
    try {
      await scenariosApi.remove(Number(id))
      flash('success', 'Scénario supprimé')
      navigate(`${base}/scenarios`)
    } catch (e) {
      alert(getErrorMessage(e))
    }
  }

  if (loading) return <LaravelPageShell><div className="p-12 text-center"><LoadingSpinner /></div></LaravelPageShell>
  if (!scenario) return <LaravelPageShell><p className="p-6 text-center text-gray-500">Scénario introuvable</p></LaravelPageShell>

  return (
    <LaravelPageShell>
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Boutons de navigation et Actions */}
        <div className="flex flex-col sm:flex-row gap-2 justify-end mb-6">
          <Link
            to={`${base}/scenarios${scenario.projectId ? `?projectId=${scenario.projectId}` : ''}`}
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
          >
            <i className="fas fa-arrow-left mr-2" /> Retour à la liste
          </Link>
          
          <div className="flex gap-2">
            {(isAdmin || isManager) && scenario.validationStatus === 'PENDING' && (
              <>
                <button
                  type="button"
                  onClick={handleValidate}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer border-0 shadow-sm"
                >
                  <i className="fas fa-check mr-2" /> Valider
                </button>
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(true)}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer border-0 shadow-sm"
                >
                  <i className="fas fa-times mr-2" /> Rejeter
                </button>
              </>
            )}
            
            {isAdmin && (
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="bg-red-100 hover:bg-red-200 text-red-800 px-4 py-2 rounded-lg font-medium transition-colors cursor-pointer border-0 shadow-sm"
              >
                <i className="fas fa-trash-alt mr-2" /> Supprimer
              </button>
            )}
          </div>
        </div>

        {/* En-tête du scénario */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-4">
                <h1 className="text-3xl font-bold text-gray-900 m-0">{scenario.title}</h1>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  scenario.validationStatus === 'VALIDATED' ? 'bg-green-100 text-green-800' :
                  scenario.validationStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                  scenario.validationStatus === 'REJECTED' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {scenario.validationStatus === 'VALIDATED' ? 'Validé' :
                   scenario.validationStatus === 'PENDING' ? 'En attente' :
                   scenario.validationStatus === 'REJECTED' ? 'Rejeté' : scenario.validationStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600 mb-4">
                <div className="flex items-center space-x-2">
                  <i className="fas fa-project-diagram text-gray-400" />
                  <span><strong>Projet :</strong> <Link to={`${base}/projects/${scenario.projectId}`} className="text-blue-600 hover:underline">{scenario.projectName}</Link></span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fas fa-user text-gray-400" />
                  <span><strong>Créé par :</strong> {scenario.creatorName || '—'}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fas fa-calendar text-gray-400" />
                  <span><strong>Créé le :</strong> {scenario.createdAt ? new Date(scenario.createdAt).toLocaleDateString('fr-FR') : '—'}</span>
                </div>
                {scenario.moduleName && (
                  <div className="flex items-center space-x-2">
                    <i className="fas fa-cube text-gray-400" />
                    <span><strong>Module :</strong> {scenario.moduleName}</span>
                  </div>
                )}
                <div className="flex items-center space-x-2">
                  <i className="fas fa-tasks text-gray-400" />
                  <span><strong>Cas de test :</strong> {cases.length}</span>
                </div>
              </div>

              {scenario.description && (
                <div className="mt-4">
                  <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                  <p className="text-gray-700 whitespace-pre-wrap m-0">{scenario.description}</p>
                </div>
              )}

              {/* Message de rejet */}
              {scenario.validationStatus === 'REJECTED' && scenario.rejectionReason && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <h4 className="font-semibold text-red-800 mb-2 mt-0">Raison du rejet</h4>
                  <p className="text-red-700 m-0">{scenario.rejectionReason}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Statistiques des cas de test */}
        {cases.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                  <i className="fas fa-list-alt text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 m-0">Total cas de test</p>
                  <p className="text-2xl font-bold text-gray-900 m-0">{cases.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100 text-green-600">
                  <i className="fas fa-check text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 m-0">Cas validés</p>
                  <p className="text-2xl font-bold text-gray-900 m-0">{casesValidated}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                  <i className="fas fa-clock text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 m-0">En attente</p>
                  <p className="text-2xl font-bold text-gray-900 m-0">{casesPending}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-red-100 text-red-600">
                  <i className="fas fa-times text-xl" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600 m-0">Rejetés</p>
                  <p className="text-2xl font-bold text-gray-900 m-0">{casesRejected}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Liste des cas de test */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900 m-0">Cas de test ({cases.length})</h3>
              <Link
                to={`${base}/test-cases/create?scenarioId=${scenario.id}`}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm no-underline"
              >
                <i className="fas fa-plus mr-2" /> Nouveau cas de test
              </Link>
            </div>
          </div>

          <div className="p-6">
            {cases.length > 0 ? (
              <div className="space-y-4">
                {cases.map(testCase => (
                  <div key={testCase.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h4 className="font-semibold text-gray-900 text-lg m-0">
                            <Link to={`${base}/test-cases/${testCase.id}`} className="text-gray-900 hover:text-blue-600 no-underline">
                              {testCase.title}
                            </Link>
                          </h4>
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            testCase.validationStatus === 'VALIDATED' ? 'bg-green-100 text-green-800' :
                            testCase.validationStatus === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                            testCase.validationStatus === 'REJECTED' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {testCase.validationStatus === 'VALIDATED' ? 'Validé' :
                             testCase.validationStatus === 'PENDING' ? 'En attente' :
                             testCase.validationStatus === 'REJECTED' ? 'Rejeté' : testCase.validationStatus}
                          </span>
                        </div>
                        
                        {testCase.description && (
                          <p className="text-gray-600 text-sm mb-2 mt-0">
                            {testCase.description.length > 150 ? testCase.description.substring(0, 150) + '...' : testCase.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                          <span><i className="fas fa-user mr-1" />{testCase.creatorName || '—'}</span>
                          <span><i className="fas fa-calendar mr-1" />{testCase.createdAt ? new Date(testCase.createdAt).toLocaleDateString('fr-FR') : '—'}</span>
                          <span><i className="fas fa-list-ol mr-1" />{testCase.stepsCount || 0} étapes</span>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2 shrink-0">
                        <Link
                          to={`${base}/test-cases/${testCase.id}`}
                          className="text-blue-600 hover:text-blue-800 text-sm no-underline"
                        >
                          <i className="fas fa-eye mr-1" /> Voir
                        </Link>
                        
                        {/* Permissions limitées dans Laravel : créateur ou admin/manager */}
                        <Link
                          to={`${base}/test-cases/${testCase.id}/edit`}
                          className="text-gray-600 hover:text-gray-800 text-sm no-underline"
                        >
                          <i className="fas fa-edit mr-1" /> Modifier
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <i className="fas fa-list-alt text-4xl text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun cas de test</h3>
                <p className="text-gray-500 mb-6">Ce scénario ne contient pas encore de cas de test.</p>
                <Link
                  to={`${base}/test-cases/create?scenarioId=${scenario.id}`}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors no-underline"
                >
                  <i className="fas fa-plus mr-2" /> Créer le premier cas de test
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de rejet */}
      {rejectModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 m-0">Rejeter le scénario</h3>
            </div>
            <form onSubmit={handleReject}>
              <div className="px-6 py-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Raison du rejet <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  required
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Expliquez pourquoi ce scénario est rejeté..."
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                />
              </div>
              <div className="px-6 py-4 bg-gray-50 flex justify-end space-x-3 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 cursor-pointer border-0"
                >
                  Rejeter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de suppression */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        title="Confirmer la suppression"
        message={<>Êtes-vous sûr de vouloir supprimer le scénario <strong>{scenario.title}</strong> ?</>}
        warningText="Cette action est irréversible et supprimera tous les cas de test associés."
        confirmText="Supprimer"
        onConfirm={handleDelete}
        onClose={() => setDeleteModalOpen(false)}
      />
    </LaravelPageShell>
  )
}
