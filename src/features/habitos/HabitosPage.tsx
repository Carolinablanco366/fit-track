import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Droplet, Moon, Zap } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { GraficoBarras, TarjetaGrafico } from '../../components/charts'
import { Card, IconButton, PageHeader, SectionTitle, TextArea } from '../../components/ui'
import { claveDia } from '../../db/estadisticas'
import { guardarHabitos } from '../../db/habitos'
import { fechaLarga, formatearNumero } from '../../lib/formato'
import { cargarHabitos } from './consultas'
import { ControlAgua, ControlEnergia, ControlSueno } from './Controles'

const LETRAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const moverDia = (f: string, d: number) => {
  const x = new Date(`${f}T12:00`)
  x.setDate(x.getDate() + d)
  return claveDia(x)
}

function Nota({ fecha, inicial }: { fecha: string; inicial: string }) {
  const [texto, setTexto] = useState(inicial)
  return (
    <TextArea
      etiqueta="Nota del día"
      ayuda="Opcional: cómo dormiste, ciclo, estrés, alimentación…"
      rows={2}
      maxLength={300}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={() => texto !== inicial && void guardarHabitos(fecha, { nota: texto })}
    />
  )
}

export function HabitosPage() {
  const [params, setParams] = useSearchParams()
  const hoy = claveDia(new Date())
  const pedida = params.get('fecha')
  const fecha = pedida && /^\d{4}-\d{2}-\d{2}$/.test(pedida) && pedida <= hoy ? pedida : hoy
  const datos = useLiveQuery(() => cargarHabitos(fecha), [fecha])
  const irA = (f: string) => setParams(f === hoy ? {} : { fecha: f }, { replace: true })

  return (
    <>
      <PageHeader titulo="Hábitos" volver />
      <div className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <IconButton icono={ChevronLeft} etiqueta="Día anterior" onClick={() => irA(moverDia(fecha, -1))} />
          <div className="text-center">
            <p className="text-etiqueta uppercase text-lavanda-tinta">{fecha === hoy ? 'Hoy' : fecha === moverDia(hoy, -1) ? 'Ayer' : ' '}</p>
            <p className="font-semibold">{fechaLarga(new Date(`${fecha}T12:00`))}</p>
          </div>
          <IconButton icono={ChevronRight} etiqueta="Día siguiente" disabled={fecha >= hoy} onClick={() => irA(moverDia(fecha, 1))} />
        </div>

        {/* Solo con datos del día mostrado: evita escribir en un día con valores de otro. */}
        {datos && datos.registro.fecha === fecha && (
          <>
            <Card className="flex flex-col gap-3" aria-label="Agua">
              <SectionTitle accion={<Droplet aria-hidden size={16} strokeWidth={1.75} className="text-lavanda-tinta" />}>Agua</SectionTitle>
              <ControlAgua key={fecha} fecha={fecha} aguaMl={datos.registro.aguaMl ?? 0} metaMl={datos.ajustes.metaAguaMl} />
            </Card>

            <Card className="flex flex-col gap-3" aria-label="Sueño">
              <SectionTitle accion={<Moon aria-hidden size={16} strokeWidth={1.75} className="text-lavanda-tinta" />}>Sueño</SectionTitle>
              <ControlSueno key={fecha} fecha={fecha} horas={datos.registro.suenoHoras} metaHoras={datos.ajustes.metaSuenoHoras} />
            </Card>

            <Card className="flex flex-col gap-3" aria-label="Energía">
              <SectionTitle accion={<Zap aria-hidden size={16} strokeWidth={1.75} className="text-lavanda-tinta" />}>Energía</SectionTitle>
              <ControlEnergia key={fecha} fecha={fecha} energia={datos.registro.energia} />
            </Card>

            <Card>
              <Nota key={fecha} fecha={fecha} inicial={datos.registro.nota ?? ''} />
            </Card>

            <TarjetaGrafico
              titulo="Tu semana"
              subtitulo={`Agua: meta cumplida ${datos.resumen.diasMetaAgua} ${datos.resumen.diasMetaAgua === 1 ? 'día' : 'días'}`}
              tabla={{
                columnas: ['Día', 'Agua'],
                filas: datos.resumen.dias.map((d, i) => [LETRAS[i]!, `${formatearNumero((d.registro?.aguaMl ?? 0) / 1000)} l`]),
              }}
            >
              <GraficoBarras
                descripcion="Agua por día de la semana"
                alto={132}
                datos={datos.resumen.dias.map((d, i) => ({ etiqueta: LETRAS[i]!.charAt(0), titulo: LETRAS[i]!, valor: d.registro?.aguaMl ?? 0 }))}
                formatear={(v) => `${formatearNumero(v / 1000)} l`}
              />
              <dl className="grid grid-cols-3 gap-2 text-center">
                {[
                  ['Agua', datos.resumen.promedioAguaMl !== undefined ? `${formatearNumero(datos.resumen.promedioAguaMl / 1000)} l` : '—'],
                  ['Sueño', datos.resumen.promedioSuenoHoras !== undefined ? `${formatearNumero(datos.resumen.promedioSuenoHoras)} h` : '—'],
                  ['Energía', datos.resumen.promedioEnergia !== undefined ? `${formatearNumero(datos.resumen.promedioEnergia)} / 5` : '—'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-interno bg-fondo px-2 py-2">
                    <dt className="text-etiqueta uppercase text-topo-texto">{k}</dt>
                    <dd className="cifras font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="-mt-2 text-center text-pie text-topo-texto">Promedios de la semana</p>
              {datos.resumen.energiaConEntrenamiento !== undefined && (
                <p className="rounded-interno bg-malva-50 px-4 py-3 text-pie">
                  En las últimas semanas, tu energía promedio fue de{' '}
                  <strong className="cifras">{formatearNumero(datos.resumen.energiaConEntrenamiento)}</strong> los días que entrenaste y de{' '}
                  <strong className="cifras">{formatearNumero(datos.resumen.energiaSinEntrenamiento!)}</strong> los demás.
                </p>
              )}
            </TarjetaGrafico>
          </>
        )}
      </div>
    </>
  )
}
