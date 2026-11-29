import { useLiveQuery } from 'dexie-react-hooks'
import { ChartLine, ChevronDown, History, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'

import { BarrasHorizontales, GraficoBarras, GraficoLinea, TarjetaGrafico } from '../../components/charts'
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ListGroup,
  ListItem,
  PageHeader,
  SearchField,
  SectionTitle,
  SegmentedControl,
  StatTile,
} from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import { variacion } from '../../db/estadisticas'
import type { MetricaFuerza, Periodo } from '../../db/periodos'
import { fechaCorta, formatearCompacto, formatearDuracion, formatearNumero, formatearSegundos } from '../../lib/formato'
import { normalizar } from '../../lib/texto'
import { GRUPOS_PIERNA } from '../ejercicios/filtrar'
import { cargarProgreso } from './consultas'

const PERIODOS = [
  { valor: 'semana', etiqueta: 'Semana' },
  { valor: 'mes', etiqueta: 'Mes' },
  { valor: 'anio', etiqueta: 'Año' },
] as const
const TEXTO_PERIODO: Record<Periodo, string> = { semana: 'esta semana', mes: 'las últimas 4 semanas', anio: 'los últimos 12 meses' }
const COMPARACION: Record<Periodo, string> = { semana: 'vs. semana pasada', mes: 'vs. 4 semanas anteriores', anio: 'vs. 12 meses anteriores' }

const NOMBRE_METRICA: Record<MetricaFuerza, string> = {
  peso: 'Peso máx.',
  rm: '1RM est.',
  volumen: 'Volumen',
  reps: 'Repeticiones',
  duracion: 'Duración',
}
const kg = (v: number) => `${formatearNumero(v)} kg`
const formatoMetrica: Record<MetricaFuerza, (v: number) => string> = {
  peso: kg,
  rm: kg,
  volumen: kg,
  reps: (v) => `${v} reps`,
  duracion: formatearSegundos,
}

