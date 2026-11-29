import { useLiveQuery } from 'dexie-react-hooks'
import { CloudUpload } from 'lucide-react'

import { Button, Card } from '../../components/ui'
import { estadoCopia, posponerRecordatorio } from '../../db/respaldo'
import { textoRecordatorio } from './textos'
import { useExportar } from './useExportar'

/** Recordatorio visual en Inicio cuando pasaron los días configurados sin copia. */
export function AvisoCopia() {
  const estado = useLiveQuery(() => estadoCopia(), [])
  const { exportar, exportando } = useExportar()
  if (!estado?.mostrarRecordatorio) return null
  return (
    <Card className="flex flex-col gap-3 ring-2 ring-malva" aria-label="Recordatorio de copia de seguridad">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <CloudUpload aria-hidden size={20} strokeWidth={1.75} />
        </span>
        <div>
          <p className="text-etiqueta uppercase text-lavanda-tinta">Copia de seguridad</p>
          <p className="font-semibold">{textoRecordatorio(estado)}</p>
          <p className="text-pie text-topo-texto">Guardala en Archivos o iCloud Drive para no perder tu progreso.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button tamano="sm" disabled={exportando} onClick={() => void exportar()}>
          Hacer copia
        </Button>
        <Button tamano="sm" variante="discreto" onClick={() => void posponerRecordatorio()}>
          Más tarde
        </Button>
      </div>
    </Card>
  )
}
