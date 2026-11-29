import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownRight, ArrowUpRight, Minus, Plus, Ruler, Scale, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { GraficoLinea, TarjetaGrafico } from '../../components/charts'
import {
  BottomSheet,
  Button,
  Card,
  EmptyState,
  PageHeader,
  SectionTitle,
  SegmentedControl,
  useToast,
} from '../../components/ui'
import { eliminarMedidas, eliminarPeso, NOMBRE_ZONA, promedioSemanal, resumenMedidas } from '../../db/cuerpo'
import { db } from '../../db/db'
import type { ZonaMedida } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { fechaCorta, fechaNumerica, formatearNumero } from '../../lib/formato'
import { HojaMedidas, HojaPeso } from './hojas'

type Rango = '3m' | '6m' | '1a' | 'todo'
const RANGOS = [
  { valor: '3m', etiqueta: '3 meses' },
  { valor: '6m', etiqueta: '6 meses' },
  { valor: '1a', etiqueta: '1 año' },
  { valor: 'todo', etiqueta: 'Todo' },
] as const
const MESES: Record<Rango, number> = { '3m': 3, '6m': 6, '1a': 12, todo: 1200 }

const aFecha = (f: string) => new Date(`${f}T12:00`)
const kg = (v: number) => `${formatearNumero(v)} kg`
const cm = (v: number) => `${formatearNumero(v)} cm`

function Cambio({ valor, unidad }: { valor: number; unidad: string }) {
  const Icono = valor > 0 ? ArrowUpRight : valor < 0 ? ArrowDownRight : Minus
  return (
    <span className="cifras inline-flex items-center gap-0.5 text-pie font-semibold text-lavanda-tinta">
      <Icono aria-hidden size={14} strokeWidth={2} />
      {valor > 0 ? '+' : valor < 0 ? '−' : ''}
      {formatearNumero(Math.abs(valor))} {unidad}
    </span>
  )
}

