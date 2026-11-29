import { useLiveQuery } from 'dexie-react-hooks'
import { CircleCheck, SearchX } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router'

import { Button, Card, EmptyState, PageHeader, SectionTitle } from '../../components/ui'
import { calcularResumen } from '../../db/entrenamientos'
import { fechaLarga, formatearDuracion, formatearNumero } from '../../lib/formato'
import { cargarSesion, formatearSerie } from './consultas'

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="rounded-interno bg-blanco/70 px-4 py-3">
      <p className="text-etiqueta uppercase text-topo-texto">{etiqueta}</p>
      <p className="cifras text-[1.375rem] leading-7 font-bold tracking-tight">{valor}</p>
    </div>
  )
}

export function ResumenPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const sesion = useLiveQuery(async () => (await cargarSesion(id)) ?? null, [id])

  if (sesion === undefined) return null
  if (sesion === null) {
    return (
      <>
        <PageHeader titulo="Resumen" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este entrenamiento" texto="Puede que lo hayas descartado." />
        </Card>
      </>
    )
  }
  const { entrenamiento, ejercicios } = sesion
  if (entrenamiento.estado === 'en-curso') return <Navigate to={`/entrenamiento/${id}`} replace />
  const r = calcularResumen(entrenamiento, ejercicios.flatMap((e) => e.series))

  return (
    <div className="flex flex-col gap-5 pt-2">
      <Card variante="destacada" className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-blanco text-logro shadow-suave">
            <CircleCheck aria-hidden size={26} strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <p className="text-etiqueta uppercase text-lavanda-tinta">¡Entrenamiento completado!</p>
            <h1 className="text-titulo">{entrenamiento.titulo}</h1>
            <p className="text-pie text-topo-texto">{fechaLarga(new Date(entrenamiento.inicio))}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Dato etiqueta="Duración" valor={formatearDuracion(r.duracionSeg)} />
          <Dato etiqueta="Volumen" valor={`${formatearNumero(r.volumenKg)} kg`} />
          <Dato etiqueta="Ejercicios" valor={String(r.ejercicios)} />
          <Dato etiqueta="Series" valor={String(r.seriesCompletadas)} />
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <SectionTitle>Lo que hiciste</SectionTitle>
        <ul aria-label="Ejercicios realizados" className="divide-y divide-niebla/80 overflow-hidden rounded-tarjeta bg-blanco shadow-suave">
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

      <Button bloque onClick={() => navigate('/', { replace: true })}>
        Volver al inicio
      </Button>
    </div>
  )
}
