import { Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  BottomSheet,
  Button,
  Chip,
  NumberStepper,
  OptionGroup,
  TextArea,
  TextField,
} from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import {
  actualizarPrescripcion,
  ErrorRutina,
  PRESCRIPCION_INICIAL,
  type DatosDia,
  type DatosRutina,
} from '../../db/rutinas'
import { GRUPOS_MUSCULARES, type Ejercicio, type EjercicioDia, type GrupoMuscular } from '../../db/tipos'
import { DIAS_SEMANA_CORTOS, formatearSegundos } from '../../lib/formato'

type Errores = Record<string, string | undefined>

function useEnvio() {
  const [errores, setErrores] = useState<Errores>({})
  const [enviando, setEnviando] = useState(false)
  const enviar = async (accion: () => Promise<void>) => {
    setEnviando(true)
    try {
      await accion()
    } catch (error) {
      setErrores(error instanceof ErrorRutina ? error.campos : { general: 'No se pudo guardar. Intentá de nuevo.' })
    } finally {
      setEnviando(false)
    }
  }
  return { errores, setErrores, enviando, enviar }
}

/* ── Rutina: crear o renombrar ──────────────────────────────────────────── */

type HojaRutinaProps = {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  inicial?: DatosRutina
  textoBoton: string
  onGuardar: (datos: DatosRutina) => Promise<void>
}

export function HojaRutina({ abierto, onCerrar, titulo, inicial, textoBoton, onGuardar }: HojaRutinaProps) {
  return (
    <BottomSheet abierto={abierto} onCerrar={onCerrar} titulo={titulo}>
      {abierto && <FormRutina inicial={inicial} textoBoton={textoBoton} onGuardar={onGuardar} />}
    </BottomSheet>
  )
}

function FormRutina({
  inicial,
  textoBoton,
  onGuardar,
}: Pick<HojaRutinaProps, 'inicial' | 'textoBoton' | 'onGuardar'>) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [notas, setNotas] = useState(inicial?.notas ?? '')
  const { errores, setErrores, enviando, enviar } = useEnvio()

  return (
    <form
      noValidate
      className="flex flex-col gap-4 pb-2"
      onSubmit={(e) => {
        e.preventDefault()
        void enviar(() => onGuardar({ nombre, notas }))
      }}
    >
      <TextField
        etiqueta="Nombre de la rutina"
        placeholder="Ej.: Glúteos y piernas · 4 días"
        value={nombre}
        maxLength={40}
        onChange={(e) => {
          setNombre(e.target.value)
          setErrores({})
        }}
        error={errores.nombre ?? errores.general}
      />
      <TextArea
        etiqueta="Notas"
        ayuda="Opcional: objetivo, bloque, duración…"
        rows={3}
        value={notas}
        maxLength={300}
        onChange={(e) => setNotas(e.target.value)}
        error={errores.notas}
      />
      <Button type="submit" bloque disabled={enviando}>
        {textoBoton}
      </Button>
    </form>
  )
}

/* ── Día: crear o editar ────────────────────────────────────────────────── */

type HojaDiaProps = {
  abierto: boolean
  onCerrar: () => void
  titulo: string
  inicial: DatosDia
  textoBoton: string
  onGuardar: (datos: DatosDia) => Promise<void>
  onEliminar?: () => Promise<void>
}

export function HojaDia(props: HojaDiaProps) {
  return (
    <BottomSheet abierto={props.abierto} onCerrar={props.onCerrar} titulo={props.titulo}>
      {props.abierto && <FormDia {...props} />}
    </BottomSheet>
  )
}

function FormDia({ inicial, textoBoton, onGuardar, onEliminar }: HojaDiaProps) {
  const [nombre, setNombre] = useState(inicial.nombre)
  const [grupos, setGrupos] = useState<GrupoMuscular[]>(inicial.grupos)
  const [diasSemana, setDiasSemana] = useState<number[]>(inicial.diasSemana ?? [])
  const [confirmar, setConfirmar] = useState(false)
  const { errores, setErrores, enviando, enviar } = useEnvio()

  const alternar = <T,>(lista: T[], valor: T) =>
    lista.includes(valor) ? lista.filter((x) => x !== valor) : [...lista, valor]

  if (confirmar && onEliminar) {
    return (
      <div className="flex flex-col gap-4 pb-2">
        <p className="text-cuerpo text-topo-texto">
          Se va a eliminar <strong className="font-semibold text-carbon">{inicial.nombre}</strong> con todos sus
          ejercicios. Tus entrenamientos registrados no se ven afectados.
        </p>
        <Button variante="peligro" bloque disabled={enviando} onClick={() => void enviar(onEliminar)}>
          Sí, eliminar día
        </Button>
        <Button variante="discreto" bloque onClick={() => setConfirmar(false)}>
          Cancelar
        </Button>
      </div>
    )
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5 pb-2"
      onSubmit={(e) => {
        e.preventDefault()
        void enviar(() => onGuardar({ nombre, grupos, diasSemana }))
      }}
    >
      <TextField
        etiqueta="Nombre del día"
        placeholder="Ej.: Día A · Glúteos e isquios"
        value={nombre}
        maxLength={40}
        onChange={(e) => {
          setNombre(e.target.value)
          setErrores({})
        }}
        error={errores.nombre ?? errores.general}
      />
      <OptionGroup leyenda="Grupos musculares" ayuda="Se usan para sugerirte ejercicios.">
        <div className="flex flex-wrap gap-2">
          {GRUPOS_MUSCULARES.map((g) => (
            <Chip key={g} seleccionado={grupos.includes(g)} onClick={() => setGrupos((l) => alternar(l, g))}>
              {NOMBRE_GRUPO[g]}
            </Chip>
          ))}
        </div>
      </OptionGroup>
      <OptionGroup leyenda="Días de la semana" ayuda="Opcional.">
        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEMANA_CORTOS.map((d, i) => (
            <Chip
              key={d}
              seleccionado={diasSemana.includes(i + 1)}
              onClick={() => setDiasSemana((l) => alternar(l, i + 1))}
              className="justify-center px-0"
            >
              {d}
            </Chip>
          ))}
        </div>
      </OptionGroup>
      <Button type="submit" bloque disabled={enviando}>
        {textoBoton}
      </Button>
      {onEliminar && (
        <Button variante="peligro" icono={Trash2} bloque onClick={() => setConfirmar(true)}>
          Eliminar día
        </Button>
      )}
    </form>
  )
}

