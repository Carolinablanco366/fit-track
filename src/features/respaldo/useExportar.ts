import { useState } from 'react'

import { useToast } from '../../components/ui'
import { exportarCopia } from './exportar'

export function useExportar() {
  const { mostrar } = useToast()
  const [exportando, setExportando] = useState(false)
  const exportar = async () => {
    setExportando(true)
    try {
      const r = await exportarCopia()
      mostrar(
        r === 'guardado' ? 'Copia de seguridad lista' : r === 'descargado' ? 'Copia descargada' : 'No se guardó la copia',
      )
    } catch {
      mostrar('No se pudo crear la copia. Intentá de nuevo.')
    } finally {
      setExportando(false)
    }
  }
  return { exportar, exportando }
}
