import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useLayout } from '../context/LayoutContext'
import type { UserRole } from '../types/api'

interface NavItem {
  to: string
  label: string
  icon: string
  badge?: string
  /** Correspondance exacte (ex. dashboard) */
  end?: boolean
}

/** Identique à resources/views/components/sidebar.blade.php */
function navForRole(role: UserRole): NavItem[] {
  switch (role) {
    case 'ADMIN':
      return [
        { to: '/admin/dashboard', label: 'Tableau de bord', icon: 'fa-tachometer-alt', end: true },
        { to: '/admin/users', label: 'Utilisateurs', icon: 'fa-users' },
        { to: '/admin/projects', label: 'Tous les projets', icon: 'fa-folder-open' },
        { to: '/admin/scenarios', label: 'Scénarios de test', icon: 'fa-vial' },
        { to: '/admin/campaigns', label: 'Campagnes de test', icon: 'fa-chart-line' },
        { to: '/admin/executions', label: 'Exécutions et Resultats', icon: 'fa-play-circle' },
        { to: '/chatbot', label: 'Assistant AI', icon: 'fa-robot', badge: 'Nouveau' },
      ]
    case 'MANAGER':
      return [
        { to: '/manager/dashboard', label: 'Tableau de bord', icon: 'fa-home', end: true },
        { to: '/manager/testers', label: 'Testeurs', icon: 'fa-users' },
        { to: '/manager/projects', label: 'Mes projets', icon: 'fa-folder-open' },
        { to: '/manager/scenarios', label: 'Scénarios de test', icon: 'fa-vial' },
        { to: '/manager/campaigns', label: 'Campagnes de test', icon: 'fa-chart-line' },
        { to: '/manager/executions', label: 'Exécutions et Resultats', icon: 'fa-play-circle' },
        { to: '/chatbot', label: 'Assistant AI', icon: 'fa-robot', badge: 'Nouveau' },
      ]
    default:
      return [
        { to: '/testeur/dashboard', label: 'Tableau de bord', icon: 'fa-home', end: true },
        { to: '/testeur/projects', label: 'Projets assignés', icon: 'fa-folder-open' },
        { to: '/testeur/scenarios', label: 'Mes scénarios', icon: 'fa-clipboard-list' },
        { to: '/testeur/campaigns', label: 'Campagnes de test', icon: 'fa-chart-line' },
        { to: '/testeur/executions', label: 'Exécutions de Tests', icon: 'fa-play-circle' },
        { to: '/chatbot', label: 'Assistant AI', icon: 'fa-robot', badge: 'Nouveau' },
      ]
  }
}

function roleMeta(role: UserRole) {
  switch (role) {
    case 'ADMIN':
      return { title: 'Administration', subtitle: 'Contrôle total', icon: 'fa-shield-alt', iconBg: 'bg-gradient-to-r from-blue-800 to-purple-800' }
    case 'MANAGER':
      return { title: 'Manager', subtitle: 'Gestion de projets', icon: 'fa-user-tie', iconBg: 'bg-indigo-600' }
    default:
      return { title: 'Testeur', subtitle: 'Exécution de tests', icon: 'fa-user-check', iconBg: 'bg-indigo-700' }
  }
}

function NavLinkItem({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const location = useLocation()

  function isActive(): boolean {
    if (item.end) return location.pathname === item.to
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  }

  const active = isActive()

  return (
    <li>
      <NavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        className={`group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg no-underline transition-all duration-200 ${
          active
            ? 'bg-gradient-to-r from-blue-800 to-purple-800 text-white'
            : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
        }`}
      >
        <div className="w-5 h-5 mr-2.5 flex items-center justify-center shrink-0">
          <i className={`fas ${item.icon}`} />
        </div>
        <span className="flex-1 truncate">{item.label}</span>
        {item.badge ? (
          <span className="inline-flex items-center px-1.5 py-0.5 bg-emerald-500 text-white rounded-full text-xs font-semibold shrink-0 ml-1">
            {item.badge}
          </span>
        ) : (
          <div className={`ml-auto text-xs transition-opacity shrink-0 ${active ? 'opacity-70' : 'opacity-0 group-hover:opacity-100'}`}>
            <i className="fas fa-chevron-right" />
          </div>
        )}
      </NavLink>
    </li>
  )
}

export function Sidebar() {
  const { user } = useAuth()
  const { sidebarOpen, setSidebarOpen } = useLayout()
  if (!user) return null

  const items = navForRole(user.role)
  const meta = roleMeta(user.role)
  const closeMobile = () => setSidebarOpen(false)

  return (
    <>
      <aside
        className={`fixed top-0 left-0 h-screen w-[260px] bg-white border-r border-slate-200 shadow-sm overflow-y-auto z-40 transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
        aria-label="Navigation principale"
      >
        <div className="px-5 py-4 border-b border-slate-200 bg-white">
          <div className="mb-4">
            <NavLink to="/dashboard" className="flex items-center gap-2 text-slate-900 no-underline group" onClick={closeMobile}>
              <div className="text-xl bg-gradient-to-r from-blue-800 to-purple-800 bg-clip-text text-transparent leading-none shrink-0">
                <i className="fas fa-vial" />
              </div>
              <span className="text-base font-bold text-slate-900 leading-tight whitespace-nowrap">QA-ScenarioHub</span>
            </NavLink>
          </div>
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-lg shrink-0 ${meta.iconBg} flex items-center justify-center text-white`}>
              <i className={`fas ${meta.icon}`} />
            </div>
            <div className="min-w-0">
              <h6 className="text-sm font-semibold text-slate-900 mb-0 leading-tight">{meta.title}</h6>
              <span className="text-xs text-slate-500">{meta.subtitle}</span>
            </div>
          </div>
        </div>
        <nav className="py-3">
          <ul className="space-y-0.5 px-2 list-none m-0 p-0">
            {items.map((item) => (
              <NavLinkItem key={item.to} item={item} onNavigate={closeMobile} />
            ))}
          </ul>
        </nav>
      </aside>
    </>
  )
}
