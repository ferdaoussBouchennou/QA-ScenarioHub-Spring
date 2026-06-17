import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiClient } from '../../api/client'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { useFlash } from '../../context/FlashContext'
import type { UserRole } from '../../types/api'

const ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'TESTEUR_JUNIOR']
const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  MANAGER: 'Manager',
  TESTEUR_JUNIOR: 'Testeur Junior',
}

const roleDescriptions: Record<UserRole, string> = {
  ADMIN: 'Accès complet au système',
  MANAGER: 'Gestion des projets et équipes',
  TESTEUR_JUNIOR: 'Exécution des tests',
}

function getPasswordStrength(pwd: string): { score: number; label: string; colorClass: string } {
  if (!pwd) return { score: 0, label: '', colorClass: '' }
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd)) score++
  if (/[0-9]/.test(pwd)) score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++
  const levels = [
    { score: 0, label: '', colorClass: '' },
    { score: 1, label: 'Faible', colorClass: 'bg-red-500' },
    { score: 2, label: 'Moyen', colorClass: 'bg-orange-400' },
    { score: 3, label: 'Bien', colorClass: 'bg-yellow-400' },
    { score: 4, label: 'Fort', colorClass: 'bg-green-500' },
  ]
  return levels[score] ?? levels[0]
}

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm'

