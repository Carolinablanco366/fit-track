import { ChevronLeft } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'

import { IconButton } from './IconButton'

type PageHeaderProps = {
  titulo: string
  antetitulo?: string
  /** Muestra el botón para volver a la pantalla anterior. */
  volver?: boolean
  accion?: React.ReactNode
}

export function PageHeader({ titulo, antetitulo, volver, accion }: PageHeaderProps) {
  const navigate = useNavigate()
  // Título de la pantalla en el selector de apps y para lectores de pantalla.
  useEffect(() => {
    document.title = `${titulo} · FIT BY CARO`
    return () => {
      document.title = 'FIT BY CARO'
    }
  }, [titulo])
  return (
    <header className="mb-5 flex flex-col gap-3">
      {(volver || accion) && (
        <div className="flex items-center justify-between">
          {volver ? (
            <IconButton icono={ChevronLeft} etiqueta="Volver" onClick={() => navigate(-1)} />
          ) : (
            <span />
          )}
          {accion}
        </div>
      )}
      <div>
        {antetitulo && <p className="text-pie text-topo-texto">{antetitulo}</p>}
        <h1 className="text-titulo">{titulo}</h1>
      </div>
    </header>
  )
}
