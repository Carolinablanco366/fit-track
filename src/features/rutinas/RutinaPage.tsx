import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarPlus, ChevronRight, Copy, Ellipsis, Pencil, Plus, SearchX, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import {
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  ListGroup,
  ListItem,
  PageHeader,
  SectionTitle,
  useToast,
} from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import {
  activarRutina,
  actualizarRutina,
  agregarDia,
  duplicarRutina,
  eliminarRutina,
  moverDia,
  nombreSugeridoDia,
} from '../../db/rutinas'
import { formatearDiasSemana } from '../../lib/formato'
import { cargarRutina, type DiaCompleto } from './consultas'
import { HojaDia, HojaRutina } from './hojas'
import { OrdenControles } from './OrdenControles'

function resumenEjercicios({ ejercicios }: DiaCompleto): string {
  if (ejercicios.length === 0) return 'Sin ejercicios todavía'
  const nombres = ejercicios.map((e) => e.ejercicio?.nombre ?? 'Ejercicio')
  if (nombres.length <= 2) return nombres.join(' y ')
  return `${nombres.slice(0, 2).join(', ')} y ${nombres.length - 2} más`
}

function ContenidoDia({ datos }: { datos: DiaCompleto }) {
  const { dia, ejercicios } = datos
  const semana = formatearDiasSemana(dia.diasSemana)
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-encabezado">{dia.nombre}</h3>
          <p className="cifras text-pie text-topo-texto">
            {ejercicios.length === 1 ? '1 ejercicio' : `${ejercicios.length} ejercicios`}
            {semana && ` · ${semana}`}
          </p>
        </div>
      </div>
      {dia.grupos.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {dia.grupos.map((g) => (
            <Chip key={g}>{NOMBRE_GRUPO[g]}</Chip>
          ))}
        </div>
      )}
      <p className="text-pie text-topo-texto">{resumenEjercicios(datos)}</p>
    </>
  )
}

