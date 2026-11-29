import { ArrowDown, ArrowUp } from 'lucide-react'

import { IconButton } from '../../components/ui'

type OrdenControlesProps = {
  nombre: string
  esPrimero: boolean
  esUltimo: boolean
  onMover: (direccion: -1 | 1) => void
}

/** Flechas para subir o bajar un elemento en modo "Ordenar". */
export function OrdenControles({ nombre, esPrimero, esUltimo, onMover }: OrdenControlesProps) {
  return (
    <div className="flex shrink-0 gap-1.5">
      <IconButton icono={ArrowUp} etiqueta={`Subir ${nombre}`} tamano={36} disabled={esPrimero} onClick={() => onMover(-1)} />
      <IconButton icono={ArrowDown} etiqueta={`Bajar ${nombre}`} tamano={36} disabled={esUltimo} onClick={() => onMover(1)} />
    </div>
  )
}
