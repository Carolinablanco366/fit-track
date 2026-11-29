import { useState } from 'react'

import { BottomSheet, Button, NumberStepper, TextField } from '../../components/ui'
import { NOMBRE_ZONA, registrarMedidas, registrarPeso } from '../../db/cuerpo'
import { claveDia } from '../../db/estadisticas'
import { ZONAS_MEDIDA, type ZonaMedida } from '../../db/tipos'
import { formatearNumero, interpretarNumero } from '../../lib/formato'

type HojaProps = { abierto: boolean; onCerrar: () => void; onGuardado: () => void }

export function HojaPeso({ abierto, onCerrar, onGuardado, ultimo }: HojaProps & { ultimo?: number }) {
  return (
    <BottomSheet abierto={abierto} onCerrar={onCerrar} titulo="Registrar peso">
      {abierto && <FormPeso inicial={ultimo ?? 60} onGuardado={onGuardado} />}
    </BottomSheet>
  )
}

function FormPeso({ inicial, onGuardado }: { inicial: number; onGuardado: () => void }) {
  const hoy = claveDia(new Date())
  const [fecha, setFecha] = useState(hoy)
  const [peso, setPeso] = useState(inicial)
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      noValidate
      className="flex flex-col gap-5 pb-2"
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          await registrarPeso({ fecha, pesoKg: peso })
          onGuardado()
        } catch (err) {
          setError(err instanceof Error ? err.message : 'No se pudo guardar')
        }
      }}
    >
      <TextField etiqueta="Fecha" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
      <NumberStepper etiqueta="Peso" unidad="kg" valor={peso} onChange={setPeso} paso={0.1} min={20} max={300} decimales />
      <p className="-mt-2 text-center text-pie text-topo-texto">Si ya registraste ese día, se reemplaza.</p>
      {error && (
        <p role="alert" className="text-center text-pie text-alerta">
          {error}
        </p>
      )}
      <Button type="submit" bloque>
        Guardar peso
      </Button>
    </form>
  )
}

export function HojaMedidas({ abierto, onCerrar, onGuardado, ultimas }: HojaProps & { ultimas: Partial<Record<ZonaMedida, number>> }) {
  return (
    <BottomSheet abierto={abierto} onCerrar={onCerrar} titulo="Registrar medidas">
      {abierto && <FormMedidas ultimas={ultimas} onGuardado={onGuardado} />}
    </BottomSheet>
  )
}

function FormMedidas({ ultimas, onGuardado }: { ultimas: Partial<Record<ZonaMedida, number>>; onGuardado: () => void }) {
  const hoy = claveDia(new Date())
  const [fecha, setFecha] = useState(hoy)
  const [valores, setValores] = useState<Partial<Record<ZonaMedida, string>>>({})
  const [error, setError] = useState<string | null>(null)

  return (
    <form
      noValidate
      className="flex flex-col gap-4 pb-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const valoresCm: Partial<Record<ZonaMedida, number>> = {}
        for (const zona of ZONAS_MEDIDA) {
          const texto = valores[zona]?.trim()
          if (!texto) continue
          const n = interpretarNumero(texto)
          if (n === null) return setError(`Revisá la medida de ${NOMBRE_ZONA[zona].toLowerCase()}`)
          valoresCm[zona] = n
        }
        try {
          await registrarMedidas({ fecha, valoresCm })
          onGuardado()
        } catch (err) {
          setError(err instanceof Error ? err.message : 'No se pudo guardar')
        }
      }}
    >
      <TextField etiqueta="Fecha" type="date" max={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
      <p className="text-pie text-topo-texto">En centímetros. Completá solo las que midas hoy.</p>
      <div className="grid grid-cols-2 gap-3">
        {ZONAS_MEDIDA.map((zona) => (
          <TextField
            key={zona}
            etiqueta={NOMBRE_ZONA[zona]}
            inputMode="decimal"
            placeholder={ultimas[zona] !== undefined ? formatearNumero(ultimas[zona]!) : 'cm'}
            value={valores[zona] ?? ''}
            onChange={(e) => {
              setValores((v) => ({ ...v, [zona]: e.target.value }))
              setError(null)
            }}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-center text-pie text-alerta">
          {error}
        </p>
      )}
      <Button type="submit" bloque>
        Guardar medidas
      </Button>
    </form>
  )
}
