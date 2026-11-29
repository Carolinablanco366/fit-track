import { Droplet, Minus, Plus, Zap } from 'lucide-react'
import { useState } from 'react'

import { Button, NumberStepper, ProgressBar } from '../../components/ui'
import { guardarHabitos, NOMBRE_ENERGIA, sumarAgua, VASO_ML } from '../../db/habitos'
import { cn } from '../../lib/cn'
import { formatearNumero } from '../../lib/formato'

const litros = (ml: number) => `${formatearNumero(ml / 1000)} l`

/** Vasos de 250 ml: tocar un vaso llena hasta ahí; tocar el último lleno lo vacía. */
export function ControlAgua({ fecha, aguaMl, metaMl }: { fecha: string; aguaMl: number; metaMl: number }) {
  const vasos = Math.max(1, Math.round(metaMl / VASO_ML))
  const llenos = Math.floor(aguaMl / VASO_ML)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <p className="cifras text-[1.375rem] leading-7 font-bold">
          {litros(aguaMl)} <span className="text-pie font-medium text-topo-texto">/ {litros(metaMl)}</span>
        </p>
        {aguaMl >= metaMl && <span className="text-pie font-semibold text-logro-tinta">¡Meta cumplida!</span>}
      </div>
      <ProgressBar valor={aguaMl} maximo={metaMl} etiqueta="Agua del día" />
      <div
        role="group"
        aria-label="Vasos de agua"
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${Math.min(vasos, 8)}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: vasos }, (_, i) => {
          const lleno = i < llenos
          return (
            <button
              key={i}
              type="button"
              aria-label={`Vaso ${i + 1}${lleno ? ' (lleno)' : ''}`}
              aria-pressed={lleno}
              onClick={() => void guardarHabitos(fecha, { aguaMl: (i + 1 === llenos ? i : i + 1) * VASO_ML })}
              className={cn(
                'area-toque-justa grid aspect-square max-h-11 w-full place-items-center rounded-interno transition-colors duration-150 active:scale-95',
                lleno ? 'bg-lavanda-50 text-lavanda-tinta' : 'bg-niebla/50 text-topo',
              )}
            >
              <Droplet aria-hidden size={18} strokeWidth={1.75} fill={lleno ? 'currentColor' : 'none'} fillOpacity={0.35} />
            </button>
          )
        })}
      </div>
      <div className="flex gap-2">
        <Button
          tamano="sm"
          variante="secundario"
          icono={Minus}
          aria-label="Restar 250 ml"
          disabled={aguaMl <= 0}
          onClick={() => void sumarAgua(fecha, -VASO_ML)}
        >
          250 ml
        </Button>
        <Button tamano="sm" icono={Plus} aria-label="Sumar 250 ml" onClick={() => void sumarAgua(fecha, VASO_ML)}>
          250 ml
        </Button>
      </div>
    </div>
  )
}

/** Horas de sueño: estado local para que los toques rápidos no se pierdan. */
export function ControlSueno({ fecha, horas, metaHoras }: { fecha: string; horas: number | undefined; metaHoras: number }) {
  const [valor, setValor] = useState(horas)
  if (valor === undefined) {
    return (
      <Button
        variante="secundario"
        bloque
        onClick={() => {
          setValor(metaHoras)
          void guardarHabitos(fecha, { suenoHoras: metaHoras })
        }}
      >
        Registrar sueño
      </Button>
    )
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <NumberStepper
        etiqueta="Horas de sueño"
        unidad="h"
        decimales
        paso={0.5}
        min={0}
        max={14}
        valor={valor}
        onChange={(v) => {
          setValor(v)
          void guardarHabitos(fecha, { suenoHoras: v })
        }}
      />
      <p className="cifras text-pie text-topo-texto">
        {valor >= metaHoras ? '¡Descansaste lo que te propusiste!' : `Meta: ${formatearNumero(metaHoras)} h`}
      </p>
    </div>
  )
}

export function ControlEnergia({ fecha, energia }: { fecha: string; energia: number | undefined }) {
  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="Nivel de energía" className="grid grid-cols-5 gap-1.5">
        {NOMBRE_ENERGIA.map((nombre, i) => {
          const nivel = (i + 1) as 1 | 2 | 3 | 4 | 5
          const activo = energia === nivel
          return (
            <button
              key={nombre}
              type="button"
              role="radio"
              aria-checked={activo}
              aria-label={`Energía ${nombre.toLowerCase()}`}
              onClick={() => void guardarHabitos(fecha, { energia: activo ? undefined : nivel })}
              className={cn(
                'flex h-14 flex-col items-center justify-center gap-0.5 rounded-interno transition-colors duration-150',
                activo ? 'bg-lavanda text-carbon shadow-suave' : energia && nivel < energia ? 'bg-lavanda-50 text-lavanda-tinta' : 'bg-niebla/50 text-topo-texto',
              )}
            >
              <Zap aria-hidden size={16} strokeWidth={1.75} fill={activo || (energia !== undefined && nivel < energia) ? 'currentColor' : 'none'} fillOpacity={0.3} />
              <span className="cifras text-pie font-bold">{nivel}</span>
            </button>
          )
        })}
      </div>
      <p className="text-center text-pie text-topo-texto">{energia ? NOMBRE_ENERGIA[energia - 1] : '¿Cómo está tu energía hoy?'}</p>
    </div>
  )
}
