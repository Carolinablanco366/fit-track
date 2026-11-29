import type { RouteObject } from 'react-router'

import { AppLayout } from '../components/layout/AppLayout'
import { InicioPage } from '../features/inicio/InicioPage'
import { ErrorDeRuta } from './PantallaError'
import { Splash } from './Splash'

/**
 * Inicio se carga junto con la app; el resto de las pantallas se descarga
 * cuando se abre por primera vez (y queda guardada para usar sin conexión).
 */
const pantalla = <T extends Record<string, React.ComponentType>>(cargar: () => Promise<T>, nombre: keyof T) => ({
  lazy: async () => ({ Component: (await cargar())[nombre] }),
})

export const rutas: RouteObject[] = [
  {
    element: <AppLayout />,
    hydrateFallbackElement: <Splash />,
    errorElement: <ErrorDeRuta />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'rutinas', ...pantalla(() => import('../features/rutinas/RutinasPage'), 'RutinasPage') },
      { path: 'rutinas/:rutinaId', ...pantalla(() => import('../features/rutinas/RutinaPage'), 'RutinaPage') },
      { path: 'rutinas/:rutinaId/dias/:diaId', ...pantalla(() => import('../features/rutinas/DiaPage'), 'DiaPage') },
      {
        path: 'rutinas/:rutinaId/dias/:diaId/agregar',
        ...pantalla(() => import('../features/rutinas/AgregarEjerciciosPage'), 'AgregarEjerciciosPage'),
      },
      { path: 'entrenar', ...pantalla(() => import('../features/entrenar/EntrenarPage'), 'EntrenarPage') },
      { path: 'progreso', ...pantalla(() => import('../features/progreso/ProgresoPage'), 'ProgresoPage') },
      { path: 'entrenamiento/:id/resumen', ...pantalla(() => import('../features/entrenar/ResumenPage'), 'ResumenPage') },
      { path: 'historial', ...pantalla(() => import('../features/historial/HistorialPage'), 'HistorialPage') },
      { path: 'historial/:id', ...pantalla(() => import('../features/historial/EntrenamientoPage'), 'EntrenamientoPage') },
      {
        path: 'historial/:id/editar',
        ...pantalla(() => import('../features/historial/EditarEntrenamientoPage'), 'EditarEntrenamientoPage'),
      },
      { path: 'records', ...pantalla(() => import('../features/historial/RecordsPage'), 'RecordsPage') },
      { path: 'ajustes', ...pantalla(() => import('../features/ajustes/AjustesPage'), 'AjustesPage') },
      { path: 'ajustes/importar', ...pantalla(() => import('../features/respaldo/ImportarPage'), 'ImportarPage') },
      { path: 'calendario', ...pantalla(() => import('../features/calendario/CalendarioPage'), 'CalendarioPage') },
      { path: 'cuerpo', ...pantalla(() => import('../features/cuerpo/CuerpoPage'), 'CuerpoPage') },
      { path: 'habitos', ...pantalla(() => import('../features/habitos/HabitosPage'), 'HabitosPage') },
      { path: 'mas', ...pantalla(() => import('../features/mas/MasPage'), 'MasPage') },
      { path: 'estilos', ...pantalla(() => import('../features/estilos/EstilosPage'), 'EstilosPage') },
      { path: 'ejercicios', ...pantalla(() => import('../features/ejercicios/EjerciciosPage'), 'EjerciciosPage') },
      { path: 'ejercicios/nuevo', ...pantalla(() => import('../features/ejercicios/EjercicioFormPage'), 'EjercicioFormPage') },
      { path: 'ejercicios/:id', ...pantalla(() => import('../features/ejercicios/EjercicioDetallePage'), 'EjercicioDetallePage') },
      { path: 'ejercicios/:id/editar', ...pantalla(() => import('../features/ejercicios/EjercicioFormPage'), 'EjercicioFormPage') },
      { path: '*', element: <InicioPage /> },
    ],
  },
  // Modo entrenamiento: pantalla completa, sin barra inferior.
  {
    path: 'entrenamiento/:id',
    hydrateFallbackElement: <Splash />,
    errorElement: <ErrorDeRuta />,
    ...pantalla(() => import('../features/entrenar/SesionPage'), 'SesionPage'),
  },
  {
    path: 'entrenamiento/:id/agregar',
    hydrateFallbackElement: <Splash />,
    errorElement: <ErrorDeRuta />,
    ...pantalla(() => import('../features/entrenar/AgregarASesionPage'), 'AgregarASesionPage'),
  },
]
