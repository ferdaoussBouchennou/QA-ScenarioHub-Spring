import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiClient } from '../../api/client'
import { adminApi } from '../../api/services'
import { LaravelPageShell } from '../../components/laravel/LaravelPageShell'
import { LoadingSpinner } from '../../components/ui/LoadingSpinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import type { User, UserRole } from '../../types/api'

const ROLES: UserRole[] = ['ADMIN', 'MANAGER', 'TESTEUR_JUNIOR']
const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrateur',
  MANAGER: 'Manager',
  TESTEUR_JUNIOR: 'Testeur Junior',
}

function getPasswordStrength(pwd: string): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: '', color: '' }
  let score = 0
  if (pwd.length >= 8) score++
  if (/[A-Z]/.test(pwd)) score++
  if (/[0-9]/.test(pwd)) score++
  if (/[^A-Za-z0-9]/.test(pwd)) score++
  const levels = [
    { score: 0, label: '', color: '' },
    { score: 1, label: 'Très faible', color: 'bg-red-500' },
    { score: 2, label: 'Faible', color: 'bg-orange-400' },
    { score: 3, label: 'Moyen', color: 'bg-yellow-400' },
    { score: 4, label: 'Fort', color: 'bg-green-500' },
  ]
  return levels[score] ?? levels[0]
}

