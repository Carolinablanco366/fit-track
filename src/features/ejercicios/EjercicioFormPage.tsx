import { useLiveQuery } from 'dexie-react-hooks'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'

import {
  Button,
  Card,
  Chip,
  EmptyState,
  OptionGroup,
  PageHeader,
  SegmentedControl,
  TextArea,
  TextField,
  useToast,
} from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO, NOMBRE_MUSCULO } from '../../db/catalogos'
import { db } from '../../db/db'
import {
  actualizarEjercicioPropio,
  aDatos,
  crearEjercicioPropio,
  ErrorEjercicio,
  type BorradorEjercicio,
} from '../../db/ejercicios'
import {
  EQUIPAMIENTOS,
  GRUPOS_MUSCULARES,
  MUSCULOS,
  type Ejercicio,
  type ModoRegistro,
  type TipoEjercicio,
} from '../../db/tipos'

const BORRADOR_VACIO: BorradorEjercicio = {
  nombre: '',
  grupoPrincipal: null,
  musculosSecundarios: [],
  equipamiento: null,
  tipo: 'aislamiento',
  registro: 'peso-reps',
  descripcion: '',
  consejos: [],
}

type Errores = ErrorEjercicio['campos']

/** Carga el ejercicio a editar (o a copiar) y monta el formulario cuando está listo. */
export function EjercicioFormPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const desde = params.get('desde')
  const idOrigen = id ?? desde

  const origen = useLiveQuery(
    async () => (idOrigen ? ((await db.ejercicios.get(idOrigen)) ?? null) : null),
    [idOrigen],
  )

  if (idOrigen && origen === undefined) return null

  if (id) {
    if (!origen || origen.origen !== 'propio' || origen.archivado) {
      return (
        <>
          <PageHeader titulo="Editar ejercicio" volver />
          <Card>
            <EmptyState
              icono={Lock}
              titulo="Este ejercicio no se puede editar"
              texto="Solo podés editar tus ejercicios propios. Desde la biblioteca podés crear tu versión."
            />
          </Card>
        </>
      )
    }
    return <Formulario key={id} editando={origen} inicial={aDatos(origen)} />
  }

  const inicial = origen ? { ...aDatos(origen), nombre: `${origen.nombre} (mi versión)` } : BORRADOR_VACIO
  return <Formulario key={desde ?? 'nuevo'} inicial={inicial} />
}

