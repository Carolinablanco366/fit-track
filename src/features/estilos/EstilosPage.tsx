import { Droplet, Dumbbell, Flame, Moon, Plus, Search, Timer, Trophy, Zap } from 'lucide-react'
import { useState } from 'react'

import {
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  ListGroup,
  ListItem,
  NumberStepper,
  PageHeader,
  ProgressBar,
  ProgressRing,
  SectionTitle,
  SegmentedControl,
  StatTile,
  TextField,
  useToast,
} from '../../components/ui'

const colores = [
  { nombre: 'Niebla', hex: '#E2E1E6', clase: 'bg-niebla', oficial: true },
  { nombre: 'Malva', hex: '#D7C2D5', clase: 'bg-malva', oficial: true },
  { nombre: 'Lavanda', hex: '#A89BB9', clase: 'bg-lavanda', oficial: true },
  { nombre: 'Topo', hex: '#9D9490', clase: 'bg-topo', oficial: true },
  { nombre: 'Blanco', hex: '#FFFFFF', clase: 'bg-blanco ring-1 ring-niebla ring-inset', oficial: true },
  { nombre: 'Carbón', hex: '#2E2C32', clase: 'bg-carbon', oficial: true },
  { nombre: 'Fondo', hex: '#F4F3F6', clase: 'bg-fondo ring-1 ring-niebla ring-inset', oficial: false },
  { nombre: 'Lavanda 50', hex: '#F1EEF5', clase: 'bg-lavanda-50', oficial: false },
  { nombre: 'Lavanda tinta', hex: '#6F6385', clase: 'bg-lavanda-tinta', oficial: false },
  { nombre: 'Malva 50', hex: '#F7F0F6', clase: 'bg-malva-50 ring-1 ring-niebla ring-inset', oficial: false },
  { nombre: 'Topo texto', hex: '#6E6662', clase: 'bg-topo-texto', oficial: false },
  { nombre: 'Logro', hex: '#8A9A92', clase: 'bg-logro', oficial: false },
  { nombre: 'Alerta', hex: '#A8606C', clase: 'bg-alerta', oficial: false },
]

const tipografia = [
  { clase: 'text-display', nombre: 'Display · 34/40 · 700', muestra: '82,5 kg' },
  { clase: 'text-titulo', nombre: 'Título · 24/30 · 700', muestra: 'Progreso' },
  { clase: 'text-encabezado', nombre: 'Encabezado · 17/24 · 600', muestra: 'Día B · Glúteos y piernas' },
  { clase: 'text-cuerpo', nombre: 'Cuerpo · 15/22 · 500', muestra: 'Registrá tus series con calma.' },
  { clase: 'text-boton', nombre: 'Botón · 15/20 · 600', muestra: 'Empezar entrenamiento' },
  { clase: 'text-pie text-topo-texto', nombre: 'Pie · 13/18 · 500', muestra: 'Última vez: 40 kg × 10' },
  { clase: 'text-etiqueta uppercase', nombre: 'Etiqueta · 11/14 · 700', muestra: 'Esta semana' },
]

const grupos = ['Glúteos', 'Piernas', 'Espalda', 'Pecho', 'Hombros', 'Brazos', 'Core']

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>{titulo}</SectionTitle>
      {children}
    </section>
  )
}

