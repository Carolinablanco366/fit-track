import { useLiveQuery } from 'dexie-react-hooks'
import { RotateCcw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'

import { Button, Card, IconButton, PageHeader, TextArea, TextField, useToast } from '../../components/ui'
import { ErrorEntrenamiento } from '../../db/entrenamientos'
import { guardarEdicion } from '../../db/historial'
import type { Serie } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { formatearNumero, interpretarNumero } from '../../lib/formato'
import { cargarSesion, type Sesion } from '../entrenar/consultas'

const dosDigitos = (n: number) => String(n).padStart(2, '0')
const aFecha = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`
}
const aHora = (t: number) => {
  const d = new Date(t)
  return `${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}`
}
const aTexto = (v: number | undefined) => (v === undefined ? '' : formatearNumero(v))

export function EditarEntrenamientoPage() {
  const { id = '' } = useParams()
  const sesion = useLiveQuery(async () => (await cargarSesion(id)) ?? null, [id])
  if (!sesion || sesion.entrenamiento.estado !== 'terminado') return null
  return <Formulario sesion={sesion} />
}

type Valores = { peso: string; cantidad: string }

function Formulario({ sesion }: { sesion: Sesion }) {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const { entrenamiento, ejercicios } = sesion
  const [fecha, setFecha] = useState(aFecha(entrenamiento.inicio))
  const [hora, setHora] = useState(aHora(entrenamiento.inicio))
  const [duracion, setDuracion] = useState(
    String(Math.max(1, Math.round(((entrenamiento.fin ?? entrenamiento.inicio) - entrenamiento.inicio) / 60_000))),
  )
  const [notas, setNotas] = useState(entrenamiento.notas ?? '')
  const [valores, setValores] = useState<Record<string, Valores>>(() =>
    Object.fromEntries(
      ejercicios.flatMap((e) =>
        e.series.map((s) => [
          s.id,
          { peso: aTexto(s.pesoKg), cantidad: aTexto(e.ejercicio?.registro === 'tiempo' ? s.duracionSeg : s.reps) },
        ]),
      ),
    ),
  )
  const [eliminar, setEliminar] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  const cambiar = (serieId: string, campo: keyof Valores, valor: string) =>
    setValores((v) => ({ ...v, [serieId]: { ...v[serieId]!, [campo]: valor } }))

  const alternarEliminar = (serieId: string) =>
    setEliminar((set) => {
      const nuevo = new Set(set)
      if (nuevo.has(serieId)) nuevo.delete(serieId)
      else nuevo.add(serieId)
      return nuevo
    })

  const guardar = async (evento: React.FormEvent) => {
    evento.preventDefault()
    setError(null)
    // Si no se tocó la fecha ni la hora, se conserva el inicio exacto (con segundos):
    // así el orden cronológico (y los récords) no cambia por redondeo.
    const sinCambiosDeFecha = fecha === aFecha(entrenamiento.inicio) && hora === aHora(entrenamiento.inicio)
    const inicio = sinCambiosDeFecha ? entrenamiento.inicio : new Date(`${fecha}T${hora || '00:00'}`).getTime()
    const duracionMin = interpretarNumero(duracion)
    if (!fecha || Number.isNaN(inicio)) return setError('Indicá una fecha válida')
    const series = []
    for (const e of ejercicios) {
      const porTiempo = e.ejercicio?.registro === 'tiempo'
      for (const s of e.series) {
        if (eliminar.has(s.id)) continue
        const v = valores[s.id]!
        const peso = v.peso.trim() === '' ? undefined : interpretarNumero(v.peso)
        const cantidad = v.cantidad.trim() === '' ? undefined : interpretarNumero(v.cantidad)
        if (peso === null || cantidad === null) return setError('Revisá los números: hay un valor que no es válido')
        series.push(porTiempo ? { id: s.id, duracionSeg: cantidad } : { id: s.id, pesoKg: peso, reps: cantidad })
      }
    }
    setGuardando(true)
    try {
      await guardarEdicion(entrenamiento.id, {
        inicio,
        duracionMin: duracionMin ?? Number.NaN,
        notas,
        series,
        eliminar: [...eliminar],
      })
      mostrar('Cambios guardados')
      navigate(`/historial/${entrenamiento.id}`, { replace: true })
    } catch (e) {
      setError(e instanceof ErrorEntrenamiento ? e.message : 'No se pudo guardar. Intentá de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  const etiquetas = (series: Serie[]) => {
    let n = 0
    return series.map((s) => (s.tipo === 'calentamiento' ? 'C' : String(++n)))
  }

  return (
    <>
      <PageHeader titulo="Editar entrenamiento" antetitulo={entrenamiento.titulo} volver />
      <form noValidate onSubmit={guardar} className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <TextField etiqueta="Fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            <TextField etiqueta="Hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
          <TextField
            etiqueta="Duración (minutos)"
            inputMode="numeric"
            value={duracion}
            onChange={(e) => setDuracion(e.target.value)}
          />
          <TextArea etiqueta="Notas" rows={3} maxLength={500} value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Card>

        {ejercicios.map((e) => {
          const porTiempo = e.ejercicio?.registro === 'tiempo'
          const conPeso = !porTiempo && e.ejercicio?.registro !== 'reps'
          const nombre = e.ejercicio?.nombre ?? 'Ejercicio'
          const labels = etiquetas(e.series)
          return (
            <Card key={e.ejercicioId} aria-label={nombre} className="flex flex-col gap-2 px-4">
              <h2 className="px-1 text-encabezado">{nombre}</h2>
              <ul className="flex flex-col gap-1">
                {e.series.map((s, i) => {
                  const borrada = eliminar.has(s.id)
                  const nombreSerie = labels[i] === 'C' ? 'calentamiento' : `serie ${labels[i]}`
                  return (
                    <li
                      key={s.id}
                      className={cn(
                        'grid items-center gap-2 px-1',
                        conPeso ? 'grid-cols-[2rem_1fr_1fr_2.75rem]' : 'grid-cols-[2rem_1fr_2.75rem]',
                        borrada && 'opacity-40',
                      )}
                    >
                      <span className="cifras text-center text-pie font-bold text-lavanda-tinta">{labels[i]}</span>
                      {conPeso && (
                        <div className="relative">
                          <input
                            aria-label={`Peso ${nombreSerie} (kg)`}
                            inputMode="decimal"
                            disabled={borrada}
                            value={valores[s.id]!.peso}
                            onChange={(ev) => cambiar(s.id, 'peso', ev.target.value)}
                            className="cifras h-11 w-full rounded-interno bg-fondo pr-8 text-center font-semibold outline-none focus:bg-blanco focus:ring-2 focus:ring-lavanda"
                          />
                          <span aria-hidden className="absolute top-1/2 right-3 -translate-y-1/2 text-pie text-topo-texto">
                            kg
                          </span>
                        </div>
                      )}
                      <div className="relative">
                        <input
                          aria-label={porTiempo ? `Segundos ${nombreSerie}` : `Repeticiones ${nombreSerie}`}
                          inputMode="numeric"
                          disabled={borrada}
                          value={valores[s.id]!.cantidad}
                          onChange={(ev) => cambiar(s.id, 'cantidad', ev.target.value)}
                          className="cifras h-11 w-full rounded-interno bg-fondo pr-10 text-center font-semibold outline-none focus:bg-blanco focus:ring-2 focus:ring-lavanda"
                        />
                        <span aria-hidden className="absolute top-1/2 right-3 -translate-y-1/2 text-pie text-topo-texto">
                          {porTiempo ? 's' : 'reps'}
                        </span>
                      </div>
                      <IconButton
                        icono={borrada ? RotateCcw : Trash2}
                        etiqueta={borrada ? `Restaurar ${nombreSerie} de ${nombre}` : `Quitar ${nombreSerie} de ${nombre}`}
                        variante="plano"
                        onClick={() => alternarEliminar(s.id)}
                      />
                    </li>
                  )
                })}
              </ul>
            </Card>
          )
        })}

        {error && (
          <p role="alert" className="text-center text-pie text-alerta">
            {error}
          </p>
        )}
        <div className="flex flex-col gap-2">
          <Button type="submit" bloque disabled={guardando}>
            Guardar cambios
          </Button>
          <Button variante="discreto" bloque onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </div>
      </form>
    </>
  )
}
