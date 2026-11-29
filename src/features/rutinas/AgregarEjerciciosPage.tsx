import { useLiveQuery } from 'dexie-react-hooks'
import { Check, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import { Button, Card, Chip, EmptyState, PageHeader, SearchField, useToast } from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO } from '../../db/catalogos'
import { db } from '../../db/db'
import { agregarEjerciciosAlDia } from '../../db/rutinas'
import { GRUPOS_MUSCULARES, type GrupoMuscular } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { FILTROS_INICIALES, filtrarEjercicios } from '../ejercicios/filtrar'
import { cargarDia } from './consultas'

type FiltroGrupo = 'dia' | 'todos' | GrupoMuscular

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
  const [texto, setTexto] = useState('')
  const [grupo, setGrupo] = useState<FiltroGrupo | null>(null)
  const [elegidos, setElegidos] = useState<string[]>([])
  const [guardando, setGuardando] = useState(false)

  const gruposDia = datos?.dia.grupos ?? []
  const filtroGrupo: FiltroGrupo = grupo ?? (gruposDia.length > 0 ? 'dia' : 'todos')

  const resultados = useMemo(() => {
    if (!datos) return []
    const base = filtrarEjercicios(datos.todos, { ...FILTROS_INICIALES, texto })
    if (filtroGrupo === 'todos') return base
    if (filtroGrupo === 'dia') return base.filter((e) => gruposDia.includes(e.grupoPrincipal))
    return base.filter((e) => e.grupoPrincipal === filtroGrupo)
  }, [datos, texto, filtroGrupo, gruposDia])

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

  const enDia = new Set(datos.ejercicios.map((e) => e.item.ejercicioId))
  const alternar = (id: string) =>
    setElegidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  const agregar = async () => {
    setGuardando(true)
    try {
      const n = await agregarEjerciciosAlDia(datos.dia.id, elegidos)
      mostrar(n === 1 ? '1 ejercicio agregado' : `${n} ejercicios agregados`)
      navigate(`/rutinas/${rutinaId}/dias/${diaId}`, { replace: true })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader titulo="Agregar ejercicios" antetitulo={datos.dia.nombre} volver />

      <div className="flex flex-col gap-4 pb-20">
        <SearchField etiqueta="Buscar ejercicio" placeholder="Buscar por nombre" valor={texto} onChange={setTexto} />

        <div role="group" aria-label="Grupo muscular" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {gruposDia.length > 0 && (
            <Chip seleccionado={filtroGrupo === 'dia'} onClick={() => setGrupo('dia')}>
              Grupos del día
            </Chip>
          )}
          <Chip seleccionado={filtroGrupo === 'todos'} onClick={() => setGrupo('todos')}>
            Todos
          </Chip>
          {GRUPOS_MUSCULARES.map((g) => (
            <Chip key={g} seleccionado={filtroGrupo === g} onClick={() => setGrupo(g)}>
              {NOMBRE_GRUPO[g]}
            </Chip>
          ))}
        </div>

        {resultados.length === 0 ? (
          <Card>
            <EmptyState icono={SearchX} titulo="Sin resultados" texto="Probá con otro nombre u otro grupo." />
          </Card>
        ) : (
          <ul
            aria-label="Ejercicios disponibles"
            className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave"
          >
            {resultados.map((e) => {
              const yaEsta = enDia.has(e.id)
              const elegido = elegidos.includes(e.id)
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    aria-pressed={yaEsta ? undefined : elegido}
                    disabled={yaEsta}
                    onClick={() => alternar(e.id)}
                    className={cn(
                      'flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150',
                      'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavanda-tinta',
                      elegido ? 'bg-lavanda-50' : 'active:bg-fondo',
                      yaEsta && 'opacity-60',
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-semibold">{e.nombre}</span>
                      <span className="text-pie text-topo-texto">
                        {yaEsta
                          ? 'Ya está en este día'
                          : `${NOMBRE_GRUPO[e.grupoPrincipal]} · ${NOMBRE_EQUIPAMIENTO[e.equipamiento]}`}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-150',
                        elegido || yaEsta ? 'bg-lavanda text-carbon' : 'ring-2 ring-niebla ring-inset',
                      )}
                    >
                      {(elegido || yaEsta) && <Check size={16} strokeWidth={2.5} />}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <p className="text-center text-pie text-topo-texto">
          ¿No está el que buscás?{' '}
          <Link to="/ejercicios/nuevo" className="font-semibold text-lavanda-tinta underline-offset-2 active:underline">
            Crear ejercicio
          </Link>
        </p>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-30 flex justify-center px-5">
        <Button className="w-full max-w-md" disabled={elegidos.length === 0 || guardando} onClick={agregar}>
          {elegidos.length === 0
            ? 'Elegí ejercicios'
            : elegidos.length === 1
              ? 'Agregar 1 ejercicio'
              : `Agregar ${elegidos.length} ejercicios`}
        </Button>
      </div>
    </>
  )
}
