import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'

/** Équivalent Laravel errors.404 */
export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
      <Logo />
      <h1 className="text-6xl font-bold text-blue-800 mt-8 mb-2">404</h1>
      <p className="text-xl text-gray-700 mb-6">Page introuvable</p>
      <p className="text-gray-500 mb-8 max-w-md">
        La page que vous recherchez n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        to="/"
        className="px-6 py-3 bg-gradient-to-r from-blue-800 to-purple-800 text-white rounded-lg no-underline font-medium"
      >
        <i className="fas fa-home mr-2" />
        Retour à l&apos;accueil
      </Link>
    </div>
  )
}
