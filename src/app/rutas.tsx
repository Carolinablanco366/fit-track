import type { RouteObject } from 'react-router'

import { AppLayout } from '../components/layout/AppLayout'
import { EjercicioDetallePage } from '../features/ejercicios/EjercicioDetallePage'
import { EjercicioFormPage } from '../features/ejercicios/EjercicioFormPage'
import { EjerciciosPage } from '../features/ejercicios/EjerciciosPage'
import { EntrenarPage } from '../features/entrenar/EntrenarPage'
import { EstilosPage } from '../features/estilos/EstilosPage'
import { InicioPage } from '../features/inicio/InicioPage'
import { MasPage } from '../features/mas/MasPage'
import { pantallasPendientes } from '../features/mas/SeccionesPendientes'
import { ProgresoPage } from '../features/progreso/ProgresoPage'
import { RutinasPage } from '../features/rutinas/RutinasPage'

export const rutas: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'rutinas', element: <RutinasPage /> },
      { path: 'entrenar', element: <EntrenarPage /> },
      { path: 'progreso', element: <ProgresoPage /> },
      { path: 'mas', element: <MasPage /> },
      { path: 'estilos', element: <EstilosPage /> },
      { path: 'ejercicios', element: <EjerciciosPage /> },
      { path: 'ejercicios/nuevo', element: <EjercicioFormPage /> },
      { path: 'ejercicios/:id', element: <EjercicioDetallePage /> },
      { path: 'ejercicios/:id/editar', element: <EjercicioFormPage /> },
      ...pantallasPendientes,
      { path: '*', element: <InicioPage /> },
    ],
  },
]