export function RutinaPage() {
  const { rutinaId = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const datos = useLiveQuery(async () => (await cargarRutina(rutinaId)) ?? null, [rutinaId])
  const [hoja, setHoja] = useState<null | 'opciones' | 'renombrar' | 'eliminar' | 'dia'>(null)
  const [ordenando, setOrdenando] = useState(false)
  const cerrar = () => setHoja(null)

  if (datos === undefined) return null
  if (datos === null) {
    return (
      <>
        <PageHeader titulo="Rutina" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos esta rutina" texto="Puede que la hayas eliminado." />
        </Card>
      </>
    )
  }

  const { rutina, dias } = datos
  const totalEjercicios = dias.reduce((n, d) => n + d.ejercicios.length, 0)

  return (
    <>
      <PageHeader
        titulo={rutina.nombre}
        antetitulo={rutina.activa ? 'Rutina activa' : 'Rutina'}
        volver
        accion={<IconButton icono={Ellipsis} etiqueta="Opciones de la rutina" onClick={() => setHoja('opciones')} />}
      />

      <div className="flex flex-col gap-4">
        <p className="cifras -mt-3 text-pie text-topo-texto">
          {dias.length === 1 ? '1 día' : `${dias.length} días`} ·{' '}
          {totalEjercicios === 1 ? '1 ejercicio' : `${totalEjercicios} ejercicios`}
        </p>

        {rutina.notas && (
          <Card variante="suave">
            <p className="text-cuerpo whitespace-pre-line">{rutina.notas}</p>
          </Card>
        )}

        {dias.length === 0 ? (
          <Card>
            <EmptyState
              icono={CalendarPlus}
              titulo="Agregá el primer día"
              texto="Por ejemplo: Día A · Glúteos e isquios, Día B · Espalda y hombros."
              accion={
                <Button tamano="sm" icono={Plus} onClick={() => setHoja('dia')}>
                  Agregar día
                </Button>
              }
            />
          </Card>
        ) : (
          <>
            <SectionTitle
              accion={
                dias.length > 1 && (
                  <Button tamano="sm" variante="discreto" onClick={() => setOrdenando((o) => !o)}>
                    {ordenando ? 'Listo' : 'Ordenar'}
                  </Button>
                )
              }
            >
              Días
            </SectionTitle>
            <ul aria-label="Días de la rutina" className="flex flex-col gap-3">
              {dias.map((d, i) => (
                <li key={d.dia.id}>
                  {ordenando ? (
                    <Card className="flex items-center gap-3">
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <ContenidoDia datos={d} />
                      </div>
                      <OrdenControles
                        nombre={d.dia.nombre}
                        esPrimero={i === 0}
                        esUltimo={i === dias.length - 1}
                        onMover={(dir) => void moverDia(d.dia.id, dir)}
                      />
                    </Card>
                  ) : (
                    <Link
                      to={`/rutinas/${rutina.id}/dias/${d.dia.id}`}
                      className="block rounded-tarjeta transition duration-200 ease-suave active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta"
                    >
                      <Card className="relative flex flex-col gap-2 pr-12">
                        <ContenidoDia datos={d} />
                        <ChevronRight
                          aria-hidden
                          size={20}
                          strokeWidth={1.75}
                          className="absolute top-6 right-5 text-topo"
                        />
                      </Card>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            {!ordenando && (
              <Button variante="secundario" icono={Plus} bloque onClick={() => setHoja('dia')}>
                Agregar día
              </Button>
            )}
          </>
        )}
      </div>

      <BottomSheet abierto={hoja === 'opciones'} onCerrar={cerrar} titulo="Opciones de la rutina">
        <ListGroup className="mb-2 shadow-none ring-1 ring-niebla">
          <ListItem icono={Pencil} titulo="Editar nombre y notas" onClick={() => setHoja('renombrar')} />
          {!rutina.activa && (
            <ListItem
              icono={Star}
              titulo="Usar como rutina activa"
              subtitulo="Se usa para sugerirte el próximo entrenamiento"
              onClick={async () => {
                await activarRutina(rutina.id)
                cerrar()
                mostrar('Rutina activa actualizada')
              }}
            />
          )}
          <ListItem
            icono={Copy}
            titulo="Duplicar rutina"
            onClick={async () => {
              const copia = await duplicarRutina(rutina.id)
              cerrar()
              mostrar('Rutina duplicada')
              navigate(`/rutinas/${copia.id}`)
            }}
          />
          <ListItem icono={Trash2} titulo="Eliminar rutina" onClick={() => setHoja('eliminar')} />
        </ListGroup>
      </BottomSheet>

      <HojaRutina
        abierto={hoja === 'renombrar'}
        onCerrar={cerrar}
        titulo="Editar rutina"
        inicial={{ nombre: rutina.nombre, notas: rutina.notas }}
        textoBoton="Guardar cambios"
        onGuardar={async (d) => {
          await actualizarRutina(rutina.id, d)
          cerrar()
          mostrar('Cambios guardados')
        }}
      />

      <BottomSheet abierto={hoja === 'eliminar'} onCerrar={cerrar} titulo="¿Eliminar esta rutina?">
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-cuerpo text-topo-texto">
            Se va a eliminar <strong className="font-semibold text-carbon">{rutina.nombre}</strong> con todos sus días.
            Tus ejercicios y tus entrenamientos registrados no se pierden.
          </p>
          <Button
            variante="peligro"
            bloque
            onClick={async () => {
              const r = await eliminarRutina(rutina.id)
              cerrar()
              mostrar(r === 'eliminada' ? 'Rutina eliminada' : 'Rutina archivada')
              navigate('/rutinas', { replace: true })
            }}
          >
            Sí, eliminar rutina
          </Button>
          <Button variante="discreto" bloque onClick={cerrar}>
            Cancelar
          </Button>
        </div>
      </BottomSheet>

      <HojaDia
        abierto={hoja === 'dia'}
        onCerrar={cerrar}
        titulo="Nuevo día"
        inicial={{ nombre: nombreSugeridoDia(dias.length), grupos: [], diasSemana: [] }}
        textoBoton="Agregar día"
        onGuardar={async (d) => {
          const dia = await agregarDia(rutina.id, d)
          cerrar()
          mostrar('Día agregado')
          navigate(`/rutinas/${rutina.id}/dias/${dia.id}`)
        }}
      />
    </>
  )
}
