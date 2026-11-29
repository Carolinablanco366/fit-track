import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'

import { PageHeader, useToast } from '../../components/ui'
import { db } from '../../db/db'
import { agregarEjerciciosASesion, seriesDe } from '../../db/entrenamientos'
import { gruposSugeridos } from '../ejercicios/filtrar'
import { SelectorEjercicios } from '../ejercicios/SelectorEjercicios'

export function AgregarASesionPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const datos = useLiveQuery(async () => {
    const entrenamiento = await db.entrenamientos.get(id)
    if (!entrenamiento) return null
    const dia = entrenamiento.diaId ? await db.diasRutina.get(entrenamiento.diaId) : undefined
    return {
      entrenamiento,
      grupos: dia?.grupos ?? [],
      presentes: new Set((await seriesDe(id)).map((s) => s.ejercicioId)),
      todos: await db.ejercicios.toArray(),
    }
  }, [id])

  if (!datos) return null

  return (
    <main className="pt-seguro mx-auto max-w-md px-5">
      <PageHeader titulo="Agregar ejercicio" antetitulo={datos.entrenamiento.titulo} volver />
      <SelectorEjercicios
        ejercicios={datos.todos}
        sugeridos={gruposSugeridos(datos.grupos)}
        etiquetaSugeridos="Grupos del día"
        excluir={datos.presentes}
        textoExcluido="Ya está en el entrenamiento"
        sinBarra
        onConfirmar={async (ids) => {
          const n = await agregarEjerciciosASesion(id, ids)
          mostrar(n === 1 ? '1 ejercicio agregado' : `${n} ejercicios agregados`)
          navigate(`/entrenamiento/${id}`, { replace: true })
        }}
      />
    </main>
  )
}
