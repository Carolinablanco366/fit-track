import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'

import { rutas } from '../app/rutas'
import { ToastProvider } from '../components/ui'

/** Renderiza la app completa en una ruta dada. */
export function renderizarEn(ruta = '/') {
  const router = createMemoryRouter(rutas, { initialEntries: [ruta] })
  return {
    router,
    ...render(
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>,
    ),
  }
}
