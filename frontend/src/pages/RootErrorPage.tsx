import { Link, useRouteError } from 'react-router-dom'

export function RootErrorPage() {
  const error = useRouteError() as Error | undefined

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="bg-white rounded-lg shadow p-8 max-w-md w-full text-center">
        <i className="fas fa-exclamation-triangle text-4xl text-red-500 mb-4" />
        <h1 className="text-xl font-bold text-gray-900 mb-2">Erreur de chargement</h1>
        <p className="text-gray-600 text-sm mb-4">{error?.message || 'Une erreur est survenue.'}</p>
        <Link to="/" className="text-blue-700 font-medium">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  )
}