export function EstilosPage() {
  const { mostrar } = useToast()
  const [periodo, setPeriodo] = useState<'semana' | 'mes' | 'anio'>('semana')
  const [filtro, setFiltro] = useState('Glúteos')
  const [peso, setPeso] = useState(42.5)
  const [reps, setReps] = useState(10)
  const [panel, setPanel] = useState(false)

  return (
    <>
      <PageHeader titulo="Estilos" antetitulo="Guía visual · datos de ejemplo" volver />

      <div className="flex flex-col gap-8">
        <Bloque titulo="Colores">
          <Card className="grid grid-cols-3 gap-x-3 gap-y-4">
            {colores.map((c) => (
              <div key={c.hex} className="flex flex-col gap-1.5">
                <span className={`h-14 rounded-interno ${c.clase}`} />
                <span className="text-pie font-semibold leading-4">{c.nombre}</span>
                <span className="cifras text-[0.6875rem] text-topo-texto">
                  {c.hex}
                  {c.oficial ? ' · oficial' : ''}
                </span>
              </div>
            ))}
          </Card>
        </Bloque>

        <Bloque titulo="Tipografía · Manrope">
          <Card className="flex flex-col gap-4">
            {tipografia.map((t) => (
              <div key={t.nombre}>
                <p className="text-[0.6875rem] text-topo-texto">{t.nombre}</p>
                <p className={t.clase}>{t.muestra}</p>
              </div>
            ))}
          </Card>
        </Bloque>

        <Bloque titulo="Botones">
          <Card className="flex flex-col gap-3">
            <Button bloque icono={Dumbbell}>
              Empezar entrenamiento
            </Button>
            <Button bloque variante="secundario">
              Ver rutina
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button tamano="sm" icono={Plus}>
                Agregar serie
              </Button>
              <Button tamano="sm" variante="discreto">
                Ver todo
              </Button>
              <Button tamano="sm" variante="peligro">
                Eliminar
              </Button>
              <Button tamano="sm" disabled>
                Deshabilitado
              </Button>
            </div>
            <div className="flex items-center gap-3">
              <IconButton icono={Plus} etiqueta="Agregar" variante="primario" />
              <IconButton icono={Search} etiqueta="Buscar" />
              <IconButton icono={Timer} etiqueta="Descanso" variante="plano" />
            </div>
          </Card>
        </Bloque>

        <Bloque titulo="Chips y control segmentado">
          <Card className="flex flex-col gap-4">
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
              {grupos.map((g) => (
                <Chip key={g} seleccionado={filtro === g} onClick={() => setFiltro(g)}>
                  {g}
                </Chip>
              ))}
            </div>
            <div className="flex gap-2">
              <Chip>Mancuernas</Chip>
              <Chip>Polea</Chip>
            </div>
            <SegmentedControl
              etiqueta="Período"
              valor={periodo}
              onChange={setPeriodo}
              opciones={[
                { valor: 'semana', etiqueta: 'Semana' },
                { valor: 'mes', etiqueta: 'Mes' },
                { valor: 'anio', etiqueta: 'Año' },
              ]}
            />
          </Card>
        </Bloque>

        <Bloque titulo="Tarjeta destacada">
          <Card variante="destacada" className="flex items-center gap-5">
            <ProgressRing valor={3} maximo={4} etiqueta="Objetivo semanal" tamano={112}>
              <div>
                <p className="cifras text-[1.75rem] leading-8 font-bold tracking-tight">3/4</p>
                <p className="text-pie text-topo-texto">esta semana</p>
              </div>
            </ProgressRing>
            <div className="flex flex-1 flex-col gap-3">
              <div>
                <p className="text-etiqueta uppercase text-lavanda-tinta">Próximo</p>
                <p className="mt-1 text-encabezado">Día B · Glúteos y piernas</p>
                <p className="mt-1 inline-flex items-center gap-1 text-pie text-topo-texto">
                  <Flame aria-hidden size={14} strokeWidth={1.75} /> Racha de 5 semanas
                </p>
              </div>
              <Button tamano="sm" className="self-start">
                Empezar
              </Button>
            </div>
          </Card>
        </Bloque>

        <Bloque titulo="Indicadores">
          <div className="grid grid-cols-2 gap-3">
            <StatTile
              etiqueta="Volumen"
              valor="12.480"
              unidad="kg"
              variacion={4}
              tendencia={[8, 9.5, 9, 11, 10.5, 12, 12.5]}
            />
            <StatTile etiqueta="Tiempo" valor="3 h 20" variacion={-6} tendencia={[4, 3.5, 3.8, 3.2, 3.4, 3.1, 3.3]} />
          </div>
          <Card className="flex flex-col gap-4">
            {[
              { icono: Droplet, nombre: 'Agua', valor: '1,5 / 2 l', v: 1.5, m: 2 },
              { icono: Moon, nombre: 'Sueño', valor: '7 h 10', v: 7.2, m: 8 },
              { icono: Zap, nombre: 'Energía', valor: '4 / 5', v: 4, m: 5 },
            ].map((h) => (
              <div key={h.nombre} className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-lavanda-50 text-lavanda-tinta">
                  <h.icono aria-hidden size={18} strokeWidth={1.75} />
                </span>
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="flex justify-between text-pie">
                    <span className="font-semibold">{h.nombre}</span>
                    <span className="cifras text-topo-texto">{h.valor}</span>
                  </div>
                  <ProgressBar valor={h.v} maximo={h.m} etiqueta={h.nombre} />
                </div>
              </div>
            ))}
          </Card>
          <Card variante="suave" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-blanco text-logro">
              <Trophy aria-hidden size={20} strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-etiqueta uppercase text-topo-texto">Nuevo récord</p>
              <p className="cifras font-semibold">Hip thrust · 90 kg × 8</p>
            </div>
          </Card>
        </Bloque>

        <Bloque titulo="Selector numérico">
          <Card className="flex flex-col items-center gap-5">
            <NumberStepper etiqueta="Peso" unidad="kg" valor={peso} onChange={setPeso} paso={2.5} decimales />
            <NumberStepper etiqueta="Reps" valor={reps} onChange={setReps} max={100} />
          </Card>
        </Bloque>

        <Bloque titulo="Campos">
          <Card className="flex flex-col gap-4">
            <TextField etiqueta="Nombre del ejercicio" placeholder="Ej.: Sentadilla búlgara" />
            <TextField etiqueta="Cintura" inputMode="decimal" placeholder="0" ayuda="En centímetros" />
            <TextField etiqueta="Nombre de la rutina" defaultValue="" error="Escribí un nombre" />
          </Card>
        </Bloque>

        <Bloque titulo="Lista">
          <ListGroup>
            <ListItem titulo="Sentadilla con barra" subtitulo="Piernas · Barra" icono={Dumbbell} onClick={() => {}} />
            <ListItem titulo="Hip thrust" subtitulo="Glúteos · Barra" icono={Dumbbell} onClick={() => {}} />
            <ListItem
              titulo="Remo con mancuerna"
              subtitulo="Espalda · Mancuernas"
              icono={Dumbbell}
              final={<Chip>Propio</Chip>}
            />
          </ListGroup>
        </Bloque>

        <Bloque titulo="Estado vacío">
          <Card>
            <EmptyState
              icono={Dumbbell}
              titulo="Todavía no hay rutinas"
              texto="Creá tu primera rutina y organizala por días y grupos musculares."
              accion={<Button tamano="sm" icono={Plus}>Crear rutina</Button>}
            />
          </Card>
        </Bloque>

        <Bloque titulo="Panel inferior y aviso">
          <Card className="flex flex-col gap-3">
            <Button variante="secundario" bloque onClick={() => setPanel(true)}>
              Abrir panel inferior
            </Button>
            <Button variante="secundario" bloque onClick={() => mostrar('Entrenamiento guardado')}>
              Mostrar aviso
            </Button>
          </Card>
        </Bloque>
      </div>

      <BottomSheet abierto={panel} onCerrar={() => setPanel(false)} titulo="Nuevo ejercicio">
        <div className="flex flex-col gap-4 pb-2">
          <TextField etiqueta="Nombre" placeholder="Ej.: Patada de glúteo en polea" />
          <div className="flex flex-wrap gap-2">
            {grupos.slice(0, 4).map((g) => (
              <Chip key={g} seleccionado={filtro === g} onClick={() => setFiltro(g)}>
                {g}
              </Chip>
            ))}
          </div>
          <Button
            bloque
            onClick={() => {
              setPanel(false)
              mostrar('Ejercicio creado')
            }}
          >
            Guardar
          </Button>
        </div>
      </BottomSheet>
    </>
  )
}
