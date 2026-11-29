import { RefreshCw, X } from 'lucide-react'
import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

import { useToast } from '../components/ui'

/**
 * Cuando hay una versión nueva, se ofrece actualizar en lugar de recargar
 * sola (así nunca interrumpe a mitad de un entrenamiento o de una nota).
 */
export function AvisoActualizacion() {
  const { mostrar } = useToast()
  const {
    needRefresh: [hayVersionNueva, setHayVersionNueva],
    offlineReady: [listaSinConexion, setListaSinConexion],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true })

  useEffect(() => {
    if (listaSinConexion) {
      mostrar('Lista para usar sin conexión')
      setListaSinConexion(false)
    }
  }, [listaSinConexion, mostrar, setListaSinConexion])

  if (!hayVersionNueva) return null
  return (
    <div className="pt-seguro fixed inset-x-0 top-0 z-50 flex justify-center px-4">
      <div role="alert" className="flex w-full max-w-md animate-subir items-center gap-3 rounded-tarjeta bg-carbon px-4 py-3 text-blanco shadow-suave">
        <RefreshCw aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-malva" />
        <p className="min-w-0 flex-1 text-pie font-semibold">Hay una versión nueva de FIT BY CARO</p>
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="h-9 shrink-0 rounded-full bg-lavanda px-4 text-pie font-semibold text-carbon active:bg-lavanda-600"
        >
          Actualizar
        </button>
        <button
          type="button"
          aria-label="Más tarde"
          onClick={() => setHayVersionNueva(false)}
          className="area-toque grid size-8 shrink-0 place-items-center rounded-full text-blanco/80"
        >
          <X aria-hidden size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}
