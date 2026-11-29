import { Check, SearchX } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { Button, Card, Chip, EmptyState, SearchField } from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO } from '../../db/catalogos'
import { GRUPOS_MUSCULARES, type Ejercicio, type GrupoMuscular } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { FILTROS_INICIALES, filtrarEjercicios } from './filtrar'

type FiltroGrupo = 'sugeridos' | 'todos' | GrupoMuscular

type SelectorEjerciciosProps = {
  ejercicios: Ejercicio[]
  /** Grupos con los que arranca filtrado (por ejemplo, los del día). */
  sugeridos: GrupoMuscular[]
  etiquetaSugeridos: string
  /** Ejercicios que ya están y no se pueden volver a elegir. */
  excluir: Set<string>
  textoExcluido: string
  onConfirmar: (ids: string[]) => Promise<void>
  /** Pantalla sin barra de navegación inferior (modo entrenamiento). */
  sinBarra?: boolean
}

/** Lista con búsqueda, filtro por grupo y selección múltiple. */
export function SelectorEjercicios({
  ejercicios,
  sugeridos,
  etiquetaSugeridos,
  excluir,
  textoExcluido,
  onConfirmar,
  sinBarra = false,
}: SelectorEjerciciosProps) {
  const [texto, setTexto] = useState('')
  const [grupo, setGrupo] = useState<FiltroGrupo>(sugeridos.length > 0 ? 'sugeridos' : 'todos')
  const [elegidos, setElegidos] = useState<string[]>([])
  const [guardando, setGuardando] = useState(false)

  const resultados = useMemo(() => {
    const base = filtrarEjercicios(ejercicios, { ...FILTROS_INICIALES, texto })
    if (grupo === 'todos') return base
    if (grupo === 'sugeridos') return base.filter((e) => sugeridos.includes(e.grupoPrincipal))
    return base.filter((e) => e.grupoPrincipal === grupo)
  }, [ejercicios, texto, grupo, sugeridos])

  const alternar = (id: string) => setElegidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  const confirmar = async () => {
    setGuardando(true)
    try {
      await onConfirmar(elegidos)
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-4 pb-20">
        <SearchField etiqueta="Buscar ejercicio" placeholder="Buscar por nombre" valor={texto} onChange={setTexto} />

        <div
          role="group"
          aria-label="Grupo muscular"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]"
        >
          {sugeridos.length > 0 && (
            <Chip seleccionado={grupo === 'sugeridos'} onClick={() => setGrupo('sugeridos')}>
              {etiquetaSugeridos}
            </Chip>
          )}
          <Chip seleccionado={grupo === 'todos'} onClick={() => setGrupo('todos')}>
            Todos
          </Chip>
          {GRUPOS_MUSCULARES.map((g) => (
            <Chip key={g} seleccionado={grupo === g} onClick={() => setGrupo(g)}>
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
              const yaEsta = excluir.has(e.id)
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
                        {yaEsta ? textoExcluido : `${NOMBRE_GRUPO[e.grupoPrincipal]} · ${NOMBRE_EQUIPAMIENTO[e.equipamiento]}`}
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
          <Link to="/ejercicios/nuevo" className="area-toque inline-block py-2 font-semibold text-lavanda-tinta underline-offset-2 active:underline">
            Crear ejercicio
          </Link>
        </p>
      </div>

      <div
        className={cn(
          'fixed inset-x-0 z-30 flex justify-center px-5',
          sinBarra ? 'bottom-[calc(env(safe-area-inset-bottom)+1rem)]' : 'bottom-[calc(env(safe-area-inset-bottom)+5.25rem)]',
        )}
      >
        <Button className="w-full max-w-md" disabled={elegidos.length === 0 || guardando} onClick={confirmar}>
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
