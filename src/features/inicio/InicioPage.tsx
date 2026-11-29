import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Droplet, Dumbbell, Flame, Moon, Play, Plus, Sparkles, Trophy, Zap } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { Logo } from '../../app/Logo'
import { Button, Card, Chip, EmptyState, IconButton, ProgressBar, ProgressRing, SectionTitle, StatTile, useToast } from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import { ErrorEntrenamiento, iniciarEntrenamiento } from '../../db/entrenamientos'
import { diaDeSemana, variacion } from '../../db/estadisticas'
import { NOMBRE_ENERGIA, sumarAgua, VASO_ML } from '../../db/habitos'
import { NOMBRE_RECORD } from '../../db/records'
import { cn } from '../../lib/cn'
import { fechaLarga, fechaNumerica, formatearDuracion, formatearNumero } from '../../lib/formato'
import { formatearMarca } from '../historial/consultas'
import { GuiaInstalacion } from '../instalacion/GuiaInstalacion'
import { AvisoCopia } from '../respaldo/AvisoCopia'
import { cargarInicio, type DatosInicio } from './consultas'
import { mensajeDelDia } from './mensajes'

const LETRAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const NOMBRES_DIA = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

function textoObjetivo(dias: number, min: number, max: number) {
  if (dias >= max) return '¡Semana perfecta! Cumpliste todo lo que te propusiste.'
  if (dias >= min) return `¡Objetivo cumplido! Con ${max} días es semana perfecta.`
  const faltan = min - dias
  return `Te ${faltan === 1 ? 'falta' : 'faltan'} ${plural(faltan, 'día', 'días')} para tu objetivo.`
}

