import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { FlashProvider } from './context/FlashContext'
import { LayoutProvider } from './context/LayoutContext'
import './index.css'
import { router } from './routes/router'

const rootEl = document.getElementById('root')
if (!rootEl) {
  throw new Error('Élément #root introuvable')
}

createRoot(rootEl).render(
  <StrictMode>
    <AuthProvider>
      <FlashProvider>
        <LayoutProvider>
          <RouterProvider router={router} />
        </LayoutProvider>
      </FlashProvider>
    </AuthProvider>
  </StrictMode>,
)
