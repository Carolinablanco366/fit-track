import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, History, Trophy } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { Button, Card, EmptyState, PageHeader, SectionTitle } from '../../components/ui'
import { listarHistorial, type ItemHistorial } from '../../db/historial'
import { fechaCorta, formatearDuracion, formatearNumero, mesAnio } from '../../lib/formato'

function agruparPorMes(items: ItemHistorial[]) {
  const grupos: Array<{ mes: string; items: ItemHistorial[] }> = []
  for (const item of items) {
    const mes = mesAnio(new Date(item.entrenamiento.inicio))
    const ultimo = grupos.at(-1)
    if (ultimo?.mes === mes) ultimo.items.push(item)
    else grupos.push({ mes, items: [item] })
  }
  return grupos
}

function FilaHistorial({ item }: { item: ItemHistorial }) {
  const { entrenamiento, resumen, records } = item
  return (
    <li>
      <Link
        to={`/historial/${entrenamiento.id}`}
        className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 active:bg-fondo focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-lavanda-tinta"
      >
        <span className="flex w-11 shrink-0 flex-col items-center rounded-interno bg-lavanda-50 py-1.5 text-lavanda-tinta">
          <span className="text-[0.625rem] leading-3 font-bold uppercase">{fechaCorta(new Date(entrenamiento.inicio)).split(' ')[0]}</span>
          <span className="cifras text-encabezado leading-5 font-bold">{new Date(entrenamiento.inicio).getDate()}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{entrenamiento.titulo}</span>
          <span className="cifras text-pie text-topo-texto">
            {formatearDuracion(resumen.duracionSeg)} · {formatearNumero(resumen.volumenKg)} kg · {resumen.seriesCompletadas}{' '}
            {resumen.seriesCompletadas === 1 ? 'serie' : 'series'}
          </span>
        </span>
        {records > 0 && (
          <span
            className="cifras inline-flex shrink-0 items-center gap-1 rounded-full bg-malva-50 px-2 py-1 text-pie font-semibold text-logro-tinta"
            aria-label={records === 1 ? '1 récord' : `${records} récords`}
          >
            <Trophy aria-hidden size={14} strokeWidth={2} />
            {records}
          </span>
        )}
        <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-topo" />
      </Link>
    </li>
  )
}

export function HistorialPage() {
  const navigate = useNavigate()
  const items = useLiveQuery(listarHistorial, [])
  if (!items) return null

  return (
    <>
      <PageHeader titulo="Historial" volver />
      {items.length === 0 ? (
        <Card>
          <EmptyState
            icono={History}
            titulo="Sin entrenamientos todavía"
            texto="Cuando termines tu primer entrenamiento, lo vas a encontrar acá con todo su detalle."
            accion={
              <Button tamano="sm" onClick={() => navigate('/entrenar')}>
                Ir a Entrenar
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <p className="cifras -mt-3 text-pie text-topo-texto">
            {items.length === 1 ? '1 entrenamiento' : `${items.length} entrenamientos`}
          </p>
          {agruparPorMes(items).map((g) => (
            <section key={g.mes} className="flex flex-col gap-3">
              <SectionTitle>{g.mes}</SectionTitle>
              <ul
                aria-label={g.mes}
                className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave"
              >
                {g.items.map((item) => (
                  <FilaHistorial key={item.entrenamiento.id} item={item} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
