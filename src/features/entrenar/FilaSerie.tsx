import { Check } from 'lucide-react'
import { useState } from 'react'

import { actualizarSerie, completarSerie, desmarcarSerie, ErrorEntrenamiento, type ValoresSerie } from '../../db/entrenamientos'
import type { ModoRegistro, ObjetivoEjercicio, Serie } from '../../db/tipos'
import { cn } from '../../lib/cn'
import { formatearNumero, interpretarNumero } from '../../lib/formato'
import { vibrar } from '../../lib/hooks'
import { columnasSeries } from './columnas'
import { formatearSerie } from './consultas'

type FilaSerieProps = {
  serie: Serie
  /** Número visible ("1", "2"…) o "C" para calentamiento. */
  etiqueta: string
  anterior: Serie | undefined
  objetivo: ObjetivoEjercicio
  registro: ModoRegistro
  descansoSeg: number
  onTocarNumero: () => void
  onError: (mensaje: string) => void
}

const aTexto = (v: number | undefined) => (v === undefined ? '' : formatearNumero(v))

export function FilaSerie({ serie, etiqueta, anterior, objetivo, registro, descansoSeg, onTocarNumero, onError }: FilaSerieProps) {
  const conPeso = registro === 'peso-reps'
  const porTiempo = registro === 'tiempo'
  const [peso, setPeso] = useState(aTexto(serie.pesoKg))
  const [cantidad, setCantidad] = useState(aTexto(porTiempo ? serie.duracionSeg : serie.reps))
  const [faltan, setFaltan] = useState(false)
  const hecha = serie.completadaEn !== undefined
  const nombre = etiqueta === 'C' ? 'calentamiento' : `serie ${etiqueta}`

  // Sugerencias: lo de la vez anterior o, si no hay, el objetivo de la rutina.
  const sugPeso = anterior?.pesoKg
  const sugCantidad = porTiempo
    ? (anterior?.duracionSeg ?? objetivo.duracionSeg)
    : (anterior?.reps ?? objetivo.repsMax ?? objetivo.repsMin)

  const leer = (texto: string) => (texto.trim() === '' ? undefined : (interpretarNumero(texto) ?? null))

  const guardarCampo = async (campo: 'peso' | 'cantidad') => {
    const texto = campo === 'peso' ? peso : cantidad
    const valor = leer(texto)
    if (valor === null) {
      // Texto inválido: volver al valor guardado.
      if (campo === 'peso') setPeso(aTexto(serie.pesoKg))
      else setCantidad(aTexto(porTiempo ? serie.duracionSeg : serie.reps))
      return
    }
    const clave = campo === 'peso' ? 'pesoKg' : porTiempo ? 'duracionSeg' : 'reps'
    if (serie[clave] === valor) return
    try {
      await actualizarSerie(serie.id, { [clave]: valor })
      setFaltan(false)
    } catch (e) {
      onError(e instanceof ErrorEntrenamiento ? e.message : 'No se pudo guardar')
      if (campo === 'peso') setPeso(aTexto(serie.pesoKg))
      else setCantidad(aTexto(porTiempo ? serie.duracionSeg : serie.reps))
    }
  }

  const alternar = async () => {
    if (hecha) {
      await desmarcarSerie(serie.id)
      return
    }
    const p = leer(peso) ?? undefined
    const c = leer(cantidad) ?? undefined
    const valorPeso = conPeso ? (p ?? sugPeso) : undefined
    const valorCantidad = c ?? sugCantidad
    if ((conPeso && valorPeso === undefined) || !valorCantidad) {
      setFaltan(true)
      onError(porTiempo ? 'Indicá los segundos' : conPeso ? 'Indicá peso y repeticiones' : 'Indicá las repeticiones')
      return
    }
    const valores: ValoresSerie = porTiempo ? { duracionSeg: valorCantidad } : { reps: valorCantidad }
    if (conPeso) valores.pesoKg = valorPeso
    try {
      await completarSerie(serie.id, valores, descansoSeg)
      if (conPeso) setPeso(aTexto(valorPeso))
      setCantidad(aTexto(valorCantidad))
      setFaltan(false)
      vibrar()
    } catch (e) {
      onError(e instanceof ErrorEntrenamiento ? e.message : 'No se pudo guardar')
    }
  }

  const campo = (error: boolean) =>
    cn(
      'cifras h-11 w-full min-w-0 rounded-interno bg-fondo text-center text-[1.0625rem]! font-semibold text-carbon outline-none',
      'placeholder:font-medium placeholder:text-topo-texto focus:bg-blanco focus:ring-2 focus:ring-lavanda',
      hecha && 'bg-blanco/70',
      error && 'ring-2 ring-alerta',
    )

  return (
    <li
      className={cn(
        'grid items-center rounded-interno px-1 py-1 transition-colors duration-200',
        columnasSeries(registro),
        hecha && 'bg-lavanda-50',
      )}
    >
      <button
        type="button"
        onClick={onTocarNumero}
        aria-label={`Opciones de la ${nombre}`}
        className={cn(
          'area-toque cifras grid size-8 place-items-center rounded-full text-pie font-bold',
          etiqueta === 'C' ? 'bg-malva-50 text-topo-texto' : 'text-lavanda-tinta',
        )}
      >
        {etiqueta}
      </button>
      <span className="cifras truncate text-pie text-topo-texto" aria-label={`Anterior: ${anterior ? formatearSerie(anterior) : 'sin datos'}`}>
        {anterior ? formatearSerie(anterior) : '—'}
      </span>
      {conPeso && (
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={`Peso ${nombre} (kg)`}
          value={peso}
          placeholder={sugPeso !== undefined ? formatearNumero(sugPeso) : 'kg'}
          onChange={(e) => setPeso(e.target.value)}
          onBlur={() => void guardarCampo('peso')}
          onFocus={(e) => e.currentTarget.select()}
          className={campo(faltan && !peso && sugPeso === undefined)}
        />
      )}
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={porTiempo ? `Segundos ${nombre}` : `Repeticiones ${nombre}`}
        value={cantidad}
        placeholder={sugCantidad !== undefined ? String(sugCantidad) : porTiempo ? 's' : 'reps'}
        onChange={(e) => setCantidad(e.target.value)}
        onBlur={() => void guardarCampo('cantidad')}
        onFocus={(e) => e.currentTarget.select()}
        className={campo(faltan && !cantidad && sugCantidad === undefined)}
      />
      <button
        type="button"
        onClick={() => void alternar()}
        aria-pressed={hecha}
        aria-label={hecha ? `Desmarcar ${nombre}` : `Completar ${nombre}`}
        className={cn(
          'grid size-11 place-items-center justify-self-center rounded-full max-[359px]:size-10 transition duration-200 ease-suave active:scale-95',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta',
          hecha ? 'bg-lavanda text-carbon shadow-suave' : 'bg-niebla/70 text-topo-texto',
        )}
      >
        <Check aria-hidden size={20} strokeWidth={2.25} />
      </button>
    </li>
  )
}
