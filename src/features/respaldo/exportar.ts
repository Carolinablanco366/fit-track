import { crearRespaldo, nombreArchivo, registrarCopia } from '../../db/respaldo'

export type ResultadoExportar = 'guardado' | 'descargado' | 'cancelado'

/**
 * Genera el archivo y lo entrega al sistema:
 * - En iPhone abre la hoja de compartir, desde donde se elige
 *   "Guardar en Archivos" (iCloud Drive o En mi iPhone).
 * - Si el navegador no permite compartir archivos, lo descarga.
 * Solo se registra la copia cuando no se canceló.
 */
export async function exportarCopia(): Promise<ResultadoExportar> {
  const respaldo = await crearRespaldo()
  const nombre = nombreArchivo()
  const archivo = new File([JSON.stringify(respaldo, null, 1)], nombre, { type: 'application/json' })

  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Copia de seguridad de FIT BY CARO' })
      await registrarCopia()
      return 'guardado'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelado'
      // Si compartir falla por otro motivo, se intenta la descarga.
    }
  }

  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  await registrarCopia()
  return 'descargado'
}
