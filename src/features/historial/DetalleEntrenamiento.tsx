import { Trophy } from 'lucide-react'

import { Card, SectionTitle } from '../../components/ui'
import { calcularResumen } from '../../db/entrenamientos'
import type { RecordNuevo } from '../../db/records'
import { formatearDuracion, formatearNumero } from '../../lib/formato'
import { formatearSerie, type Sesion } from '../entrenar/consultas'
import { formatearMejora, NOMBRE_RECORD } from './consultas'

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-interno bg-blanco/70 px-4 py-3">
      <p className="text-etiqueta uppercase text-topo-texto">{etiqueta}</p>
      <p className="cifras text-[1.375rem] leading-7 font-bold tracking-tight">{valor}</p>
    </div>
  )
}

type DetalleEntrenamientoProps = {
  sesion: Sesion
  records: RecordNuevo[]
  /** Encabezado de la tarjeta principal (título, fecha, ícono). */
  cabecera: React.ReactNode
}

/** Resumen de un entrenamiento terminado: datos, récords, ejercicios y notas. */
export function DetalleEntrenamiento({ sesion, records, cabecera }: DetalleEntrenamientoProps) {
  const { entrenamiento, ejercicios } = sesion
  const r = calcularResumen(entrenamiento, ejercicios.flatMap((e) => e.series))
  const nombreDe = (id: string) => ejercicios.find((e) => e.ejercicioId === id)?.ejercicio?.nombre ?? 'Ejercicio'

  return (
    <>
      <Card variante="destacada" className="flex flex-col gap-4">
        {cabecera}
        <div className="grid grid-cols-2 gap-2">
          <Dato etiqueta="Duración" valor={formatearDuracion(r.duracionSeg)} />
          <Dato etiqueta="Volumen" valor={`${formatearNumero(r.volumenKg)} kg`} />
          <Dato etiqueta="Ejercicios" valor={String(r.ejercicios)} />
          <Dato etiqueta="Series" valor={String(r.seriesCompletadas)} />
        </div>
      </Card>

      {records.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>{records.length === 1 ? 'Récord nuevo' : `${records.length} récords nuevos`}</SectionTitle>
          <ul aria-label="Récords nuevos" className="flex flex-col gap-2">
            {records.map((rec) => (
              <li key={`${rec.ejercicioId}-${rec.tipo}`}>
                <Card variante="suave" className="flex items-center gap-3 py-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blanco text-logro">
                    <Trophy aria-hidden size={20} strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-etiqueta uppercase text-topo-texto">
                      {NOMBRE_RECORD[rec.tipo]} · {nombreDe(rec.ejercicioId)}
                    </p>
                    <p className="cifras font-semibold">{formatearMejora(rec)}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>Lo que hiciste</SectionTitle>
        <ul
          aria-label="Ejercicios realizados"
          className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave"
        >
          {ejercicios.map((e) => (
            <li key={e.ejercicioId} className="flex flex-col gap-1 px-4 py-3">
              <span className="font-semibold">{e.ejercicio?.nombre ?? 'Ejercicio'}</span>
              <span className="cifras text-pie text-topo-texto">
                {e.series.map((s) => (s.tipo === 'calentamiento' ? `C ${formatearSerie(s)}` : formatearSerie(s))).join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {entrenamiento.notas && (
        <Card variante="suave">
          <p className="text-etiqueta uppercase text-topo-texto">Notas</p>
          <p className="mt-1 text-cuerpo whitespace-pre-line">{entrenamiento.notas}</p>
        </Card>
      )}
    </>
  )
}
