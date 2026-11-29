import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Droplet, Moon, Ruler, Scale, Trophy, Zap } from 'lucide-react'
import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router'

import { Card, IconButton, PageHeader, SectionTitle } from '../../components/ui'
import { construirMes, type DiaCalendario } from '../../db/calendario'
import { NOMBRE_ZONA } from '../../db/cuerpo'
import { claveDia } from '../../db/estadisticas'
import { NOMBRE_ENERGIA } from '../../db/habitos'
import type { ZonaMedida } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { fechaLarga, formatearDuracion, formatearNumero } from '../../lib/formato'
import { cargarCalendario } from './consultas'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const CABECERA = [
  ['L', 'lunes'],
  ['M', 'martes'],
  ['M', 'miércoles'],
  ['J', 'jueves'],
  ['V', 'viernes'],
  ['S', 'sábado'],
  ['D', 'domingo'],
] as const

/** Tonos de actividad: niebla → malva → lavanda (escala de un solo matiz, de claro a intenso). */
const TONOS = ['bg-niebla/40', 'bg-malva-50', 'bg-malva', 'bg-lavanda'] as const
const NOMBRE_NIVEL = ['Sin entrenamiento', 'Actividad suave', 'Actividad media', 'Actividad intensa']

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
const aFecha = (f: string) => new Date(`${f}T12:00`)

function leerMes(param: string | null, hoy: Date): [number, number] {
  const m = param?.match(/^(\d{4})-(\d{2})$/)
  if (m) {
    const anio = Number(m[1])
    const mes = Number(m[2]) - 1
    if (mes >= 0 && mes < 12 && (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes <= hoy.getMonth()))) {
      return [anio, mes]
    }
  }
  return [hoy.getFullYear(), hoy.getMonth()]
}
const claveMes = (anio: number, mes: number) => `${anio}-${String(mes + 1).padStart(2, '0')}`