export function AdminUserEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'TESTEUR_JUNIOR' as UserRole,
    password: '',
    passwordConfirmation: '',
    isActive: true,
  })

  useEffect(() => {
    adminApi.users
      .get(Number(id))
      .then((u) => {
        setUser(u)
        setForm({
          name: u.name,
          email: u.email,
          role: u.role,
          password: '',
          passwordConfirmation: '',
          isActive: u.isActive,
        })
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [id])

  const strength = getPasswordStrength(form.password)
  const passwordMatch = !form.password || form.password === form.passwordConfirmation

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password && form.password !== form.passwordConfirmation) {
      setError('Les mots de passe ne correspondent pas.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = { ...form }
      if (!payload.password) {
        delete (payload as Partial<typeof payload>).password
        delete (payload as Partial<typeof payload>).passwordConfirmation
      }
      await apiClient.put(`/api/admin/users/${id}`, payload)
      setSuccess('Utilisateur mis à jour avec succès.')
      setTimeout(() => navigate('/admin/users'), 1200)
    } catch {
      setError("Erreur lors de la mise à jour de l'utilisateur.")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingSpinner />
  if (!user) return <p className="text-gray-500">Utilisateur introuvable.</p>

  return (
    <LaravelPageShell>
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/admin/users" className="text-gray-400 hover:text-gray-600 transition-colors no-underline">
          <i className="fas fa-arrow-left text-lg" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-0 flex items-center">
            <i className="fas fa-user-edit mr-2 text-blue-700" />
            Modifier un utilisateur
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Modifier le compte de <span className="font-semibold">{user.name}</span></p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main form */}
        <div className="lg:col-span-2 space-y-5">
          {/* User identity card */}
          <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-800 to-purple-800 px-6 py-5 flex items-center gap-4 text-white">
              <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center text-2xl font-bold shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-lg m-0">{user.name}</p>
                <p className="text-blue-100 text-sm m-0">{user.email}</p>
                <StatusBadge status={user.role} />
              </div>
              <div className="ml-auto flex items-center gap-2 text-sm">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${user.isActive ? 'bg-green-400/30 text-green-100' : 'bg-red-400/30 text-red-100'}`}>
                  <i className={`fas ${user.isActive ? 'fa-check-circle' : 'fa-times-circle'} mr-1`} />
                  {user.isActive ? 'Actif' : 'Inactif'}
                </span>
              </div>
            </div>
          </div>

          {/* Edit form */}
          <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-800 m-0">
                <i className="fas fa-edit mr-2 text-gray-400" />
                Informations du compte
              </h2>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-2 text-red-700 text-sm">
                  <i className="fas fa-exclamation-triangle" /> {error}
                </div>
              )}
              {success && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-2 text-green-700 text-sm">
                  <i className="fas fa-check-circle" /> {success}
                </div>
              )}

              {/* Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Nom complet <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <i className="fas fa-user absolute left-3 top-2.5 text-gray-400" />
                  <input
                    className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={form.name}
                    maxLength={100}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1 text-right">{form.name.length}/100</p>
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Adresse e-mail <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <i className="fas fa-envelope absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="email"
                    className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </div>
              </div>

              {/* Role */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Rôle</label>
                <div className="relative">
                  <i className="fas fa-id-badge absolute left-3 top-2.5 text-gray-400" />
                  <select
                    className={`w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white ${
                      user.id === currentUser?.id ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                    value={form.role}
                    disabled={user.id === currentUser?.id}
                    onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>)}
                  </select>
                </div>
                {user.id === currentUser?.id && <p className="text-xs text-amber-600 mt-1">Vous ne pouvez pas modifier votre propre rôle.</p>}
              </div>

              {/* New password (optional) */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Nouveau mot de passe <span className="text-gray-400 font-normal">(optionnel)</span>
                </label>
                <div className="relative">
                  <i className="fas fa-lock absolute left-3 top-2.5 text-gray-400" />
                  <input
                    type="password"
                    className="w-full border border-gray-300 rounded-lg pl-9 pr-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Laisser vide pour ne pas modifier"
                    value={form.password}
                    minLength={form.password ? 8 : undefined}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
                {form.password && (
                  <div className="mt-2">
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= strength.score ? strength.color : 'bg-gray-200'}`} />
                      ))}
                    </div>
                    {strength.label && <p className="text-xs text-gray-500">Force : {strength.label}</p>}
                  </div>
                )}
              </div>

              {/* Password confirmation */}
              {form.password && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Confirmation</label>
                  <div className="relative">
                    <i className="fas fa-lock absolute left-3 top-2.5 text-gray-400" />
                    <input
                      type="password"
                      className={`w-full border rounded-lg pl-9 pr-9 py-2 text-sm focus:ring-2 focus:ring-blue-500 ${
                        !passwordMatch ? 'border-red-400 bg-red-50' : 'border-gray-300'
                      }`}
                      placeholder="Répéter le nouveau mot de passe"
                      value={form.passwordConfirmation}
                      onChange={(e) => setForm({ ...form, passwordConfirmation: e.target.value })}
                    />
                    {form.passwordConfirmation && (
                      <span className={`absolute right-3 top-2.5 ${passwordMatch ? 'text-green-500' : 'text-red-500'}`}>
                        <i className={`fas ${passwordMatch ? 'fa-check' : 'fa-times'}`} />
                      </span>
                    )}
                  </div>
                  {!passwordMatch && <p className="text-xs text-red-500 mt-1">Les mots de passe ne correspondent pas.</p>}
                </div>
              )}

              {/* Status toggle */}
              <div className="flex items-center gap-3 pt-2">
                <label className={`relative inline-flex items-center ${user.id === currentUser?.id ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={form.isActive}
                    disabled={user.id === currentUser?.id}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full" />
                </label>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-700">
                    Compte {form.isActive ? 'actif' : 'désactivé'}
                  </span>
                  {user.id === currentUser?.id && <span className="text-xs text-amber-600">Vous ne pouvez pas désactiver votre propre compte.</span>}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={saving || !passwordMatch}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-700 to-purple-700 text-white rounded-lg text-sm font-medium shadow hover:shadow-md disabled:opacity-60 border-0 cursor-pointer"
                >
                  {saving ? <><i className="fas fa-spinner fa-spin mr-2" />Enregistrement...</> : <><i className="fas fa-save mr-2" />Enregistrer</>}
                </button>
                <Link to="/admin/users" className="px-4 py-2.5 border border-gray-300 text-gray-600 rounded-lg text-sm font-medium hover:bg-gray-50 no-underline">
                  Annuler
                </Link>
              </div>
            </form>
          </div>
        </div>

        {/* Info sidebar */}
        <div className="space-y-4">
          <div className="mb-4">
            <Link to="/admin/users" className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline shadow-sm">
              <i className="fas fa-arrow-left mr-2" /> Retour à la liste
            </Link>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center">
              <span className="text-yellow-500 mr-2 text-lg">💡</span> Conseils & Aide
            </h3>
            
            <div className="space-y-4">
              <div className="border-l-4 border-blue-500 bg-white shadow-sm border border-gray-100 p-3 rounded-r-md">
                <h4 className="font-semibold text-gray-800 text-sm flex items-center m-0 mb-1">
                  <i className="fas fa-user text-blue-500 mr-2"></i> Nom complet
                </h4>
                <p className="text-xs text-gray-600 m-0 leading-relaxed">
                  Utilisez le nom complet de l'utilisateur tel qu'il apparaîtra dans l'interface.
                </p>
              </div>

              <div className="border-l-4 border-purple-500 bg-white shadow-sm border border-gray-100 p-3 rounded-r-md">
                <h4 className="font-semibold text-gray-800 text-sm flex items-center m-0 mb-1">
                  <i className="fas fa-user-tag text-purple-500 mr-2"></i> Rôles disponibles
                </h4>
                <p className="text-xs text-gray-600 m-0 leading-relaxed">
                  <strong>Admin:</strong> Accès complet au système<br/>
                  <strong>Manager:</strong> Gestion des projets et testeurs<br/>
                  <strong>Testeur Junior:</strong> Exécution des tests
                </p>
              </div>

              <div className="border-l-4 border-green-500 bg-white shadow-sm border border-gray-100 p-3 rounded-r-md">
                <h4 className="font-semibold text-gray-800 text-sm flex items-center m-0 mb-1">
                  <i className="fas fa-lock text-green-500 mr-2"></i> Mot de passe sécurisé
                </h4>
                <p className="text-xs text-gray-600 m-0 leading-relaxed">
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
