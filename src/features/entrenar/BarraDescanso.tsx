import { useEffect, useRef } from 'react'

import { ajustarDescanso, terminarDescanso } from '../../db/entrenamientos'
import { formatearCronometro } from '../../lib/formato'
import { useAhora, vibrar } from '../../lib/hooks'

type BarraDescansoProps = { entrenamientoId: string; descanso: { inicio: number; fin: number } }

/** Temporizador de descanso. Se basa en la hora de fin guardada, así sigue bien si la app pasa a segundo plano. */
export function BarraDescanso({ entrenamientoId, descanso }: BarraDescansoProps) {
  const ahora = useAhora(250)
  const restante = Math.max(0, Math.ceil((descanso.fin - ahora) / 1000))
  const total = Math.max(1, (descanso.fin - descanso.inicio) / 1000)
  const terminado = restante === 0
  const avisado = useRef(false)

  useEffect(() => {
    if (!terminado) {
      avisado.current = false
      return
    }
    if (!avisado.current) {
      avisado.current = true
      vibrar(300)
    }
    const id = window.setTimeout(() => void terminarDescanso(entrenamientoId), 4000)
    return () => window.clearTimeout(id)
  }, [terminado, entrenamientoId])

  return (
    <div className="pb-seguro fixed inset-x-0 bottom-0 z-40 flex justify-center px-4">
      <section
        aria-label="Descanso"
        className="w-full max-w-md animate-subir overflow-hidden rounded-tarjeta bg-carbon text-blanco shadow-suave"
      >
        <div className="h-1 bg-blanco/15">
          <div
            className="h-full bg-linear-to-r from-malva to-lavanda transition-[width] duration-300 ease-linear"
            style={{ width: `${(restante / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1" aria-live="polite">
            <p className="text-etiqueta uppercase text-malva">{terminado ? 'Descanso terminado' : 'Descanso'}</p>
            <p className="cifras text-[1.75rem] leading-8 font-bold" role="timer">
              {terminado ? '¡A la próxima serie!' : formatearCronometro(restante)}
            </p>
          </div>
          {!terminado && (
            <>
              <button
                type="button"
                onClick={() => void ajustarDescanso(entrenamientoId, -15)}
                className="cifras h-10 rounded-full bg-blanco/10 px-3 text-pie font-semibold active:bg-blanco/20"
                aria-label="Restar 15 segundos"
              >
                −15
              </button>
              <button
                type="button"
                onClick={() => void ajustarDescanso(entrenamientoId, 15)}
                className="cifras h-10 rounded-full bg-blanco/10 px-3 text-pie font-semibold active:bg-blanco/20"
                aria-label="Sumar 15 segundos"
              >
                +15
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void terminarDescanso(entrenamientoId)}
            className="h-10 rounded-full bg-lavanda px-4 text-pie font-semibold text-carbon active:bg-lavanda-600"
          >
            {terminado ? 'Cerrar' : 'Saltar'}
          </button>
        </div>
      </section>
    </div>
  )
}
