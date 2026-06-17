import { useEffect, useState, type FormEvent } from 'react'
import { modulesApi } from '../../api/services'
import { usePermissions } from '../../hooks/usePermissions'
import type { Module } from '../../types/models'
import { getErrorMessage } from '../../utils/errors'

interface Props {
  projectId: number
}

export function ProjectModulesPanel({ projectId }: Props) {
  const { canManageProjects } = usePermissions()
  const [modules, setModules] = useState<Module[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState({ name: '' })
  const [msg, setMsg] = useState('')

  function reload() {
    return modulesApi.byProject(projectId).then(setModules)
  }

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [projectId])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    try {
      if (editingId) {
        await modulesApi.update(editingId, { name: form.name.trim() })
        setMsg('Module mis à jour')
      } else {
        await modulesApi.create({ name: form.name.trim(), projectId })
        setMsg('Module créé')
      }
      setForm({ name: '' })
      setEditingId(null)
      await reload()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  function startEdit(mod: Module) {
    setEditingId(mod.id)
    setForm({ name: mod.name })
  }

  async function handleDelete(mod: Module) {
    if (!confirm(`Supprimer le module « ${mod.name} » ?`)) return
    try {
      await modulesApi.remove(mod.id)
      setMsg('Module supprimé')
      if (editingId === mod.id) {
        setEditingId(null)
        setForm({ name: '' })
      }
      await reload()
    } catch (err) {
      alert(getErrorMessage(err))
    }
  }

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 flex items-center mb-4">
        <i className="fas fa-cubes mr-2 text-indigo-600" />
        Modules du projet ({modules.length})
      </h3>

      {msg && <p className="text-sm text-green-700 mb-3">{msg}</p>}

      {canManageProjects && (
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-2 mb-4">
          <input
            className="border rounded-lg px-3 py-2 text-sm flex-1 min-w-[200px]"
            placeholder={editingId ? 'Nouveau nom du module' : 'Nom du module'}
            value={form.name}
            onChange={(e) => setForm({ name: e.target.value })}
            required
          />
          <button type="submit" className="px-4 py-2 bg-blue-800 text-white rounded-lg text-sm border-0 cursor-pointer">
            {editingId ? 'Enregistrer' : 'Ajouter'}
          </button>
          {editingId && (
            <button
              type="button"
              className="px-4 py-2 bg-gray-100 text-gray-800 rounded-lg text-sm border-0 cursor-pointer"
              onClick={() => {
                setEditingId(null)
                setForm({ name: '' })
              }}
            >
              Annuler
            </button>
          )}
        </form>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Chargement…</p>
      ) : modules.length === 0 ? (
        <p className="text-sm text-gray-500">Aucun module pour ce projet</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-3 py-2">Nom</th>
              <th className="text-left px-3 py-2">Créé le</th>
              {canManageProjects && <th className="text-right px-3 py-2">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {modules.map((mod) => (
              <tr key={mod.id} className="border-t">
                <td className="px-3 py-2 font-medium">{mod.name}</td>
                <td className="px-3 py-2 text-gray-500">
                  {mod.createdAt ? new Date(mod.createdAt).toLocaleDateString('fr-FR') : '—'}
                </td>
                {canManageProjects && (
                  <td className="px-3 py-2 text-right">
                    <button type="button" onClick={() => startEdit(mod)} className="text-blue-700 text-xs me-3 border-0 bg-transparent cursor-pointer">
                      Modifier
                    </button>
                    <button type="button" onClick={() => handleDelete(mod)} className="text-red-600 text-xs border-0 bg-transparent cursor-pointer">
                      Supprimer
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