export function ProgresoPage() {
  const [params, setParams] = useSearchParams()
  const periodoElegido = (PERIODOS.find((p) => p.valor === params.get('periodo'))?.valor ?? 'mes') as Periodo
  const ejercicioId = params.get('ejercicio')
  const metricaParam = params.get('metrica') as MetricaFuerza | null
  const datos = useLiveQuery(() => cargarProgreso(periodoElegido, ejercicioId, metricaParam), [periodoElegido, ejercicioId, metricaParam])
  const [eligiendo, setEligiendo] = useState(false)
  const [busqueda, setBusqueda] = useState('')

  const cambiar = (cambios: Record<string, string | null>) => {
    const nuevos = new URLSearchParams(params)
    for (const [k, v] of Object.entries(cambios)) {
      if (v === null) nuevos.delete(k)
      else nuevos.set(k, v)
    }
    setParams(nuevos, { replace: true })
  }

  const opcionesEjercicio = useMemo(() => {
    const palabras = normalizar(busqueda).split(' ').filter(Boolean)
    return (datos?.conHistorial ?? []).filter((e) => palabras.every((p) => e.ejercicio.nombreNormalizado.includes(p)))
  }, [datos?.conHistorial, busqueda])

  const accesos = (
    <ListGroup>
      <ListItem a="/historial" icono={History} titulo="Historial" subtitulo="Tus entrenamientos anteriores" />
      <ListItem a="/records" icono={Trophy} titulo="Récords personales" subtitulo="Tus mejores marcas por ejercicio" />
    </ListGroup>
  )

  if (!datos) return <PageHeader titulo="Progreso" />

  // Los textos usan el período de los datos mostrados (no el recién elegido),
  // así nunca se ven números de un período con el título de otro.
  const { periodo, estadisticas: est, elegido, metricas, metrica, puntos } = datos
  const { resumen: r, anterior: a, rango } = est
  const totalSeries = est.seriesPorGrupo.reduce((t, g) => t + g.series, 0)
  const seriesPierna = est.seriesPorGrupo
    .filter((g) => GRUPOS_PIERNA.includes(g.grupo) || g.grupo === 'abductores')
    .reduce((t, g) => t + g.series, 0)

  return (
    <>
      <PageHeader titulo="Progreso" />
      <div className="flex flex-col gap-5">
        <SegmentedControl<Periodo> etiqueta="Período" valor={periodoElegido} onChange={(p) => cambiar({ periodo: p })} opciones={PERIODOS} />

        {datos.total === 0 ? (
          <Card>
            <EmptyState
              icono={ChartLine}
              titulo="Tus gráficos aparecen acá"
              texto="Cuando termines tus primeros entrenamientos vas a ver tu volumen, tu fuerza y los grupos que más trabajás."
            />
          </Card>
        ) : (
          <>
            <section aria-label="Resumen del período" className="flex flex-col gap-3">
              <SectionTitle>Resumen de {TEXTO_PERIODO[periodo]}</SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                <StatTile etiqueta="Días entrenados" valor={String(r.dias)} variacion={variacion(r.dias, a.dias)} />
                <StatTile etiqueta="Volumen" valor={formatearNumero(Math.round(r.volumenKg))} unidad="kg" variacion={variacion(r.volumenKg, a.volumenKg)} />
                <StatTile etiqueta="Series" valor={String(r.series)} variacion={variacion(r.series, a.series)} />
                <StatTile
                  etiqueta="Tiempo"
                  valor={r.duracionSeg > 0 ? formatearDuracion(r.duracionSeg) : '0 min'}
                  variacion={variacion(r.duracionSeg, a.duracionSeg)}
                />
              </div>
              <p className="text-center text-pie text-topo-texto">Variación {COMPARACION[periodo]}</p>
            </section>

            <TarjetaGrafico
              titulo="Volumen"
              subtitulo={`${formatearNumero(Math.round(r.volumenKg))} kg en ${TEXTO_PERIODO[periodo]}`}
              tabla={{
                columnas: [periodo === 'anio' ? 'Mes' : periodo === 'mes' ? 'Semana' : 'Día', 'Volumen'],
                filas: rango.cubetas.map((c, i) => [c.titulo, kg(est.volumenPorCubeta[i] ?? 0)]),
              }}
            >
              <GraficoBarras
                key={periodo}
                descripcion={`Volumen por ${periodo === 'anio' ? 'mes' : periodo === 'mes' ? 'semana' : 'día'}`}
                datos={rango.cubetas.map((c, i) => ({ etiqueta: c.etiqueta, titulo: c.titulo, valor: est.volumenPorCubeta[i] ?? 0 }))}
                formatear={kg}
                formatearEje={formatearCompacto}
              />
            </TarjetaGrafico>

            <TarjetaGrafico
              titulo="Fuerza"
              subtitulo={elegido ? undefined : 'Registrá ejercicios para ver tu progreso'}
              tabla={{
                columnas: ['Sesión', metrica ? NOMBRE_METRICA[metrica] : 'Valor'],
                filas: puntos.map((p) => [fechaCorta(new Date(p.fecha)), metrica ? formatoMetrica[metrica](p.valor) : String(p.valor)]),
              }}
              controles={
                elegido && (
                  <div className="flex flex-col gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setBusqueda('')
                        setEligiendo(true)
                      }}
                      aria-label={`Ejercicio: ${elegido.nombre}. Cambiar`}
                      className="flex h-11 items-center justify-between gap-2 rounded-interno bg-fondo px-4 text-left font-semibold active:bg-niebla/60"
                    >
                      <span className="truncate">{elegido.nombre}</span>
                      <ChevronDown aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-topo-texto" />
                    </button>
                    {metricas.length > 1 && metrica && (
                      <SegmentedControl<MetricaFuerza>
                        etiqueta="Métrica"
                        valor={metrica}
                        onChange={(m) => cambiar({ metrica: m })}
                        opciones={metricas.map((m) => ({ valor: m, etiqueta: NOMBRE_METRICA[m] }))}
                      />
                    )}
                  </div>
                )
              }
            >
              {elegido && metrica && puntos.length > 0 ? (
                <>
                  <GraficoLinea
                    key={`${periodo}-${elegido.id}-${metrica}`}
                    descripcion={`${NOMBRE_METRICA[metrica]} de ${elegido.nombre} por sesión`}
                    datos={puntos.map((p) => ({ x: p.fecha, titulo: fechaCorta(new Date(p.fecha)), valor: p.valor }))}
                    formatear={formatoMetrica[metrica]}
                    formatearEje={(v) => (metrica === 'duracion' ? `${v}s` : formatearCompacto(v))}
                  />
                  {puntos.length >= 2 && (
                    <p className="cifras text-center text-pie text-topo-texto">
                      {(() => {
                        const dif = puntos.at(-1)!.valor - puntos[0]!.valor
                        const fmt = formatoMetrica[metrica]
                        return dif === 0
                          ? `Estable en ${TEXTO_PERIODO[periodo]}`
                          : `${dif > 0 ? '+' : '−'}${fmt(Math.abs(Math.round(dif * 10) / 10))} en ${TEXTO_PERIODO[periodo]}`
                      })()}
                    </p>
                  )}
                </>
              ) : (
                <p className="py-6 text-center text-pie text-topo-texto">
                  {elegido ? `Sin registros de este ejercicio en ${TEXTO_PERIODO[periodo]}.` : 'Todavía no hay datos.'}
                </p>
              )}
            </TarjetaGrafico>

            <TarjetaGrafico
              titulo="Grupos musculares"
              subtitulo={
                totalSeries > 0
                  ? `Glúteos y piernas: ${Math.round((seriesPierna / totalSeries) * 100)} % de tus series`
                  : undefined
              }
              tabla={{
                columnas: ['Grupo', 'Series'],
                filas: est.seriesPorGrupo.map((g) => [NOMBRE_GRUPO[g.grupo], String(g.series)]),
              }}
            >
              {totalSeries > 0 ? (
                <BarrasHorizontales
                  descripcion="Series por grupo muscular"
                  datos={est.seriesPorGrupo.map((g) => ({
                    etiqueta: NOMBRE_GRUPO[g.grupo],
                    valor: g.series,
                    texto: String(g.series),
                  }))}
                />
              ) : (
                <p className="py-6 text-center text-pie text-topo-texto">Sin series en {TEXTO_PERIODO[periodo]}.</p>
              )}
            </TarjetaGrafico>
          </>
        )}

        {accesos}
      </div>

      <BottomSheet abierto={eligiendo} onCerrar={() => setEligiendo(false)} titulo="Elegí un ejercicio">
        <div className="flex flex-col gap-3 pb-2">
          <SearchField etiqueta="Buscar ejercicio" placeholder="Buscar por nombre" valor={busqueda} onChange={setBusqueda} />
          <ListGroup className="shadow-none ring-1 ring-niebla">
            {opcionesEjercicio.map(({ ejercicio, sesiones }) => (
              <ListItem
                key={ejercicio.id}
                titulo={ejercicio.nombre}
                subtitulo={sesiones === 1 ? '1 sesión' : `${sesiones} sesiones`}
                onClick={() => {
                  cambiar({ ejercicio: ejercicio.id, metrica: null })
                  setEligiendo(false)
                }}
              />
            ))}
          </ListGroup>
          {opcionesEjercicio.length === 0 && <p className="text-center text-pie text-topo-texto">Sin resultados.</p>}
          <Button variante="discreto" bloque onClick={() => setEligiendo(false)}>
            Cerrar
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
