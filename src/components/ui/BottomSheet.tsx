import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'

import { IconButton } from './IconButton'

type BottomSheetProps = {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  children: React.ReactNode
}

/** Panel que sube desde abajo. Se cierra tocando fuera, con la X o con Escape. */
export function BottomSheet({ abierto, onCerrar, titulo, children }: BottomSheetProps) {
  const idTitulo = useId()
  const panel = useRef<HTMLDivElement>(null)
  // Guardar la función en una ref evita reiniciar el efecto (y robar el foco)
  // cada vez que la pantalla de fondo se vuelve a dibujar.
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    if (!abierto) return
    const anterior = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panel.current?.focus()

    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrarRef.current()
    }
    document.addEventListener('keydown', alPresionar)
    return () => {
      document.removeEventListener('keydown', alPresionar)
      document.body.style.overflow = overflow
      anterior?.focus()
    }
  }, [abierto])

  if (!abierto) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <div
        aria-hidden
        className="absolute inset-0 animate-aparecer bg-carbon/25 backdrop-blur-[2px]"
        onClick={onCerrar}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className="pb-seguro relative max-h-[88dvh] w-full max-w-md animate-subir overflow-y-auto rounded-t-[1.75rem] bg-blanco px-5 pt-3 shadow-suave outline-none"
      >
        <div aria-hidden className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-niebla" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={idTitulo} className="text-encabezado">
            {titulo}
          </h2>
          <IconButton icono={X} etiqueta="Cerrar" variante="plano" tamano={40} onClick={onCerrar} />
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
