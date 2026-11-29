import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Copy, Pencil, SearchX, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { BottomSheet, Button, Card, Chip, EmptyState, PageHeader, SectionTitle, useToast } from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO, NOMBRE_MUSCULO, NOMBRE_REGISTRO, NOMBRE_TIPO } from '../../db/catalogos'
import { db } from '../../db/db'
import { eliminarEjercicioPropio } from '../../db/ejercicios'
import { ProgresoEjercicio } from '../historial/ProgresoEjercicio'

export function EjercicioDetallePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const [confirmar, setConfirmar] = useState(false)
  const [eliminando, setEliminando] = useState(false)
  const ejercicio = useLiveQuery(async () => (await db.ejercicios.get(id)) ?? null, [id])

  if (ejercicio === undefined) return null
  if (ejercicio === null) {
    return (
      <>
        <PageHeader titulo="Ejercicio" volver />
        <Card>
          <EmptyState icono={SearchX} titulo="No encontramos este ejercicio" texto="Puede que lo hayas eliminado." />
        </Card>
      </>
    )
  }

  const propio = ejercicio.origen === 'propio'

  const eliminar = async () => {
    setEliminando(true)
    try {
      const r = await eliminarEjercicioPropio(ejercicio.id)
      setConfirmar(false)
      mostrar(r === 'eliminado' ? 'Ejercicio eliminado' : 'Ejercicio archivado')
      navigate('/ejercicios', { replace: true })
    } finally {
      setEliminando(false)
    }
  }

  return (
    <>
      <PageHeader
        titulo={ejercicio.nombre}
        antetitulo={propio ? 'Ejercicio propio' : 'Biblioteca'}
        volver
      />

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Chip className="bg-malva!">{NOMBRE_GRUPO[ejercicio.grupoPrincipal]}</Chip>
          <Chip>{NOMBRE_EQUIPAMIENTO[ejercicio.equipamiento]}</Chip>
          <Chip>{NOMBRE_TIPO[ejercicio.tipo]}</Chip>
          <Chip>{NOMBRE_REGISTRO[ejercicio.registro]}</Chip>
        </div>

        {ejercicio.archivado && (
          <Card variante="suave">
            <p className="text-pie text-topo-texto">
              Este ejercicio está archivado: no aparece en la biblioteca, pero se conserva en tu historial.
            </p>
          </Card>
        )}

        <Card className="flex flex-col gap-3">
          <SectionTitle>Músculos</SectionTitle>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-cuerpo">
            <dt className="text-topo-texto">Principal</dt>
            <dd className="font-semibold">{NOMBRE_GRUPO[ejercicio.grupoPrincipal]}</dd>
            <dt className="text-topo-texto">Secundarios</dt>
            <dd className="font-semibold">
              {ejercicio.musculosSecundarios.length > 0
                ? ejercicio.musculosSecundarios.map((m) => NOMBRE_MUSCULO[m]).join(', ')
                : 'Ninguno'}
            </dd>
          </dl>
        </Card>

        {ejercicio.descripcion && (
          <Card className="flex flex-col gap-3">
            <SectionTitle>Cómo se hace</SectionTitle>
            <p className="text-cuerpo">{ejercicio.descripcion}</p>
          </Card>
        )}

        {ejercicio.consejos.length > 0 && (
          <Card className="flex flex-col gap-3">
            <SectionTitle>Consejos técnicos</SectionTitle>
            <ul className="flex flex-col gap-2.5">
              {ejercicio.consejos.map((c) => (
                <li key={c} className="flex gap-3 text-cuerpo">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
                    <Check aria-hidden size={12} strokeWidth={2.5} />
                  </span>
                  {c}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <ProgresoEjercicio ejercicioId={ejercicio.id} />

        {!ejercicio.archivado &&
          (propio ? (
            <div className="flex flex-col gap-3 pt-1">
              <Button
                variante="secundario"
                icono={Pencil}
                bloque
                onClick={() => navigate(`/ejercicios/${ejercicio.id}/editar`)}
              >
                Editar ejercicio
              </Button>
              <Button variante="peligro" icono={Trash2} bloque onClick={() => setConfirmar(true)}>
                Eliminar ejercicio
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              <Button
                variante="secundario"
                icono={Copy}
                bloque
                onClick={() => navigate(`/ejercicios/nuevo?desde=${encodeURIComponent(ejercicio.id)}`)}
              >
                Crear mi versión
              </Button>
              <p className="text-center text-pie text-topo-texto">
                La biblioteca no se modifica: tu versión se guarda como ejercicio propio.
              </p>
            </div>
          ))}
      </div>

      <BottomSheet abierto={confirmar} onCerrar={() => setConfirmar(false)} titulo="¿Eliminar este ejercicio?">
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-cuerpo text-topo-texto">
            Vas a eliminar <strong className="font-semibold text-carbon">{ejercicio.nombre}</strong>. Si ya lo usaste en
            una rutina o entrenamiento, se archiva para conservar tu historial.
          </p>
          <Button variante="peligro" bloque onClick={eliminar} disabled={eliminando}>
            Sí, eliminar
          </Button>
          <Button variante="discreto" bloque onClick={() => setConfirmar(false)}>
            Cancelar
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
