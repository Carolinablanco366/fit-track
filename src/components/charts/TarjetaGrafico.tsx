import { ChartColumn, Table } from 'lucide-react'
import { useState } from 'react'

import { Card } from '../ui'

type Tabla = { columnas: [string, string]; filas: Array<[string, string]> }

type TarjetaGraficoProps = {
  titulo: string
  subtitulo?: string
  tabla: Tabla
  controles?: React.ReactNode
  children: React.ReactNode
}

/** Tarjeta con título y botón para ver los mismos datos como tabla (accesible y sin depender del color). */
export function TarjetaGrafico({ titulo, subtitulo, tabla, controles, children }: TarjetaGraficoProps) {
  const [comoTabla, setComoTabla] = useState(false)
  return (
    <Card className="flex flex-col gap-4" aria-label={titulo}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-encabezado">{titulo}</h2>
          {subtitulo && <p className="cifras text-pie text-topo-texto">{subtitulo}</p>}
        </div>
        <button
          type="button"
          onClick={() => setComoTabla((t) => !t)}
          aria-pressed={comoTabla}
          aria-label={comoTabla ? `Ver ${titulo.toLowerCase()} como gráfico` : `Ver ${titulo.toLowerCase()} como tabla`}
          className="area-toque grid size-9 shrink-0 place-items-center rounded-full text-topo-texto active:bg-niebla/60"
        >
          {comoTabla ? <ChartColumn aria-hidden size={18} strokeWidth={1.75} /> : <Table aria-hidden size={18} strokeWidth={1.75} />}
        </button>
      </div>
      {controles}
      {comoTabla ? (
        <table className="w-full text-pie">
          <caption className="sr-only">{titulo}</caption>
          <thead>
            <tr className="text-left text-etiqueta uppercase text-topo-texto">
              <th className="pb-2 font-bold">{tabla.columnas[0]}</th>
              <th className="pb-2 text-right font-bold">{tabla.columnas[1]}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-niebla/70">
            {tabla.filas.map(([a, b]) => (
              <tr key={a}>
                <td className="py-1.5">{a}</td>
                <td className="cifras py-1.5 text-right font-semibold">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        children
      )}
    </Card>
  )
}
