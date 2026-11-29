import { createBrowserRouter, RouterProvider } from 'react-router'

import { ToastProvider } from '../components/ui'
import { rutas } from './rutas'

// En GitHub Pages la app vive bajo /fit-track/.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
const router = createBrowserRouter(rutas, { basename })

export function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  )
}
