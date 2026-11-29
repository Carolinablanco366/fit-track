import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Dumbbell, Pencil, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { Button, Card, Chip, EmptyState, IconButton, PageHeader, SectionTitle, useToast } from '../../components/ui'
import { obtenerAjustes } from '../../db/ajustes'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import { actualizarDia, eliminarDia, moverEjercicioDelDia, quitarEjercicioDelDia } from '../../db/rutinas'
import { formatearDiasSemana } from '../../lib/formato'
import { cargarDia, formatearDetalle, type EjercicioPlanificado } from './consultas'
import { HojaDia, HojaPrescripcion } from './hojas'
import { OrdenControles } from './OrdenControles'

export function DiaPage() {
  const { rutinaId = '', diaId = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const datos = useLiveQuery(async () => (await cargarDia(rutinaId, diaId)) ?? null, [rutinaId, diaId])
  const ajustes = useLiveQuery(() => obtenerAjustes(), [])
  const [editandoDia, setEditandoDia] = useState(false)
  const [ordenando, setOrdenando] = useState(false)
  const [seleccion, setSeleccion] = useState<EjercicioPlanificado | null>(null)

  if (datos === undefined) return null
  if (datos === null) {
    return (
      <>
        <PageHeader titulo="Día" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este día" texto="Puede que lo hayas eliminado." />
        </Card>
      </>
    )
  }

  const { rutina, dia, ejercicios } = datos
  const semana = formatearDiasSemana(dia.diasSemana)
  const irAAgregar = () => navigate(`/rutinas/${rutina.id}/dias/${dia.id}/agregar`)

  return (
    <>
      <PageHeader
        titulo={dia.nombre}
        antetitulo={rutina.nombre}
        volver
        accion={<IconButton icono={Pencil} etiqueta="Editar día" onClick={() => setEditandoDia(true)} />}
      />

      <div className="flex flex-col gap-4">
        {(semana || dia.grupos.length > 0) && (
          <div className="-mt-2 flex flex-col gap-2">
            {semana && <p className="text-pie text-topo-texto">{semana}</p>}
            {dia.grupos.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {dia.grupos.map((g) => (
                  <Chip key={g} className="bg-malva!">
                    {NOMBRE_GRUPO[g]}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}

        {ejercicios.length === 0 ? (
          <Card>
            <EmptyState
              icono={Dumbbell}
              titulo="Sin ejercicios todavía"
              texto="Elegilos de la biblioteca o de tus ejercicios propios."
              accion={
                <Button tamano="sm" icono={Plus} onClick={irAAgregar}>
                  Agregar ejercicios
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            <SectionTitle
              accion={
                ejercicios.length > 1 && (
                  <Button tamano="sm" variante="discreto" onClick={() => setOrdenando((o) => !o)}>
                    {ordenando ? 'Listo' : 'Ordenar'}
                  </Button>
                )
              }
            >
              Ejercicios
            </SectionTitle>
            <ol
              aria-label="Ejercicios del día"
              className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave"
            >
              {ejercicios.map((e, i) => {
                const nombre = e.ejercicio?.nombre ?? 'Ejercicio'
                const contenido = (
                  <>
                    <span className="cifras grid size-8 shrink-0 place-items-center rounded-full bg-lavanda-50 text-pie font-bold text-lavanda-tinta">
                      {i + 1}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-semibold">{nombre}</span>
                      <span className="cifras text-pie text-topo-texto">{formatearDetalle(e.item, e.ejercicio)}</span>
                      {e.item.notas && <span className="text-pie text-topo-texto italic">{e.item.notas}</span>}
                    </span>
                  </>
                )
                return (
                  <li key={e.item.id}>
                    {ordenando ? (
                      <div className="flex items-center gap-3 px-4 py-3">
                        {contenido}
                        <OrdenControles
                          nombre={nombre}
                          esPrimero={i === 0}
                          esUltimo={i === ejercicios.length - 1}
                          onMover={(dir) => void moverEjercicioDelDia(e.item.id, dir)}
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSeleccion(e)}
                        className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 active:bg-fondo focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavanda-tinta"
                      >
                        {contenido}
                        <Pencil aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-topo" />
                      </button>
                    )}
                  </li>
                )
              })}
            </ol>
            {ajustes && <Recomendacion cantidad={ejercicios.length} {...ajustes.ejerciciosPorDia} />}
            {!ordenando && (
              <Button icono={Plus} bloque onClick={irAAgregar}>
                Agregar ejercicios
              </Button>
            )}
          </>
        )}
      </div>

      <HojaPrescripcion
        item={seleccion?.item ?? null}
        ejercicio={seleccion?.ejercicio}
        onCerrar={() => setSeleccion(null)}
        onGuardado={() => {
          setSeleccion(null)
          mostrar('Cambios guardados')
        }}
        onQuitar={async (item) => {
          await quitarEjercicioDelDia(item.id)
          setSeleccion(null)
          mostrar('Ejercicio quitado del día')
        }}
      />

      <HojaDia
        abierto={editandoDia}
        onCerrar={() => setEditandoDia(false)}
        titulo="Editar día"
        inicial={{ nombre: dia.nombre, grupos: dia.grupos, diasSemana: dia.diasSemana }}
        textoBoton="Guardar cambios"
        onGuardar={async (d) => {
          await actualizarDia(dia.id, d)
          setEditandoDia(false)
          mostrar('Cambios guardados')
        }}
        onEliminar={async () => {
          await eliminarDia(dia.id)
          setEditandoDia(false)
          mostrar('Día eliminado')
          navigate(`/rutinas/${rutina.id}`, { replace: true })
        }}
      />
    </>
  )
}

/** Recomendación de cantidad de ejercicios por día (configurable en Ajustes). */
function Recomendacion({ cantidad, min, max }: { cantidad: number; min: number; max: number }) {
  if (cantidad >= min && cantidad <= max) {
    return (
      <p className="-mt-1 inline-flex items-center justify-center gap-1.5 text-center text-pie text-logro-tinta">
        <Check aria-hidden size={14} strokeWidth={2.25} />
        {cantidad} ejercicios: dentro de tu recomendación de {min}–{max}
      </p>
    )
  }
  const texto =
    cantidad < min
      ? `Te recomendamos entre ${min} y ${max} ejercicios por día: ${min - cantidad === 1 ? 'falta 1' : `faltan ${min - cantidad}`}.`
      : `Tenés ${cantidad} ejercicios: más de los ${max} recomendados por día.`
  return <p className="-mt-1 text-center text-pie text-topo-texto">{texto}</p>
}
