import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { Button, Card, EmptyState, PageHeader, SearchField } from '../../components/ui'
import { fechaNumerica } from '../../lib/formato'
import { normalizar } from '../../lib/texto'
import { cargarRecords, formatearMarca, NOMBRE_RECORD } from './consultas'

export function RecordsPage() {
  const navigate = useNavigate()
  const lista = useLiveQuery(cargarRecords, [])
  const [texto, setTexto] = useState('')
  const filtrada = useMemo(() => {
    const palabras = normalizar(texto).split(' ').filter(Boolean)
    return (lista ?? []).filter((r) => palabras.every((p) => r.ejercicio.nombreNormalizado.includes(p)))
  }, [lista, texto])

  if (!lista) return null

  return (
    <>
      <PageHeader titulo="Récords personales" volver />
      {lista.length === 0 ? (
        <Card>
          <EmptyState
            icono={Trophy}
            titulo="Todavía no hay récords"
            texto="Tus mejores marcas aparecen después de registrar ejercicios en tus entrenamientos."
            accion={
              <Button tamano="sm" onClick={() => navigate('/entrenar')}>
                Ir a Entrenar
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <SearchField etiqueta="Buscar ejercicio" placeholder="Buscar por nombre" valor={texto} onChange={setTexto} />
          <ul aria-label="Récords por ejercicio" className="flex flex-col gap-3">
            {filtrada.map(({ ejercicio, marcas }) => (
              <li key={ejercicio.id}>
                <Link
                  to={`/ejercicios/${ejercicio.id}`}
                  className="block rounded-tarjeta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta"
                >
                  <Card className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-encabezado">{ejercicio.nombre}</h2>
                      <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-topo" />
                    </div>
                    <dl className="grid gap-2">
                      {marcas.map((m) => (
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
                </Link>
              </li>
            ))}
          </ul>
          {filtrada.length === 0 && <p className="text-center text-pie text-topo-texto">Sin resultados para "{texto}".</p>}
          <p className="text-center text-pie text-topo-texto">
            El 1RM se estima con la fórmula de Epley a partir de series de hasta 12 repeticiones.
          </p>
        </div>
      )}
    </>
  )
}