function Formulario({ inicial, editando }: { inicial: BorradorEjercicio; editando?: Ejercicio }) {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const [datos, setDatos] = useState<BorradorEjercicio>(inicial)
  const [consejosTexto, setConsejosTexto] = useState(inicial.consejos.join('\n'))
  const [errores, setErrores] = useState<Errores>({})
  const [guardando, setGuardando] = useState(false)

  const cambiar = <K extends keyof BorradorEjercicio>(campo: K, valor: BorradorEjercicio[K]) => {
    setDatos((d) => ({ ...d, [campo]: valor }))
    if (errores[campo]) setErrores((e) => ({ ...e, [campo]: undefined }))
  }

  const alternarMusculo = (m: (typeof MUSCULOS)[number]) =>
    cambiar(
      'musculosSecundarios',
      datos.musculosSecundarios.includes(m)
        ? datos.musculosSecundarios.filter((x) => x !== m)
        : [...datos.musculosSecundarios, m],
    )

  const guardar = async (evento: React.FormEvent) => {
    evento.preventDefault()
    setGuardando(true)
    const borrador = { ...datos, consejos: consejosTexto.split('\n') }
    try {
      const guardado = editando
        ? await actualizarEjercicioPropio(editando.id, borrador)
        : await crearEjercicioPropio(borrador)
      mostrar(editando ? 'Cambios guardados' : 'Ejercicio creado')
      navigate(`/ejercicios/${guardado.id}`, { replace: true })
    } catch (error) {
      if (error instanceof ErrorEjercicio) {
        setErrores(error.campos)
        requestAnimationFrame(() =>
          document.querySelector('[aria-invalid="true"], [role="alert"]')?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }),
        )
      } else {
        setErrores({ nombre: 'No se pudo guardar. Intentá de nuevo.' })
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader titulo={editando ? 'Editar ejercicio' : 'Nuevo ejercicio'} volver />

      <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
        <Card className="flex flex-col gap-5">
          <TextField
            etiqueta="Nombre"
            placeholder="Ej.: Patada de glúteo con banda"
            value={datos.nombre}
            onChange={(e) => cambiar('nombre', e.target.value)}
            error={errores.nombre}
            maxLength={60}
            autoCapitalize="sentences"
          />

          <OptionGroup leyenda="Grupo muscular principal" error={errores.grupoPrincipal}>
            <div className="flex flex-wrap gap-2">
              {GRUPOS_MUSCULARES.map((g) => (
                <Chip key={g} seleccionado={datos.grupoPrincipal === g} onClick={() => cambiar('grupoPrincipal', g)}>
                  {NOMBRE_GRUPO[g]}
                </Chip>
              ))}
            </div>
          </OptionGroup>

          <OptionGroup
            leyenda="Músculos secundarios"
            ayuda="Opcional, hasta 6."
            error={errores.musculosSecundarios}
          >
            <div className="flex flex-wrap gap-2">
              {MUSCULOS.map((m) => (
                <Chip key={m} seleccionado={datos.musculosSecundarios.includes(m)} onClick={() => alternarMusculo(m)}>
                  {NOMBRE_MUSCULO[m]}
                </Chip>
              ))}
            </div>
          </OptionGroup>

          <OptionGroup leyenda="Equipamiento" error={errores.equipamiento}>
            <div className="flex flex-wrap gap-2">
              {EQUIPAMIENTOS.map((e) => (
                <Chip key={e} seleccionado={datos.equipamiento === e} onClick={() => cambiar('equipamiento', e)}>
                  {NOMBRE_EQUIPAMIENTO[e]}
                </Chip>
              ))}
            </div>
          </OptionGroup>
        </Card>

        <Card className="flex flex-col gap-5">
          <OptionGroup leyenda="Tipo de ejercicio" error={errores.tipo}>
            <SegmentedControl<TipoEjercicio>
              etiqueta="Tipo de ejercicio"
              valor={datos.tipo}
              onChange={(v) => cambiar('tipo', v)}
              opciones={[
                { valor: 'compuesto', etiqueta: 'Compuesto' },
                { valor: 'aislamiento', etiqueta: 'Aislamiento' },
                { valor: 'isometrico', etiqueta: 'Isométrico' },
              ]}
            />
          </OptionGroup>

          <OptionGroup leyenda="Cómo se registra" ayuda="Define qué vas a anotar en cada serie." error={errores.registro}>
            <SegmentedControl<ModoRegistro>
              etiqueta="Cómo se registra"
              valor={datos.registro}
              onChange={(v) => cambiar('registro', v)}
              opciones={[
                { valor: 'peso-reps', etiqueta: 'Peso y reps' },
                { valor: 'reps', etiqueta: 'Solo reps' },
                { valor: 'tiempo', etiqueta: 'Tiempo' },
              ]}
            />
          </OptionGroup>
        </Card>

        <Card className="flex flex-col gap-5">
          <TextArea
            etiqueta="Cómo se hace"
            placeholder="Describí brevemente la ejecución."
            value={datos.descripcion}
            onChange={(e) => cambiar('descripcion', e.target.value)}
            error={errores.descripcion}
            maxLength={500}
          />
          <TextArea
            etiqueta="Consejos técnicos"
            placeholder={'Abdomen firme\nBajada controlada'}
            ayuda="Uno por línea. Opcional."
            value={consejosTexto}
            onChange={(e) => {
              setConsejosTexto(e.target.value)
              if (errores.consejos) setErrores((er) => ({ ...er, consejos: undefined }))
            }}
            error={errores.consejos}
          />
        </Card>

        <div className="flex flex-col gap-2 pt-1">
          <Button type="submit" bloque disabled={guardando}>
            {editando ? 'Guardar cambios' : 'Crear ejercicio'}
          </Button>
          <Button variante="discreto" bloque onClick={() => navigate(-1)}>
            Cancelar
          </Button>
        </div>
      </form>
    </>
  )
}
