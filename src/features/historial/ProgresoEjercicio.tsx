import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Trophy } from 'lucide-react'
import { Link } from 'react-router'

import { Card, SectionTitle } from '../../components/ui'
import { fechaCorta, fechaNumerica } from '../../lib/formato'
import { formatearSerie } from '../entrenar/consultas'
import { cargarProgresoEjercicio, formatearMarca, NOMBRE_RECORD } from './consultas'

/** Récords y últimas sesiones de un ejercicio (se muestra en su detalle). */
export function ProgresoEjercicio({ ejercicioId }: { ejercicioId: string }) {
  const datos = useLiveQuery(() => cargarProgresoEjercicio(ejercicioId), [ejercicioId])
  if (!datos || datos.totalSesiones === 0) return null

  return (
    <>
      {datos.marcas.length > 0 && (
        <Card className="flex flex-col gap-3">
          <SectionTitle accion={<Trophy aria-hidden size={16} strokeWidth={1.75} className="text-logro" />}>
            Tus récords
          </SectionTitle>
          <dl className="grid gap-2">
            {datos.marcas.map((m) => (
              <div key={m.tipo} className="flex items-baseline justify-between gap-3">
                <dt className="text-pie text-topo-texto">{NOMBRE_RECORD[m.tipo]}</dt>
                <dd className="cifras text-right">
                  <span className="font-semibold">{formatearMarca(m.tipo, m.valor, m.serie)}</span>
                  <span className="ml-2 text-pie text-topo-texto">{fechaNumerica(new Date(m.fecha))}</span>
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>
          Últimas sesiones{datos.totalSesiones > datos.sesiones.length ? ` (${datos.sesiones.length} de ${datos.totalSesiones})` : ''}
        </SectionTitle>
        <ul
          aria-label="Últimas sesiones"
          className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave"
        >
          {datos.sesiones.map(({ entrenamiento, series }) => (
            <li key={entrenamiento.id}>
              <Link
                to={`/historial/${entrenamiento.id}`}
                className="flex items-center gap-3 px-4 py-3 active:bg-fondo focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavanda-tinta"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-pie font-semibold">
                    {fechaCorta(new Date(entrenamiento.inicio))} · {entrenamiento.titulo}
                  </span>
                  <span className="cifras text-pie text-topo-texto">
                    {series.map((s) => (s.tipo === 'calentamiento' ? `C ${formatearSerie(s)}` : formatearSerie(s))).join(' · ')}
                  </span>
                </span>
                <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-topo" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
