import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, SearchX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'

import { BottomSheet, Button, Card, EmptyState, IconButton, PageHeader, useToast } from '../../components/ui'
import { eliminarEntrenamiento } from '../../db/historial'
import { fechaLarga } from '../../lib/formato'
import { cargarDetalle } from './consultas'
import { DetalleEntrenamiento } from './DetalleEntrenamiento'

const hora = (t: number) => new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit' }).format(t)

export function EntrenamientoPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const datos = useLiveQuery(async () => (await cargarDetalle(id)) ?? null, [id])
  const [confirmar, setConfirmar] = useState(false)

  if (datos === undefined) return null
  if (datos === null) {
    return (
      <>
        <PageHeader titulo="Entrenamiento" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este entrenamiento" texto="Puede que lo hayas eliminado." />
        </Card>
      </>
    )
  }
  const { entrenamiento } = datos.sesion
  if (entrenamiento.estado === 'en-curso') return <Navigate to={`/entrenamiento/${id}`} replace />

  return (
    <>
      <PageHeader
        titulo={entrenamiento.titulo}
        antetitulo={`${fechaLarga(new Date(entrenamiento.inicio))} · ${hora(entrenamiento.inicio)}`}
        volver
        accion={<IconButton icono={Pencil} etiqueta="Editar entrenamiento" onClick={() => navigate(`/historial/${id}/editar`)} />}
      />
      <div className="flex flex-col gap-5">
        <DetalleEntrenamiento
          sesion={datos.sesion}
          records={datos.records}
          cabecera={<p className="text-etiqueta uppercase text-lavanda-tinta">Resumen</p>}
        />
        <Button variante="peligro" icono={Trash2} bloque onClick={() => setConfirmar(true)}>
          Eliminar entrenamiento
        </Button>
      </div>

      <BottomSheet abierto={confirmar} onCerrar={() => setConfirmar(false)} titulo="¿Eliminar este entrenamiento?">
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-cuerpo text-topo-texto">
            Se borran todas sus series. Tus récords se recalculan sin este entrenamiento.
          </p>
          <Button
            variante="peligro"
            bloque
            onClick={async () => {
              await eliminarEntrenamiento(id)
              setConfirmar(false)
              mostrar('Entrenamiento eliminado')
              navigate('/historial', { replace: true })
            }}
          >
            Sí, eliminar
          </Button>
          <Button variante="discreto" bloque onClick={() => setConfirmar(false)}>
            Cancelar
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