export function CuerpoPage() {
  const { mostrar } = useToast()
  const datos = useLiveQuery(async () => ({
    pesos: await db.pesosCorporales.orderBy('fecha').toArray(),
    medidas: await db.medidas.orderBy('fecha').toArray(),
  }))
  const [hoja, setHoja] = useState<null | 'peso' | 'medidas' | { fecha: string }>(null)
  const [rango, setRango] = useState<Rango>('3m')
  const [zona, setZona] = useState<ZonaMedida | null>(null)

  if (!datos) return <PageHeader titulo="Cuerpo" volver />
  const { pesos, medidas } = datos
  const ultimo = pesos.at(-1)
  const resumen = resumenMedidas(medidas)
  const zonaElegida = resumen.find((z) => z.zona === zona) ?? resumen[0]

  const limite = new Date()
  limite.setMonth(limite.getMonth() - MESES[rango])
  const enRango = pesos.filter((p) => aFecha(p.fecha) >= limite)
  const cambioRango = enRango.length > 1 ? Math.round((enRango.at(-1)!.pesoKg - enRango[0]!.pesoKg) * 10) / 10 : undefined

  // Registros por fecha (peso y medidas juntos), del más reciente al más antiguo.
  const fechas = [...new Set([...pesos.map((p) => p.fecha), ...medidas.map((m) => m.fecha)])].sort().reverse()
  const fechaABorrar = hoja && typeof hoja === 'object' ? hoja.fecha : null

  return (
    <>
      <PageHeader titulo="Cuerpo" volver />
      <div className="flex flex-col gap-5">
        {ultimo ? (
          <Card variante="destacada" className="flex flex-col gap-4" aria-label="Peso actual">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-etiqueta uppercase text-lavanda-tinta">Peso actual</p>
                <p className="cifras text-display">{kg(ultimo.pesoKg)}</p>
                <p className="cifras text-pie text-topo-texto">{fechaNumerica(aFecha(ultimo.fecha))}</p>
              </div>
              <span className="grid size-11 place-items-center rounded-full bg-blanco/70 text-lavanda-tinta">
                <Scale aria-hidden size={22} strokeWidth={1.75} />
              </span>
            </div>
            <p className="cifras text-pie text-topo-texto">
              Promedio de los últimos 7 días: <strong className="text-carbon">{kg(promedioSemanal(pesos, ultimo.fecha)!)}</strong>
            </p>
            <Button icono={Plus} bloque onClick={() => setHoja('peso')}>
              Registrar peso
            </Button>
          </Card>
        ) : (
          <Card>
            <EmptyState
              icono={Scale}
              titulo="Registrá tu peso"
              texto="Con registros regulares vas a ver tu evolución y el promedio semanal, que suaviza las variaciones diarias."
              accion={
                <Button tamano="sm" icono={Plus} onClick={() => setHoja('peso')}>
                  Registrar peso
                </Button>
              }
            />
          </Card>
        )}

        {pesos.length > 0 && (
          <TarjetaGrafico
            titulo="Evolución del peso"
            subtitulo={cambioRango !== undefined ? undefined : 'Registrá al menos dos días para ver la tendencia'}
            tabla={{ columnas: ['Fecha', 'Peso'], filas: enRango.map((p) => [fechaNumerica(aFecha(p.fecha)), kg(p.pesoKg)]) }}
            controles={<SegmentedControl<Rango> etiqueta="Rango" valor={rango} onChange={setRango} opciones={RANGOS} />}
          >
            {enRango.length > 0 ? (
              <>
                <GraficoLinea
                  key={rango}
                  descripcion="Peso corporal en el tiempo"
                  ayuda="Tocá el gráfico para ver cada registro"
                  datos={enRango.map((p) => ({ x: aFecha(p.fecha).getTime(), titulo: fechaCorta(aFecha(p.fecha)), valor: p.pesoKg }))}
                  formatear={kg}
                  formatearEje={(v) => formatearNumero(v)}
                />
                {cambioRango !== undefined && (
                  <p className="text-center text-pie text-topo-texto">
                    <Cambio valor={cambioRango} unidad="kg" /> en el período
                  </p>
                )}
              </>
            ) : (
              <p className="py-6 text-center text-pie text-topo-texto">Sin registros en este período.</p>
            )}
          </TarjetaGrafico>
        )}

        <section className="flex flex-col gap-3">
          <SectionTitle
            accion={
              <Button tamano="sm" variante="discreto" icono={Plus} onClick={() => setHoja('medidas')}>
                Registrar
              </Button>
            }
          >
            Medidas
          </SectionTitle>
          {resumen.length === 0 ? (
            <Card>
              <EmptyState
                icono={Ruler}
                titulo="Sin medidas todavía"
                texto="Cintura, cadera, glúteos, muslo, brazo y pecho, en centímetros."
                accion={
                  <Button tamano="sm" icono={Plus} onClick={() => setHoja('medidas')}>
                    Registrar medidas
                  </Button>
                }
              />
            </Card>
          ) : (
            <>
              <ul aria-label="Medidas actuales" className="grid grid-cols-2 gap-3">
                {resumen.map((z) => (
                  <li key={z.zona}>
                    <button
                      type="button"
                      aria-pressed={zonaElegida?.zona === z.zona}
                      onClick={() => setZona(z.zona)}
                      className={cn(
                        'flex w-full flex-col gap-1 rounded-tarjeta bg-blanco p-4 text-left shadow-suave transition-shadow',
                        zonaElegida?.zona === z.zona && 'ring-2 ring-malva',
                      )}
                    >
                      <span className="text-etiqueta uppercase text-topo-texto">{NOMBRE_ZONA[z.zona]}</span>
                      <span className="cifras text-[1.375rem] leading-7 font-bold">{cm(z.actual)}</span>
                      {z.cambio !== undefined ? <Cambio valor={z.cambio} unidad="cm" /> : <span className="text-pie text-topo-texto">Primer registro</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {zonaElegida && zonaElegida.puntos.length > 1 && (
                <TarjetaGrafico
                  titulo={`Evolución: ${NOMBRE_ZONA[zonaElegida.zona]}`}
                  subtitulo={zonaElegida.fechaInicial ? `Desde el ${fechaNumerica(aFecha(zonaElegida.fechaInicial))}` : undefined}
                  tabla={{ columnas: ['Fecha', 'Medida'], filas: zonaElegida.puntos.map((p) => [fechaNumerica(aFecha(p.fecha)), cm(p.valor)]) }}
                >
                  <GraficoLinea
                    key={zonaElegida.zona}
                    descripcion={`${NOMBRE_ZONA[zonaElegida.zona]} en el tiempo`}
                    ayuda="Tocá el gráfico para ver cada registro"
                    datos={zonaElegida.puntos.map((p) => ({ x: aFecha(p.fecha).getTime(), titulo: fechaCorta(aFecha(p.fecha)), valor: p.valor }))}
                    formatear={cm}
                    formatearEje={(v) => formatearNumero(v)}
                  />
                </TarjetaGrafico>
              )}
            </>
          )}
        </section>

        {fechas.length > 0 && (
          <section className="flex flex-col gap-3">
            <SectionTitle>Registros</SectionTitle>
            <ul aria-label="Registros de cuerpo" className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave">
              {fechas.slice(0, 20).map((f) => {
                const p = pesos.find((x) => x.fecha === f)
                const m = medidas.find((x) => x.fecha === f)
                const partes = [
                  p && kg(p.pesoKg),
                  ...Object.entries(m?.valoresCm ?? {}).map(([z, v]) => `${NOMBRE_ZONA[z as ZonaMedida]} ${formatearNumero(v)}`),
                ].filter(Boolean)
                return (
                  <li key={f} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-pie font-semibold">{fechaCorta(aFecha(f))}</span>
                      <span className="cifras text-pie text-topo-texto">{partes.join(' · ')}</span>
                    </span>
                    <button
                      type="button"
                      aria-label={`Eliminar registros del ${fechaNumerica(aFecha(f))}`}
                      onClick={() => setHoja({ fecha: f })}
                      className="area-toque grid size-9 shrink-0 place-items-center rounded-full text-topo-texto active:bg-niebla/60"
                    >
                      <Trash2 aria-hidden size={16} strokeWidth={1.75} />
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>

      <HojaPeso
        abierto={hoja === 'peso'}
        ultimo={ultimo?.pesoKg}
        onCerrar={() => setHoja(null)}
        onGuardado={() => {
          setHoja(null)
          mostrar('Peso guardado')
        }}
      />
      <HojaMedidas
        abierto={hoja === 'medidas'}
        ultimas={Object.fromEntries(resumen.map((z) => [z.zona, z.actual]))}
        onCerrar={() => setHoja(null)}
        onGuardado={() => {
          setHoja(null)
          mostrar('Medidas guardadas')
        }}
      />
      <BottomSheet abierto={fechaABorrar !== null} onCerrar={() => setHoja(null)} titulo="¿Eliminar estos registros?">
        {fechaABorrar && (
          <div className="flex flex-col gap-4 pb-2">
            <p className="text-cuerpo text-topo-texto">
              Se borran el peso y las medidas del {fechaNumerica(aFecha(fechaABorrar))}.
            </p>
            <Button
              variante="peligro"
              bloque
              onClick={async () => {
                const p = pesos.find((x) => x.fecha === fechaABorrar)
                const m = medidas.find((x) => x.fecha === fechaABorrar)
                if (p) await eliminarPeso(p.id)
                if (m) await eliminarMedidas(m.id)
                setHoja(null)
                mostrar('Registros eliminados')
              }}
            >
              Sí, eliminar
            </Button>
            <Button variante="discreto" bloque onClick={() => setHoja(null)}>
              Cancelar
            </Button>
          </div>
        )}
      </BottomSheet>
    </>
  )
}
