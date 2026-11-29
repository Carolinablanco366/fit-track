import { Check } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

type ToastContexto = { mostrar: (mensaje: string) => void }

const Contexto = createContext<ToastContexto | null>(null)

const DURACION_MS = 2600

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [mensaje, setMensaje] = useState<{ texto: string; id: number } | null>(null)
  const temporizador = useRef<number | undefined>(undefined)

  const mostrar = useCallback((texto: string) => {
    window.clearTimeout(temporizador.current)
    setMensaje({ texto, id: Date.now() })
    temporizador.current = window.setTimeout(() => setMensaje(null), DURACION_MS)
  }, [])

  useEffect(() => () => window.clearTimeout(temporizador.current), [])

  return (
    <Contexto.Provider value={{ mostrar }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-50 flex justify-center px-5"
      >
        {mensaje && (
          <div
            key={mensaje.id}
            className="flex animate-subir items-center gap-2 rounded-full bg-carbon px-5 py-3 text-pie font-semibold text-blanco shadow-suave"
          >
            <Check aria-hidden size={16} strokeWidth={2} className="text-malva" />
            {mensaje.texto}
          </div>
        )}
      </div>
    </Contexto.Provider>
  )
}

export function useToast(): ToastContexto {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return contexto
}
