import { useLiveQuery } from 'dexie-react-hooks'
import { SearchX } from 'lucide-react'
import { useNavigate, useParams } from 'react-router'

import { Card, EmptyState, PageHeader, useToast } from '../../components/ui'
import { db } from '../../db/db'
import { agregarEjerciciosAlDia } from '../../db/rutinas'
import { gruposSugeridos } from '../ejercicios/filtrar'
import { SelectorEjercicios } from '../ejercicios/SelectorEjercicios'
import { cargarDia } from './consultas'

export function AgregarEjerciciosPage() {
  const { rutinaId = '', diaId = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const datos = useLiveQuery(
    async () => {
      const dia = await cargarDia(rutinaId, diaId)
      return dia ? { ...dia, todos: await db.ejercicios.toArray() } : null
    },
    [rutinaId, diaId],
  )

  if (datos === undefined) return null
  if (datos === null) {
    return (
      <>
        <PageHeader titulo="Agregar ejercicios" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este día" texto="Puede que lo hayas eliminado." />
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader titulo="Agregar ejercicios" antetitulo={datos.dia.nombre} volver />
      <SelectorEjercicios
        ejercicios={datos.todos}
        sugeridos={gruposSugeridos(datos.dia.grupos)}
        etiquetaSugeridos="Grupos del día"
        excluir={new Set(datos.ejercicios.map((e) => e.item.ejercicioId))}
        textoExcluido="Ya está en este día"
        onConfirmar={async (ids) => {
          const n = await agregarEjerciciosAlDia(datos.dia.id, ids)
          mostrar(n === 1 ? '1 ejercicio agregado' : `${n} ejercicios agregados`)
          navigate(`/rutinas/${rutinaId}/dias/${diaId}`, { replace: true })
        }}
      />
    </>
  )
}