function SemanaEnFila({ dias, hoy }: { dias: number[]; hoy: number }) {
  return (
    <ol aria-label="Días entrenados esta semana" className="grid grid-cols-7 gap-1.5">
      {LETRAS.map((letra, i) => {
        const dia = i + 1
        const entreno = dias.includes(dia)
        const esHoy = dia === hoy
        return (
          <li key={dia} className="flex flex-col items-center gap-1.5">
            <span className={cn('text-etiqueta', esHoy ? 'text-lavanda-tinta' : 'text-topo-texto')}>{letra}</span>
            <span
              role="img"
              aria-label={`${NOMBRES_DIA[i]}${esHoy ? ' (hoy)' : ''}: ${entreno ? 'entrenaste' : dia > hoy ? 'por venir' : 'sin entrenamiento'}`}
              className={cn(
                'grid size-9 place-items-center rounded-full transition-colors',
                entreno ? 'bg-linear-135 from-malva to-lavanda text-carbon' : 'bg-niebla/60',
                esHoy && 'ring-2 ring-lavanda ring-offset-2 ring-offset-fondo',
                !entreno && dia > hoy && 'bg-niebla/30',
              )}
            >
              {entreno && <Dumbbell aria-hidden size={15} strokeWidth={2} />}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Proximo({ datos }: { datos: DatosInicio }) {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const [iniciando, setIniciando] = useState(false)
  const { proximo, rutina, ajustes, entrenoHoy } = datos

  if (!rutina || !proximo) {
    return (
      <Card className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-etiqueta uppercase text-lavanda-tinta">Próximo entrenamiento</p>
          <p className="mt-1 text-cuerpo text-topo-texto">
            {rutina ? 'Agregá días y ejercicios a tu rutina.' : 'Creá tu rutina para recibir sugerencias.'}
          </p>
        </div>
        <Button tamano="sm" onClick={() => navigate(rutina ? `/rutinas/${rutina.id}` : '/rutinas')}>
          {rutina ? 'Ver rutina' : 'Crear rutina'}
        </Button>
      </Card>
    )
  }

  const { dia, nombres } = proximo
  const { min, max } = ajustes.ejerciciosPorDia
  const empezar = async () => {
    setIniciando(true)
    try {
      const e = await iniciarEntrenamiento({ diaId: dia.id })
      navigate(`/entrenamiento/${e.id}`)
    } catch (error) {
      mostrar(error instanceof ErrorEntrenamiento ? error.message : 'No se pudo empezar')
    } finally {
      setIniciando(false)
    }
  }

  return (
    <Card className="flex flex-col gap-3" aria-label="Próximo entrenamiento">
      <div>
        <p className="text-etiqueta uppercase text-lavanda-tinta">
          {entrenoHoy ? 'Para tu próximo entrenamiento' : 'Próximo entrenamiento'}
        </p>
        <h2 className="text-encabezado">{dia.nombre}</h2>
        <p className="cifras text-pie text-topo-texto">
          {rutina.nombre} · {plural(nombres.length, 'ejercicio', 'ejercicios')}
          {nombres.length > 0 && (nombres.length < min || nombres.length > max) && ` (recomendado ${min}–${max})`}
        </p>
      </div>
      {dia.grupos.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {dia.grupos.map((g) => (
            <Chip key={g}>{NOMBRE_GRUPO[g]}</Chip>
          ))}
        </div>
      )}
      {nombres.length > 0 && (
        <p className="text-pie text-topo-texto">
          {nombres.length <= 4 ? nombres.join(' · ') : `${nombres.slice(0, 4).join(' · ')} y ${nombres.length - 4} más`}
        </p>
      )}
      {!datos.enCurso && (
        <Button icono={Play} bloque disabled={iniciando} onClick={() => void empezar()}>
          Empezar
        </Button>
      )}
    </Card>
  )
}

function HabitosHoy({ datos }: { datos: DatosInicio }) {
  const { habitosHoy: h, ajustes } = datos
  const agua = h.aguaMl ?? 0
  return (
    <Card className="flex flex-col gap-3" aria-label="Hábitos de hoy">
      <SectionTitle
        accion={
          <Link to="/habitos" className="area-toque py-2 text-pie font-semibold text-lavanda-tinta">
            Ver todo
          </Link>
        }
      >
        Hábitos de hoy
      </SectionTitle>
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
          <Droplet aria-hidden size={18} strokeWidth={1.75} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex justify-between text-pie">
            <span className="font-semibold">Agua</span>
            <span className="cifras text-topo-texto">
              {formatearNumero(agua / 1000)} / {formatearNumero(ajustes.metaAguaMl / 1000)} l
            </span>
          </div>
          <ProgressBar valor={agua} maximo={ajustes.metaAguaMl} etiqueta="Agua de hoy" />
        </div>
        <IconButton icono={Plus} etiqueta="Sumar un vaso de agua" variante="primario" tamano={40} onClick={() => void sumarAgua(h.fecha, VASO_ML)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/habitos" className="flex items-center gap-3 rounded-interno bg-fondo px-3 py-2.5">
          <Moon aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-lavanda-tinta" />
          <span className="flex flex-col">
            <span className="text-etiqueta uppercase text-topo-texto">Sueño</span>
            <span className="cifras font-semibold">{h.suenoHoras !== undefined ? `${formatearNumero(h.suenoHoras)} h` : 'Registrar'}</span>
          </span>
        </Link>
        <Link to="/habitos" className="flex items-center gap-3 rounded-interno bg-fondo px-3 py-2.5">
          <Zap aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-lavanda-tinta" />
          <span className="flex flex-col">
            <span className="text-etiqueta uppercase text-topo-texto">Energía</span>
            <span className="font-semibold">{h.energia ? NOMBRE_ENERGIA[h.energia - 1] : 'Registrar'}</span>
          </span>
        </Link>
      </div>
    </Card>
  )
}

export function InicioPage() {
  const navigate = useNavigate()
  const hoy = new Date()
  const datos = useLiveQuery(() => cargarInicio(), [])

  const encabezado = (
    <header className="flex items-start justify-between pt-2">
      <div>
        <p className="text-pie text-topo-texto">{fechaLarga(hoy)}</p>
        <h1 className="text-titulo">Hola, Caro</h1>
      </div>
      <Logo className="mt-1 text-[0.6875rem]" />
    </header>
  )

  const mensaje = (
    <Card variante="suave" className="flex gap-3" aria-label="Mensaje del día">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blanco text-lavanda-tinta">
        <Sparkles aria-hidden size={18} strokeWidth={1.75} />
      </span>
      <div>
        <p className="text-etiqueta uppercase text-lavanda-tinta">Mensaje del día</p>
        <p className="mt-1 text-cuerpo font-semibold text-carbon">{mensajeDelDia(hoy)}</p>
      </div>
    </Card>
  )

  if (!datos) {
    return (
      <div className="flex flex-col gap-5">
        {encabezado}
        {mensaje}
      </div>
    )
  }

  const { ajustes, enCurso, semanas, racha, ultimoRecord, total } = datos
  const actual = semanas.at(-1)!
  const anterior = semanas.at(-2)!
  const dias = actual.diasEntrenados.length
  const { min, max } = ajustes.objetivoSemanal

  return (
    <div className="flex flex-col gap-5">
      {encabezado}
      {mensaje}
      <GuiaInstalacion />
      <AvisoCopia />

      {enCurso && (
        <Card className="flex items-center gap-3 ring-2 ring-malva">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
            <Play aria-hidden size={18} strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-etiqueta uppercase text-lavanda-tinta">Entrenamiento en curso</p>
            <p className="truncate font-semibold">{enCurso.titulo}</p>
          </div>
          <Button tamano="sm" onClick={() => navigate(`/entrenamiento/${enCurso.id}`)}>
            Continuar
          </Button>
        </Card>
      )}

      <Card variante="destacada" className="flex items-center gap-4" aria-label="Objetivo semanal">
        <ProgressRing valor={dias} maximo={min} etiqueta="Objetivo semanal" tamano={100} className="shrink-0">
          <div>
            <p className="cifras text-[1.75rem] leading-8 font-bold tracking-tight">
              {dias}/{min}
            </p>
            <p className="text-pie text-topo-texto">días</p>
          </div>
        </ProgressRing>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div>
            <p className="text-etiqueta uppercase text-lavanda-tinta">Objetivo semanal</p>
            <p className="cifras text-pie text-topo-texto">Meta: {min}–{max} días</p>
          </div>
          <p className="text-cuerpo font-semibold">{textoObjetivo(dias, min, max)}</p>
          <p className="inline-flex items-center gap-1.5 text-pie text-topo-texto">
            <Flame aria-hidden size={15} strokeWidth={1.75} className="text-lavanda-tinta" />
            {racha > 0 ? `Racha de ${plural(racha, 'semana', 'semanas')}` : 'Tu racha empieza esta semana'}
          </p>
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <SectionTitle
          accion={
            <Link to="/calendario" className="area-toque py-2 text-pie font-semibold text-lavanda-tinta">
              Ver calendario
            </Link>
          }
        >
          Esta semana
        </SectionTitle>
        <SemanaEnFila dias={actual.diasEntrenados} hoy={diaDeSemana(hoy)} />
      </section>

      <HabitosHoy datos={datos} />

      {total > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          <StatTile
            etiqueta="Volumen"
            valor={formatearNumero(Math.round(actual.volumenKg))}
            unidad="kg"
            variacion={variacion(actual.volumenKg, anterior.volumenKg)}
            tendencia={semanas.map((s) => s.volumenKg)}
          />
          <StatTile
            etiqueta="Tiempo"
            valor={actual.duracionSeg > 0 ? formatearDuracion(actual.duracionSeg) : '0 min'}
            variacion={variacion(actual.duracionSeg, anterior.duracionSeg)}
            tendencia={semanas.map((s) => s.duracionSeg)}
          />
        </div>
      ) : (
        <Card>
          <EmptyState
            icono={Dumbbell}
            titulo="Tu primera semana empieza hoy"
            texto="Cuando termines tu primer entrenamiento, acá vas a ver tu volumen, tiempo y récords."
          />
        </Card>
      )}

      <Proximo datos={datos} />

      {ultimoRecord && (
        <Link
          to="/records"
          className="block rounded-tarjeta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta"
        >
          <Card variante="suave" className="flex items-center gap-3" aria-label="Último récord">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blanco text-logro">
              <Trophy aria-hidden size={20} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-etiqueta uppercase text-topo-texto">
                Último récord · {NOMBRE_RECORD[ultimoRecord.record.tipo]}
              </p>
              <p className="cifras font-semibold">
                {ultimoRecord.nombre} · {formatearMarca(ultimoRecord.record.tipo, ultimoRecord.record.valor, ultimoRecord.record.serie)}
              </p>
              <p className="cifras text-pie text-topo-texto">{fechaNumerica(new Date(ultimoRecord.record.fecha))}</p>
            </div>
            <ChevronRight aria-hidden size={18} strokeWidth={1.75} className="shrink-0 text-topo" />
          </Card>
        </Link>
      )}
    </div>
  )
}
