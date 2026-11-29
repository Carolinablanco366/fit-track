import { useEffect, useState } from 'react'

/** Hora actual que se actualiza cada `intervaloMs` (para cronómetros). */
export function useAhora(intervaloMs = 1000): number {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs)
    return () => window.clearInterval(id)
  }, [intervaloMs])
  return ahora
}

type WakeLockSentinela = { release: () => Promise<void> }

/** Mantiene la pantalla encendida mientras el componente está visible (si el navegador lo permite). */
export function useMantenerPantallaEncendida(activo = true) {
  useEffect(() => {
    const wakeLock = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<WakeLockSentinela> } })
      .wakeLock
    if (!activo || !wakeLock) return
    let sentinela: WakeLockSentinela | undefined
    let cancelado = false
    const pedir = async () => {
      try {
        if (document.visibilityState === 'visible') sentinela = await wakeLock.request('screen')
        if (cancelado) await sentinela?.release()
      } catch {
        /* sin permiso o no disponible: no pasa nada */
      }
    }
    void pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      cancelado = true
      document.removeEventListener('visibilitychange', pedir)
      void sentinela?.release().catch(() => {})
    }
  }, [activo])
}

/** Vibración breve donde esté disponible (Android; iOS la ignora). */
export function vibrar(ms = 15) {
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* no disponible */
  }
}
