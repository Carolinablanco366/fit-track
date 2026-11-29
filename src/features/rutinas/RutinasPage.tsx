import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, ListChecks, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { Button, Card, Chip, EmptyState, IconButton, PageHeader, useToast } from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import { crearRutina } from '../../db/rutinas'
import { cargarResumenRutinas, type ResumenRutina } from './consultas'
import { HojaRutina } from './hojas'

const plural = (n: number, singular: string, pluralTexto: string) => `${n} ${n === 1 ? singular : pluralTexto}`

function TarjetaRutina({ resumen }: { resumen: ResumenRutina }) {
  const { rutina, dias, totalEjercicios, grupos } = resumen
  const visibles = grupos.slice(0, 4)
  return (
    <Link
      to={`/rutinas/${rutina.id}`}
      className="block rounded-tarjeta transition duration-200 ease-suave active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta"
    >
      <Card variante={rutina.activa ? 'destacada' : 'blanca'} className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {rutina.activa && <p className="text-etiqueta uppercase text-lavanda-tinta">Rutina activa</p>}
            <h2 className="text-encabezado">{rutina.nombre}</h2>
            <p className="cifras text-pie text-topo-texto">
              {plural(dias.length, 'día', 'días')} · {plural(totalEjercicios, 'ejercicio', 'ejercicios')}
            </p>
          </div>
          <ChevronRight aria-hidden size={20} strokeWidth={1.75} className="mt-1 shrink-0 text-topo" />
        </div>
        {dias.length > 0 && (
          <p className="text-pie text-topo-texto">{dias.map((d) => d.nombre).join(' · ')}</p>
        )}
        {visibles.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibles.map((g) => (
              <Chip key={g} className={rutina.activa ? 'bg-blanco/70!' : undefined}>
                {NOMBRE_GRUPO[g]}
              </Chip>
            ))}
            {grupos.length > visibles.length && <Chip>+{grupos.length - visibles.length}</Chip>}
          </div>
        )}
      </Card>
    </Link>
  )
}

export function RutinasPage() {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const [creando, setCreando] = useState(false)
  const resumenes = useLiveQuery(cargarResumenRutinas, [])

  return (
    <>
      <PageHeader
        titulo="Rutinas"
        accion={<IconButton icono={Plus} etiqueta="Nueva rutina" variante="primario" onClick={() => setCreando(true)} />}
      />

      {resumenes && resumenes.length === 0 && (
        <Card>
          <EmptyState
            icono={ListChecks}
            titulo="Todavía no tenés rutinas"
            texto="Creá una rutina, organizala por días y grupos musculares, y sumá tus ejercicios."
            accion={
              <Button tamano="sm" icono={Plus} onClick={() => setCreando(true)}>
                Crear rutina
              </Button>
            }
          />
        </Card>
      )}

      {resumenes && resumenes.length > 0 && (
        <ul aria-label="Mis rutinas" className="flex flex-col gap-3">
          {resumenes.map((r) => (
            <li key={r.rutina.id}>
              <TarjetaRutina resumen={r} />
            </li>
          ))}
        </ul>
      )}

      <HojaRutina
        abierto={creando}
        onCerrar={() => setCreando(false)}
        titulo="Nueva rutina"
        textoBoton="Crear rutina"
        onGuardar={async (datos) => {
          const rutina = await crearRutina(datos)
          setCreando(false)
          mostrar('Rutina creada')
          navigate(`/rutinas/${rutina.id}`)
        }}
      />
    </>
  )
}
