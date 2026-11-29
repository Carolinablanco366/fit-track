import { useLiveQuery } from 'dexie-react-hooks'
import { Share, SquarePlus, Smartphone } from 'lucide-react'

import { Button, Card } from '../../components/ui'
import { db } from '../../db/db'
import { esIPhone, estaInstalada } from './instalacion'

function Pasos() {
  return esIPhone() ? (
    <ol className="flex flex-col gap-2 text-cuerpo">
      <li className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <Share aria-hidden size={16} strokeWidth={1.75} />
        </span>
        <span>
          En Safari, tocá <strong className="font-semibold">Compartir</strong>.
        </span>
      </li>
      <li className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <SquarePlus aria-hidden size={16} strokeWidth={1.75} />
        </span>
        <span>
          Elegí <strong className="font-semibold">Agregar a inicio</strong>.
        </span>
      </li>
      <li className="flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <Smartphone aria-hidden size={16} strokeWidth={1.75} />
        </span>
        <span>Abrí FIT BY CARO desde su ícono.</span>
      </li>
    </ol>
  ) : (
    <p className="text-cuerpo">Usá la opción “Instalar app” o “Agregar a la pantalla de inicio” del menú de tu navegador.</p>
  )
}

const BENEFICIOS = 'Así se abre a pantalla completa, funciona sin conexión y tus datos quedan protegidos en el teléfono.'

/** Tarjeta en Inicio cuando la app se usa desde el navegador sin instalar. */
export function GuiaInstalacion() {
  const oculta = useLiveQuery(async () => !!(await db.meta.get('guiaInstalacionOculta')), [])
  if (oculta !== false || estaInstalada()) return null
  return (
    <Card className="flex flex-col gap-3" aria-label="Instalar la app">
      <div>
        <p className="text-etiqueta uppercase text-lavanda-tinta">Instalá FIT BY CARO</p>
        <p className="mt-1 text-pie text-topo-texto">{BENEFICIOS}</p>
      </div>
      <Pasos />
      <Button
        tamano="sm"
        variante="secundario"
        className="self-start"
        onClick={() => void db.meta.put({ clave: 'guiaInstalacionOculta', valor: true })}
      >
        Entendido
      </Button>
    </Card>
  )
}

/** Estado de instalación en Ajustes. */
export function EstadoInstalacion() {
  if (estaInstalada()) {
    return <p className="text-cuerpo">FIT BY CARO está instalada en tu pantalla de inicio.</p>
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-pie text-topo-texto">{BENEFICIOS}</p>
      <Pasos />
    </div>
  )
}
