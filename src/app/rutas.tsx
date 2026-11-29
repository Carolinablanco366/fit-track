import type { RouteObject } from 'react-router'

import { AjustesPage } from '../features/ajustes/AjustesPage'
import { AppLayout } from '../components/layout/AppLayout'
import { CalendarioPage } from '../features/calendario/CalendarioPage'
import { CuerpoPage } from '../features/cuerpo/CuerpoPage'
import { EjercicioDetallePage } from '../features/ejercicios/EjercicioDetallePage'
import { EjercicioFormPage } from '../features/ejercicios/EjercicioFormPage'
import { EjerciciosPage } from '../features/ejercicios/EjerciciosPage'
import { AgregarASesionPage } from '../features/entrenar/AgregarASesionPage'
import { EntrenarPage } from '../features/entrenar/EntrenarPage'
import { ResumenPage } from '../features/entrenar/ResumenPage'
import { SesionPage } from '../features/entrenar/SesionPage'
import { EstilosPage } from '../features/estilos/EstilosPage'
import { EditarEntrenamientoPage } from '../features/historial/EditarEntrenamientoPage'
import { EntrenamientoPage } from '../features/historial/EntrenamientoPage'
import { HabitosPage } from '../features/habitos/HabitosPage'
import { HistorialPage } from '../features/historial/HistorialPage'
import { ImportarPage } from '../features/respaldo/ImportarPage'
import { RecordsPage } from '../features/historial/RecordsPage'
import { InicioPage } from '../features/inicio/InicioPage'
import { MasPage } from '../features/mas/MasPage'
import { ProgresoPage } from '../features/progreso/ProgresoPage'
import { AgregarEjerciciosPage } from '../features/rutinas/AgregarEjerciciosPage'
import { DiaPage } from '../features/rutinas/DiaPage'
import { RutinaPage } from '../features/rutinas/RutinaPage'
import { RutinasPage } from '../features/rutinas/RutinasPage'

export const rutas: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: 'rutinas', element: <RutinasPage /> },
      { path: 'rutinas/:rutinaId', element: <RutinaPage /> },
      { path: 'rutinas/:rutinaId/dias/:diaId', element: <DiaPage /> },
      { path: 'rutinas/:rutinaId/dias/:diaId/agregar', element: <AgregarEjerciciosPage /> },
      { path: 'entrenar', element: <EntrenarPage /> },
      { path: 'progreso', element: <ProgresoPage /> },
      { path: 'entrenamiento/:id/resumen', element: <ResumenPage /> },
      { path: 'historial', element: <HistorialPage /> },
      { path: 'historial/:id', element: <EntrenamientoPage /> },
      { path: 'historial/:id/editar', element: <EditarEntrenamientoPage /> },
      { path: 'records', element: <RecordsPage /> },
      { path: 'ajustes', element: <AjustesPage /> },
      { path: 'ajustes/importar', element: <ImportarPage /> },
      { path: 'calendario', element: <CalendarioPage /> },
      { path: 'cuerpo', element: <CuerpoPage /> },
      { path: 'habitos', element: <HabitosPage /> },
      { path: 'mas', element: <MasPage /> },
      { path: 'estilos', element: <EstilosPage /> },
      { path: 'ejercicios', element: <EjerciciosPage /> },
      { path: 'ejercicios/nuevo', element: <EjercicioFormPage /> },
      { path: 'ejercicios/:id', element: <EjercicioDetallePage /> },
      { path: 'ejercicios/:id/editar', element: <EjercicioFormPage /> },
      { path: '*', element: <InicioPage /> },
    ],
  },
  // Modo entrenamiento: pantalla completa, sin barra inferior.
  { path: 'entrenamiento/:id', element: <SesionPage /> },
  { path: 'entrenamiento/:id/agregar', element: <AgregarASesionPage /> },
]