/* ── Prescripción de un ejercicio del día ───────────────────────────────── */

type HojaPrescripcionProps = {
  item: EjercicioDia | null
  ejercicio: Ejercicio | undefined
  onCerrar: () => void
  onGuardado: () => void
  onQuitar: (item: EjercicioDia) => Promise<void>
}

export function HojaPrescripcion({ item, ejercicio, onCerrar, onGuardado, onQuitar }: HojaPrescripcionProps) {
  return (
    <BottomSheet abierto={item !== null} onCerrar={onCerrar} titulo={ejercicio?.nombre ?? 'Ejercicio'}>
      {item && (
        <FormPrescripcion key={item.id} item={item} ejercicio={ejercicio} onGuardado={onGuardado} onQuitar={onQuitar} />
      )}
    </BottomSheet>
  )
}

function FormPrescripcion({
  item,
  ejercicio,
  onGuardado,
  onQuitar,
}: Omit<HojaPrescripcionProps, 'item' | 'onCerrar'> & { item: EjercicioDia }) {
  const porTiempo = ejercicio?.registro === 'tiempo'
  const [series, setSeries] = useState(item.series)
  const [repsMin, setRepsMin] = useState(item.repsMin ?? PRESCRIPCION_INICIAL.repsMin)
  const [repsMax, setRepsMax] = useState(item.repsMax ?? PRESCRIPCION_INICIAL.repsMax)
  const [duracion, setDuracion] = useState(item.duracionSeg ?? PRESCRIPCION_INICIAL.duracionSeg)
  const [descanso, setDescanso] = useState(item.descansoSeg ?? PRESCRIPCION_INICIAL.descansoSeg)
  const [notas, setNotas] = useState(item.notas ?? '')
  const { errores, enviando, enviar } = useEnvio()
  const error = Object.values(errores).find(Boolean)

  return (
    <form
      noValidate
      className="flex flex-col gap-5 pb-2"
      onSubmit={(e) => {
        e.preventDefault()
        void enviar(async () => {
          await actualizarPrescripcion(item.id, {
            series,
            descansoSeg: descanso,
            notas,
            ...(porTiempo ? { duracionSeg: duracion } : { repsMin, repsMax }),
          })
          onGuardado()
        })
      }}
    >
      <NumberStepper etiqueta="Series" valor={series} onChange={setSeries} min={1} max={20} />
      {porTiempo ? (
        <NumberStepper etiqueta="Segundos por serie" valor={duracion} onChange={setDuracion} paso={5} min={5} max={600} />
      ) : (
        <div className="flex justify-around gap-2">
          <NumberStepper etiqueta="Reps mín." valor={repsMin} onChange={setRepsMin} min={1} max={100} compacto />
          <NumberStepper etiqueta="Reps máx." valor={repsMax} onChange={setRepsMax} min={1} max={100} compacto />
        </div>
      )}
      <div className="flex flex-col items-center gap-1">
        <NumberStepper etiqueta="Descanso" unidad="s" valor={descanso} onChange={setDescanso} paso={15} min={0} max={600} />
        <p className="cifras text-pie text-topo-texto">{descanso > 0 ? formatearSegundos(descanso) : 'Sin descanso'}</p>
      </div>
      <TextArea
        etiqueta="Notas"
        ayuda="Opcional: tempo, técnica, variante…"
        rows={2}
        value={notas}
        maxLength={200}
        onChange={(e) => setNotas(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-center text-pie text-alerta">
          {error}
        </p>
      )}
      <Button type="submit" bloque disabled={enviando}>
        Guardar
      </Button>
      <Button variante="peligro" icono={Trash2} bloque disabled={enviando} onClick={() => void enviar(() => onQuitar(item))}>
        Quitar del día
      </Button>
    </form>
  )
}
