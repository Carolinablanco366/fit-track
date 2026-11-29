import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, Dumbbell, Plus, SearchX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'

import { BottomSheet, Button, Card, EmptyState, ProgressBar, TextArea, useToast } from '../../components/ui'
import { descartarEntrenamiento, ErrorEntrenamiento, terminarEntrenamiento } from '../../db/entrenamientos'
import { formatearCronometro } from '../../lib/formato'
import { useAhora, useMantenerPantallaEncendida } from '../../lib/hooks'
import { BarraDescanso } from './BarraDescanso'
import { cargarSesion } from './consultas'
import { TarjetaEjercicio } from './TarjetaEjercicio'

export function SesionPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const sesion = useLiveQuery(async () => (await cargarSesion(id)) ?? null, [id])
  const ahora = useAhora()
  const [hoja, setHoja] = useState<null | 'terminar' | 'descartar'>(null)
  const [notas, setNotas] = useState('')
  const [error, setError] = useState<string | null>(null)
  useMantenerPantallaEncendida(sesion?.entrenamiento.estado === 'en-curso')

  useEffect(() => {
    if (sesion?.entrenamiento.estado === 'en-curso') document.title = `${sesion.entrenamiento.titulo} · FIT BY CARO`
    return () => {
      document.title = 'FIT BY CARO'
    }
  }, [sesion?.entrenamiento.estado, sesion?.entrenamiento.titulo])

  if (sesion === undefined) return null
  if (sesion === null) {
    return (
      <main className="pt-seguro mx-auto max-w-md px-5">
        <Card className="mt-10">
          <EmptyState
            icono={SearchX}
            titulo="No encontramos este entrenamiento"
            texto="Puede que lo hayas descartado."
            accion={
              <Button tamano="sm" onClick={() => navigate('/entrenar', { replace: true })}>
                Ir a Entrenar
              </Button>
            }
          />
        </Card>
      </main>
    )
  }
  const { entrenamiento, ejercicios } = sesion
  if (entrenamiento.estado === 'terminado') return <Navigate to={`/entrenamiento/${id}/resumen`} replace />

  const todas = ejercicios.flatMap((e) => e.series)
  const hechas = todas.filter((s) => s.completadaEn !== undefined).length
  const avisar = (m: string) => mostrar(m)

  const terminar = async () => {
    try {
      await terminarEntrenamiento(entrenamiento.id, { notas })
      setHoja(null)
      navigate(`/entrenamiento/${entrenamiento.id}/resumen`, { replace: true })
    } catch (e) {
      setError(e instanceof ErrorEntrenamiento ? e.message : 'No se pudo terminar. Intentá de nuevo.')
    }
  }

  return (
    <>
      <header className="pt-seguro sticky top-0 z-30 border-b border-niebla/60 bg-fondo/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 pb-3">
          <button
            type="button"
            aria-label="Minimizar entrenamiento"
            onClick={() => navigate('/entrenar')}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-blanco shadow-suave active:bg-fondo"
          >
            <ChevronDown aria-hidden size={22} strokeWidth={1.75} />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-cuerpo font-bold">{entrenamiento.titulo}</h1>
            <p className="cifras text-pie text-topo-texto" role="timer" aria-label="Tiempo transcurrido">
              {formatearCronometro((ahora - entrenamiento.inicio) / 1000)}
            </p>
          </div>
          <Button
            tamano="sm"
            onClick={() => {
              setError(null)
              setHoja('terminar')
            }}
          >
            Terminar
          </Button>
        </div>
        <ProgressBar valor={hechas} maximo={Math.max(1, todas.length)} etiqueta="Series completadas" className="h-1 rounded-none" />
      </header>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+8rem)]">
        {ejercicios.length === 0 ? (
          <Card>
            <EmptyState
              icono={Dumbbell}
              titulo="Agregá tu primer ejercicio"
              texto="Elegilo de la biblioteca o de tus ejercicios propios."
            />
          </Card>
        ) : (
          ejercicios.map((e) => (
            <TarjetaEjercicio key={e.ejercicioId} entrenamientoId={entrenamiento.id} datos={e} onError={avisar} />
          ))
        )}
        <Button variante="secundario" icono={Plus} bloque onClick={() => navigate(`/entrenamiento/${id}/agregar`)}>
          Agregar ejercicio
        </Button>
      </main>

      {entrenamiento.descanso && <BarraDescanso entrenamientoId={entrenamiento.id} descanso={entrenamiento.descanso} />}

      <BottomSheet abierto={hoja === 'terminar'} onCerrar={() => setHoja(null)} titulo="Terminar entrenamiento">
        <div className="flex flex-col gap-4 pb-2">
          <p className="cifras text-cuerpo text-topo-texto">
            Completaste <strong className="font-semibold text-carbon">{hechas} de {todas.length}</strong> series.
            {hechas < todas.length && ' Las series sin completar no se guardan.'}
          </p>
          <TextArea
            etiqueta="Notas"
            ayuda="Opcional: cómo te sentiste, molestias, ajustes para la próxima…"
            rows={3}
            maxLength={500}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
          />
          {error && (
            <p role="alert" className="text-center text-pie text-alerta">
              {error}
            </p>
          )}
          <Button bloque onClick={() => void terminar()}>
            Terminar y guardar
          </Button>
          <Button variante="peligro" bloque onClick={() => setHoja('descartar')}>
            Descartar entrenamiento
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet abierto={hoja === 'descartar'} onCerrar={() => setHoja(null)} titulo="¿Descartar el entrenamiento?">
        <div className="flex flex-col gap-4 pb-2">
          <p className="text-cuerpo text-topo-texto">Se borra todo lo registrado hoy en este entrenamiento.</p>
          <Button
            variante="peligro"
            bloque
            onClick={async () => {
              await descartarEntrenamiento(entrenamiento.id)
              setHoja(null)
              mostrar('Entrenamiento descartado')
              navigate('/entrenar', { replace: true })
            }}
          >
            Sí, descartar
          </Button>
          <Button variante="discreto" bloque onClick={() => setHoja('terminar')}>
            Volver
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