export function AdminUserCreatePage() {
  const navigate = useNavigate()
  const { flash } = useFlash()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'TESTEUR_JUNIOR' as UserRole,
    password: '',
    passwordConfirmation: '',
    isActive: true,
    notes: '',
  })

  const strength = getPasswordStrength(form.password)
  const passwordMatch = !form.passwordConfirmation || form.password === form.passwordConfirmation

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password !== form.passwordConfirmation) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await apiClient.post('/api/admin/users', form)
      flash('success', 'Utilisateur créé avec succès.')
      navigate('/admin/users')
    } catch {
      setError("Erreur lors de la création de l'utilisateur.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <LaravelPageShell>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start mb-5 gap-4">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center m-0">
          <i className="fas fa-user-plus mr-3 text-blue-800" />
          Créer un nouvel utilisateur
        </h1>
        <div className="flex gap-2">
          <Link
            to="/admin/users"
            className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline"
          >
            <i className="fas fa-arrow-left mr-2" />
            Retour à la liste
          </Link>
        </div>
      </div>

      {/* Messages d'erreur */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg">
          <div className="flex items-center mb-2">
            <i className="fas fa-exclamation-triangle text-red-500 mr-2" />
            <strong className="text-red-800">Erreur de validation</strong>
          </div>
          <p className="text-red-700 text-sm m-0">{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Formulaire principal — 2/3 */}
        <div className="lg:w-2/3">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-6">
              <form onSubmit={handleSubmit} id="userForm" noValidate>

                {/* Section : Informations personnelles */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-user mr-2 text-blue-600" />
                      Informations personnelles
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                        Nom complet <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="name"
                        type="text"
                        className={inputClass}
                        placeholder="Nom complet"
                        value={form.name}
                        maxLength={255}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                      <p className="mt-1 text-xs text-gray-500 text-right">{form.name.length}/255 caractères</p>
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                        Adresse email <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        className={inputClass}
                        placeholder="exemple@domaine.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                      <p className="mt-1 text-xs text-gray-500">Format: exemple@domaine.com</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                        Rôle <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="role"
                        className={`${inputClass} appearance-none bg-white`}
                        value={form.role}
                        onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                        required
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{roleLabels[r]}</option>
                        ))}
                      </select>
                      {form.role && (
                        <p className="mt-1 text-xs text-gray-500">
                          <i className="fas fa-info-circle mr-1 text-blue-400" />
                          {roleDescriptions[form.role]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Section : Sécurité et accès */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-shield-alt mr-2 text-blue-600" />
                      Sécurité et accès
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                        Mot de passe <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="password"
                        type="password"
                        className={inputClass}
                        placeholder="Mot de passe"
                        value={form.password}
                        minLength={8}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        required
                      />
                      {/* Force du mot de passe */}
                      {form.password && (
                        <div className="mt-2">
                          <div className="flex gap-1 mb-1">
                            {[1, 2, 3, 4].map((i) => (
                              <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-full transition-colors ${i <= strength.score ? strength.colorClass : 'bg-gray-200'}`}
                              />
                            ))}
                          </div>
                          {strength.label && (
                            <p className={`text-xs mt-1 ${strength.score >= 3 ? 'text-green-600' : strength.score === 2 ? 'text-yellow-600' : 'text-red-600'}`}>
                              <i className="fas fa-shield-alt mr-1" />Force : {strength.label}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700 mb-1">
                        Confirmer le mot de passe <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="password_confirmation"
                        type="password"
                        className={`${inputClass} ${form.passwordConfirmation && !passwordMatch ? 'border-red-400 bg-red-50' : form.passwordConfirmation && passwordMatch ? 'border-green-400' : ''}`}
                        placeholder="Confirmer le mot de passe"
                        value={form.passwordConfirmation}
                        onChange={(e) => setForm({ ...form, passwordConfirmation: e.target.value })}
                        required
                      />
                      {form.passwordConfirmation && (
                        <p className={`mt-1 text-xs ${passwordMatch ? 'text-green-600' : 'text-red-600'}`}>
                          <i className={`fas ${passwordMatch ? 'fa-check' : 'fa-times'} mr-1`} />
                          {passwordMatch ? 'Les mots de passe correspondent' : 'Les mots de passe ne correspondent pas'}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Compte actif */}
                  <div className="flex items-start mb-4">
                    <div className="flex items-center h-5">
                      <input
                        id="is_active"
                        type="checkbox"
                        className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded cursor-pointer"
                        checked={form.isActive}
                        onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      />
                    </div>
                    <div className="ml-3 text-sm">
                      <label htmlFor="is_active" className="font-medium text-gray-700 cursor-pointer">Compte actif</label>
                      <p className="text-gray-500 m-0">Si décoché, l'utilisateur ne pourra pas se connecter</p>
                    </div>
                  </div>
                </div>

                {/* Section : Informations supplémentaires */}
                <div className="mb-8">
                  <div className="flex items-center border-b border-gray-200 pb-3 mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center m-0">
                      <i className="fas fa-info-circle mr-2 text-blue-600" />
                      Informations supplémentaires
                    </h3>
                  </div>
                  <div>
                    <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                      Notes administratives
                    </label>
                    <textarea
                      id="notes"
                      className={inputClass}
                      rows={3}
                      placeholder="Notes administratives..."
                      maxLength={500}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      {form.notes.length}/500 caractères - Optionnel
                    </p>
                  </div>
                </div>

                {/* Boutons d'action */}
                <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
                  <Link
                    to="/admin/users"
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 no-underline transition-colors"
                  >
                    <i className="fas fa-times mr-2" />Annuler
                  </Link>
                  <button
                    type="submit"
                    disabled={saving || (form.password.length > 0 && !passwordMatch)}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-700 hover:to-blue-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 border-0 cursor-pointer transition-all"
                  >
                    {saving ? (
                      <><i className="fas fa-spinner fa-spin mr-2" />Création...</>
                    ) : (
                      <><i className="fas fa-save mr-2" />Créer l'utilisateur</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Aide et conseils — 1/3 */}
        <div className="lg:w-1/3">
          <div className="bg-white rounded-xl shadow border border-gray-200 p-6">
            <h5 className="text-lg font-semibold text-gray-900 mb-4 flex items-center m-0">
              <i className="fas fa-lightbulb mr-2 text-yellow-500" />
              Conseils &amp; Aide
            </h5>
            <div className="space-y-4">
              <div className="p-3 bg-white border-l-4 border-blue-500 rounded-lg shadow-sm border border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 mb-1 text-sm">
                  <i className="fas fa-user mr-2 text-blue-500" />Nom complet
                </h6>
                <p className="text-sm text-gray-600 m-0">
                  Utilisez le nom complet de l'utilisateur tel qu'il apparaîtra dans l'interface.
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-purple-500 rounded-lg shadow-sm border border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 mb-1 text-sm">
                  <i className="fas fa-user-tag mr-2 text-purple-500" />Rôles disponibles
                </h6>
                <p className="text-sm text-gray-600 m-0">
                  <strong className="text-gray-800">Admin:</strong> Accès complet au système<br />
                  <strong className="text-gray-800">Manager:</strong> Gestion des projets et testeurs<br />
                  <strong className="text-gray-800">Testeur Junior:</strong> Exécution des tests
                </p>
              </div>

              <div className="p-3 bg-white border-l-4 border-green-500 rounded-lg shadow-sm border border-gray-100">
                <h6 className="font-medium text-gray-900 flex items-center m-0 mb-1 text-sm">
                  <i className="fas fa-lock mr-2 text-green-500" />Mot de passe sécurisé
                </h6>
                <p className="text-sm text-gray-600 m-0">
                  Minimum 8 caractères avec majuscules, minuscules, chiffres et caractères spéciaux.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LaravelPageShell>
  )
}
