import { createBrowserRouter, RouterProvider } from 'react-router'

import { ToastProvider } from '../components/ui'
import { AvisoActualizacion } from './AvisoActualizacion'
import { rutas } from './rutas'

// En GitHub Pages la app vive bajo /fit-track/.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'
const router = createBrowserRouter(rutas, { basename })

export function App() {
  return (
    <ToastProvider>
      <AvisoActualizacion />
      <RouterProvider router={router} />
    </ToastProvider>
  )
}
