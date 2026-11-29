import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'

import {
  Button,
  Chip,
  EmptyState,
  IconButton,
  ListGroup,
  ListItem,
  PageHeader,
  SearchField,
  SegmentedControl,
} from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO } from '../../db/catalogos'
import { db } from '../../db/db'
import {
  EQUIPAMIENTOS,
  GRUPOS_MUSCULARES,
  type Equipamiento,
  type GrupoMuscular,
  type OrigenEjercicio,
} from '../../db/tipos'
import { filtrarEjercicios, type Filtros } from './filtrar'

const filaChips = '-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]'

/** Los filtros viven en la URL: se conservan al entrar a un ejercicio y volver. */
function useFiltros(): [Filtros, (cambios: Partial<Filtros>) => void] {
  const [params, setParams] = useSearchParams()
  const filtros: Filtros = {
    texto: params.get('q') ?? '',
    grupo: (GRUPOS_MUSCULARES as readonly string[]).includes(params.get('grupo') ?? '')
      ? (params.get('grupo') as GrupoMuscular)
      : null,
    equipamiento: (EQUIPAMIENTOS as readonly string[]).includes(params.get('equipo') ?? '')
      ? (params.get('equipo') as Equipamiento)
      : null,
    origen: (['biblioteca', 'propio'] as const).find((o) => o === params.get('origen')) ?? 'todos',
  }
  const actualizar = (cambios: Partial<Filtros>) => {
    const f = { ...filtros, ...cambios }
    const nuevos = new URLSearchParams()
    if (f.texto) nuevos.set('q', f.texto)
    if (f.grupo) nuevos.set('grupo', f.grupo)
    if (f.equipamiento) nuevos.set('equipo', f.equipamiento)
    if (f.origen !== 'todos') nuevos.set('origen', f.origen)
    setParams(nuevos, { replace: true })
  }
  return [filtros, actualizar]
}

export function EjerciciosPage() {
  const navigate = useNavigate()
  const [filtros, actualizar] = useFiltros()
  const ejercicios = useLiveQuery(() => db.ejercicios.toArray(), [])
  const resultados = useMemo(() => (ejercicios ? filtrarEjercicios(ejercicios, filtros) : []), [ejercicios, filtros])

  const hayFiltros = filtros.texto !== '' || filtros.grupo !== null || filtros.equipamiento !== null
  const soloPropiosVacio = filtros.origen === 'propio' && !hayFiltros && resultados.length === 0

  return (
    <>
      <PageHeader
        titulo="Ejercicios"
        volver
        accion={
          <IconButton
            icono={Plus}
            etiqueta="Nuevo ejercicio"
            variante="primario"
            onClick={() => navigate('/ejercicios/nuevo')}
          />
        }
      />

      <div className="flex flex-col gap-4">
        <SearchField
          etiqueta="Buscar ejercicio"
          placeholder="Buscar por nombre"
          valor={filtros.texto}
          onChange={(texto) => actualizar({ texto })}
        />

        <SegmentedControl<OrigenEjercicio | 'todos'>
          etiqueta="Origen"
          valor={filtros.origen}
          onChange={(origen) => actualizar({ origen })}
          opciones={[
            { valor: 'todos', etiqueta: 'Todos' },
            { valor: 'biblioteca', etiqueta: 'Biblioteca' },
            { valor: 'propio', etiqueta: 'Propios' },
          ]}
        />

        <div role="group" aria-label="Grupo muscular" className={filaChips}>
          <Chip seleccionado={filtros.grupo === null} onClick={() => actualizar({ grupo: null })}>
            Todos los grupos
          </Chip>
          {GRUPOS_MUSCULARES.map((g) => (
            <Chip
              key={g}
              seleccionado={filtros.grupo === g}
              onClick={() => actualizar({ grupo: filtros.grupo === g ? null : g })}
            >
              {NOMBRE_GRUPO[g]}
            </Chip>
          ))}
        </div>

        <div role="group" aria-label="Equipamiento" className={filaChips}>
          <Chip seleccionado={filtros.equipamiento === null} onClick={() => actualizar({ equipamiento: null })}>
            Todo el equipo
          </Chip>
          {EQUIPAMIENTOS.map((e) => (
            <Chip
              key={e}
              seleccionado={filtros.equipamiento === e}
              onClick={() => actualizar({ equipamiento: filtros.equipamiento === e ? null : e })}
            >
              {NOMBRE_EQUIPAMIENTO[e]}
            </Chip>
          ))}
        </div>

        {ejercicios && (
          <p aria-live="polite" className="cifras text-pie text-topo-texto">
            {resultados.length === 1 ? '1 ejercicio' : `${resultados.length} ejercicios`}
          </p>
        )}

        {ejercicios && resultados.length > 0 && (
          <ListGroup etiqueta="Resultados">
            {resultados.map((e) => (
              <ListItem
                key={e.id}
                a={`/ejercicios/${e.id}`}
                titulo={e.nombre}
                subtitulo={`${NOMBRE_GRUPO[e.grupoPrincipal]} · ${NOMBRE_EQUIPAMIENTO[e.equipamiento]}`}
                final={e.origen === 'propio' ? <Chip className="bg-malva-50!">Propio</Chip> : undefined}
              />
            ))}
          </ListGroup>
        )}

        {ejercicios && resultados.length === 0 && (
          <div className="rounded-tarjeta bg-blanco shadow-suave">
            {soloPropiosVacio ? (
              <EmptyState
                icono={Plus}
                titulo="Todavía no creaste ejercicios"
                texto="Sumá tus propios ejercicios para usarlos en tus rutinas. La biblioteca no se modifica."
                accion={
                  <Button tamano="sm" icono={Plus} onClick={() => navigate('/ejercicios/nuevo')}>
                    Crear ejercicio
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icono={SearchX}
                titulo="Sin resultados"
                texto="Probá con otro nombre o quitá algún filtro."
                accion={
                  <Button
                    tamano="sm"
                    variante="secundario"
                    onClick={() => actualizar({ texto: '', grupo: null, equipamiento: null, origen: 'todos' })}
                  >
                    Limpiar filtros
                  </Button>
                }
              />
            )}
          </div>
        )}
      </div>
    </>
  )
}
