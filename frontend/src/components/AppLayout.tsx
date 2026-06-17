import { Outlet } from 'react-router-dom'
import { FlashAlerts } from './FlashAlerts'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import { useLayout } from '../context/LayoutContext'

/** Aligné sur resources/views/layouts/app.blade.php */
export function AppLayout() {
  const { sidebarOpen, setSidebarOpen } = useLayout()

  return (
    <div id="app" className="bg-gray-50 font-sans min-h-screen">
      <Navbar />
      <Sidebar />
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 bg-gray-600 bg-opacity-75 z-30 lg:hidden border-0 cursor-default"
          aria-label="Fermer le menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <div className="main-content ml-0 lg:ml-[260px] pt-[64px] min-h-screen transition-all duration-300 ease-in-out">
        <FlashAlerts />
        <div className="p-6 animate-fade-in">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
