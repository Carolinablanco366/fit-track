import { useLiveQuery } from 'dexie-react-hooks'
import { CircleAlert, CircleCheck, FileDown, FileUp, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { BottomSheet, Button, Card, NumberStepper, SectionTitle, useToast } from '../../components/ui'
import { guardarAjustes } from '../../db/ajustes'
import { deshacerImportacion, estadoCopia, obtenerResguardo } from '../../db/respaldo'
import { fechaNumerica } from '../../lib/formato'
import { textoUltimaCopia } from './textos'
import { useExportar } from './useExportar'

/** Sección "Copia de seguridad" de Ajustes. */
export function SeccionRespaldo() {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const { exportar, exportando } = useExportar()
  const datos = useLiveQuery(async () => ({ estado: await estadoCopia(), resguardo: await obtenerResguardo() }), [])
  const [cadaDias, setCadaDias] = useState<number | null>(null)
  const [restaurar, setRestaurar] = useState(false)
  if (!datos) return null
  const { estado, resguardo } = datos
  const dias = cadaDias ?? estado.cadaDias

  return (
    <section className="flex flex-col gap-3" aria-label="Copia de seguridad">
      <SectionTitle>Copia de seguridad</SectionTitle>
      <Card className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          {estado.pendiente ? (
            <CircleAlert aria-hidden size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-alerta" />
          ) : (
            <CircleCheck aria-hidden size={22} strokeWidth={1.75} className="mt-0.5 shrink-0 text-logro" />
          )}
          <div>
            <p className="cifras font-semibold">{textoUltimaCopia(estado)}</p>
            <p className="text-pie text-topo-texto">
              {estado.pendiente ? 'Te recomendamos hacer una copia ahora.' : 'Tus datos están respaldados.'}
            </p>
          </div>
        </div>
        <p className="text-pie text-topo-texto">
          Tus datos viven solo en este iPhone. Al exportar, elegí <strong className="font-semibold text-carbon">Guardar en Archivos</strong> y
          guardala en iCloud Drive para no perderla si cambiás de teléfono.
        </p>
        <Button icono={FileDown} bloque disabled={exportando} onClick={() => void exportar()}>
          Exportar copia
        </Button>
        <Button variante="secundario" icono={FileUp} bloque onClick={() => navigate('/ajustes/importar')}>
          Importar copia
        </Button>
        <div className="flex flex-col items-center gap-1 border-t border-niebla/70 pt-4">
          <NumberStepper
            etiqueta="Recordarme cada"
            unidad="días"
            valor={dias}
            min={1}
            max={30}
            onChange={(v) => {
              setCadaDias(v)
              void guardarAjustes({ recordatorioCopiaDias: v })
            }}
          />
        </div>
        {resguardo && (
          <Button variante="discreto" icono={RotateCcw} bloque onClick={() => setRestaurar(true)}>
            Restaurar datos anteriores a la importación
          </Button>
        )}
      </Card>

      <BottomSheet abierto={restaurar} onCerrar={() => setRestaurar(false)} titulo="¿Restaurar datos anteriores?">
        {resguardo && (
          <div className="flex flex-col gap-4 pb-2">
            <p className="text-cuerpo text-topo-texto">
              Vas a volver a los datos que tenías antes de la importación del {fechaNumerica(new Date(resguardo.creadoEn))}. Lo
              registrado después de esa importación se reemplaza.
            </p>
            <Button
              variante="peligro"
              bloque
              onClick={async () => {
                await deshacerImportacion()
                setRestaurar(false)
                mostrar('Se restauraron tus datos anteriores')
              }}
            >
              Sí, restaurar
            </Button>
            <Button variante="discreto" bloque onClick={() => setRestaurar(false)}>
              Cancelar
            </Button>
          </div>
        )}
      </BottomSheet>
    </section>
  )
}