function DetalleDia({ fecha, datos, ejerciciosPor }: { fecha: string; datos?: DiaCalendario; ejerciciosPor: Map<string, string[]> }) {
  const futuro = fecha > claveDia(new Date())
  const h = datos?.habitos
  return (
    <Card className="flex flex-col gap-4" aria-label={`Detalle del ${fechaLarga(aFecha(fecha))}`}>
      <div>
        <p className="text-etiqueta uppercase text-lavanda-tinta">{fecha === claveDia(new Date()) ? 'Hoy' : 'Día elegido'}</p>
        <h2 className="text-encabezado">{fechaLarga(aFecha(fecha))}</h2>
      </div>

      {datos?.entrenamientos.length ? (
        <ul aria-label="Entrenamientos del día" className="flex flex-col gap-2">
          {datos.entrenamientos.map(({ entrenamiento, resumen, records }) => (
            <li key={entrenamiento.id}>
              <Link
                to={`/historial/${entrenamiento.id}`}
                className="flex items-center gap-3 rounded-interno bg-fondo px-4 py-3 active:bg-niebla/60"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{entrenamiento.titulo}</span>
                  <span className="cifras text-pie text-topo-texto">
                    {formatearDuracion(resumen.duracionSeg)} · {formatearNumero(resumen.volumenKg)} kg ·{' '}
                    {plural(resumen.seriesCompletadas, 'serie', 'series')}
                  </span>
                  <span className="truncate text-pie text-topo-texto">{(ejerciciosPor.get(entrenamiento.id) ?? []).join(' · ')}</span>
                </span>
                {records > 0 && (
                  <span className="cifras inline-flex shrink-0 items-center gap-1 text-pie font-semibold text-logro-tinta" aria-label={plural(records, 'récord', 'récords')}>
                    <Trophy aria-hidden size={14} strokeWidth={2} />
                    {records}
                  </span>
                )}
                <ChevronRight aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-topo" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-cuerpo text-topo-texto">
          {futuro ? 'Todavía no llegó este día.' : 'Día de descanso: sin entrenamientos registrados.'}
        </p>
      )}

      {(datos?.peso || datos?.medidas) && (
        <div className="flex flex-col gap-2">
          <SectionTitle>Cuerpo</SectionTitle>
          {datos.peso && (
            <p className="flex items-center gap-2 text-cuerpo">
              <Scale aria-hidden size={16} strokeWidth={1.75} className="text-lavanda-tinta" />
              <span className="cifras font-semibold">{formatearNumero(datos.peso.pesoKg)} kg</span>
            </p>
          )}
          {datos.medidas && (
            <p className="flex items-start gap-2 text-pie">
              <Ruler aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-lavanda-tinta" />
              <span className="cifras">
                {Object.entries(datos.medidas.valoresCm)
                  .map(([z, v]) => `${NOMBRE_ZONA[z as ZonaMedida]} ${formatearNumero(v)} cm`)
                  .join(' · ')}
              </span>
            </p>
          )}
        </div>
      )}

      {!futuro && (
        <div className="flex flex-col gap-2">
          <SectionTitle
            accion={
              <Link to={`/habitos?fecha=${fecha}`} className="area-toque py-2 text-pie font-semibold text-lavanda-tinta">
                {h ? 'Editar' : 'Registrar'}
              </Link>
            }
          >
            Hábitos
          </SectionTitle>
          {h ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                [Droplet, 'Agua', h.aguaMl !== undefined ? `${formatearNumero(h.aguaMl / 1000)} l` : '—'],
                [Moon, 'Sueño', h.suenoHoras !== undefined ? `${formatearNumero(h.suenoHoras)} h` : '—'],
                [Zap, 'Energía', h.energia ? NOMBRE_ENERGIA[h.energia - 1] : '—'],
              ].map(([Icono, nombre, valor]) => {
                const I = Icono as typeof Droplet
                return (
                  <div key={nombre as string} className="flex flex-col items-center gap-0.5 rounded-interno bg-fondo px-2 py-2">
                    <I aria-hidden size={15} strokeWidth={1.75} className="text-lavanda-tinta" />
                    <span className="text-etiqueta uppercase text-topo-texto">{nombre as string}</span>
                    <span className="cifras text-pie font-semibold">{valor as string}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-pie text-topo-texto">Sin hábitos registrados.</p>
          )}
          {h?.nota && <p className="text-pie text-topo-texto italic">“{h.nota}”</p>}
        </div>
      )}
    </Card>
  )
}

export function CalendarioPage() {
  const hoy = new Date()
  const [params, setParams] = useSearchParams()
  const [anio, mes] = leerMes(params.get('mes'), hoy)
  const esMesActual = anio === hoy.getFullYear() && mes === hoy.getMonth()
  const diaParam = params.get('dia')
  const elegido =
    diaParam && diaParam.startsWith(claveMes(anio, mes)) ? diaParam : esMesActual ? claveDia(hoy) : null
  const datos = useLiveQuery(() => cargarCalendario(anio, mes), [anio, mes])
  const inicioToque = useRef<{ x: number; y: number } | null>(null)

  const irAMes = (delta: number) => {
    const d = new Date(anio, mes + delta, 1)
    if (d > new Date(hoy.getFullYear(), hoy.getMonth(), 1)) return
    setParams({ mes: claveMes(d.getFullYear(), d.getMonth()) }, { replace: true })
  }
  const elegir = (fecha: string) => setParams({ mes: claveMes(anio, mes), dia: fecha }, { replace: true })

  const semanas = construirMes(anio, mes)
  const r = datos?.resumen

  return (
    <>
      <PageHeader titulo="Calendario" volver />
      <div className="flex flex-col gap-5">
        <Card className="flex flex-col gap-4 px-3">
          <div className="flex items-center justify-between px-1">
            <IconButton icono={ChevronLeft} etiqueta="Mes anterior" variante="plano" tamano={40} onClick={() => irAMes(-1)} />
            <h2 className="text-encabezado" aria-live="polite">
              {MESES[mes]} {anio}
            </h2>
            <IconButton
              icono={ChevronRight}
              etiqueta="Mes siguiente"
              variante="plano"
              tamano={40}
              disabled={esMesActual}
              onClick={() => irAMes(1)}
            />
          </div>

          <table
            className="w-full table-fixed border-separate border-spacing-1 touch-pan-y"
            aria-label={`Actividad de ${MESES[mes]?.toLowerCase()} ${anio}`}
            onPointerDown={(e) => (inicioToque.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={(e) => {
              const ini = inicioToque.current
              inicioToque.current = null
              if (!ini) return
              const dx = e.clientX - ini.x
              if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - ini.y) * 1.5) irAMes(dx < 0 ? 1 : -1)
            }}
          >
            <thead>
              <tr>
                {CABECERA.map(([letra, nombre]) => (
                  <th key={nombre} scope="col" abbr={nombre} className="pb-1 text-etiqueta text-topo-texto">
                    {letra}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {semanas.map((semana) => (
                <tr key={semana[0]!.fecha}>
                  {semana.map((celda) => {
                    if (!celda.delMes) return <td key={celda.fecha} aria-hidden />
                    const d = datos?.dias.get(celda.fecha)
                    const nivel = d?.nivel ?? 0
                    const esHoy = celda.fecha === claveDia(hoy)
                    const futuro = celda.fecha > claveDia(hoy)
                    const activo = elegido === celda.fecha
                    const descripcion = [
                      fechaLarga(aFecha(celda.fecha)),
                      d?.entrenamientos.length
                        ? `${plural(d.entrenamientos.length, 'entrenamiento', 'entrenamientos')}, ${plural(d.series, 'serie', 'series')}`
                        : 'sin entrenamiento',
                      d?.otrosRegistros ? 'con registros de cuerpo o hábitos' : '',
                    ]
                      .filter(Boolean)
                      .join(', ')
                    return (
                      <td key={celda.fecha} className="p-0">
                        <button
                          type="button"
                          aria-label={descripcion}
                          aria-pressed={activo}
                          onClick={() => elegir(celda.fecha)}
                          className={cn(
                            'relative grid aspect-square w-full place-items-center rounded-interno transition duration-150 active:scale-95',
                            'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lavanda-tinta',
                            futuro ? 'bg-transparent text-topo-texto' : TONOS[nivel],
                            esHoy && 'ring-2 ring-lavanda-tinta ring-inset',
                            activo && 'shadow-suave ring-2 ring-carbon ring-inset',
                          )}
                        >
                          <span className={cn('cifras text-pie', nivel > 0 ? 'font-bold text-carbon' : 'font-medium')}>
                            {celda.dia}
                          </span>
                          {d?.otrosRegistros && (
                            <span aria-hidden className="absolute bottom-1 size-1 rounded-full bg-topo-texto" />
                          )}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[0.6875rem] text-topo-texto">
            <span className="flex items-center gap-1.5" aria-label="Escala de actividad: de menos a más">
              Menos
              {TONOS.map((t, i) => (
                <span key={t} title={NOMBRE_NIVEL[i]} className={cn('size-3.5 rounded-[4px]', t)} />
              ))}
              Más
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-topo-texto" /> Cuerpo o hábitos
            </span>
          </div>
        </Card>

        {r && (
          <section aria-label="Resumen del mes" className="grid grid-cols-3 gap-2">
            {[
              ['Días', String(r.diasEntrenados)],
              ['Series', String(r.series)],
              ['Récords', String(r.records)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-tarjeta bg-blanco px-3 py-3 text-center shadow-suave">
                <p className="text-etiqueta uppercase text-topo-texto">{k}</p>
                <p className="cifras text-[1.375rem] leading-7 font-bold">{v}</p>
              </div>
            ))}
          </section>
        )}

        {elegido && datos && <DetalleDia fecha={elegido} datos={datos.dias.get(elegido)} ejerciciosPor={datos.ejerciciosPor} />}
      </div>
    </>
  )
}
