import { useLiveQuery } from 'dexie-react-hooks'
import { CircleCheck, SearchX } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'

import { Button, Card, EmptyState, PageHeader } from '../../components/ui'
import { fechaLarga } from '../../lib/formato'
import { cargarDetalle } from '../historial/consultas'
import { DetalleEntrenamiento } from '../historial/DetalleEntrenamiento'

export function ResumenPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const datos = useLiveQuery(async () => (await cargarDetalle(id)) ?? null, [id])

  if (datos === undefined) return null
  if (datos === null) {
    return (
      <>
        <PageHeader titulo="Resumen" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este entrenamiento" texto="Puede que lo hayas descartado." />
        </Card>
      </>
    )
  }
  const { entrenamiento } = datos.sesion
  if (entrenamiento.estado === 'en-curso') return <Navigate to={`/entrenamiento/${id}`} replace />

  return (
    <div className="flex flex-col gap-5 pt-2">
      <DetalleEntrenamiento
        sesion={datos.sesion}
        records={datos.records}
        cabecera={
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-blanco text-logro shadow-suave">
              <CircleCheck aria-hidden size={26} strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="text-etiqueta uppercase text-lavanda-tinta">¡Entrenamiento completado!</p>
              <h1 className="text-titulo">{entrenamiento.titulo}</h1>
              <p className="text-pie text-topo-texto">{fechaLarga(new Date(entrenamiento.inicio))}</p>
            </div>
          </div>
        }
      />
      <div className="flex flex-col gap-2">
        <Button bloque onClick={() => navigate('/', { replace: true })}>
          Volver al inicio
        </Button>
        <Button variante="discreto" bloque onClick={() => navigate('/historial', { replace: true })}>
          Ver historial
        </Button>
      </div>
    </div>
  )
}
