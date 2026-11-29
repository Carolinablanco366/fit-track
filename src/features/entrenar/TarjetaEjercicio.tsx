import { Check, Ellipsis, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { BottomSheet, Button, Card, ListGroup, ListItem } from '../../components/ui'
import { NOMBRE_EQUIPAMIENTO, NOMBRE_GRUPO } from '../../db/catalogos'
import { actualizarSerie, agregarSerie, DESCANSO_POR_DEFECTO, quitarEjercicioDeSesion, quitarSerie } from '../../db/entrenamientos'
import type { Serie } from '../../db/tipos'
import { columnasSeries } from './columnas'
import { formatearObjetivoSesion, type EjercicioSesion } from './consultas'
import { FilaSerie } from './FilaSerie'

type TarjetaEjercicioProps = {
  entrenamientoId: string
  datos: EjercicioSesion
  onError: (mensaje: string) => void
}

export function TarjetaEjercicio({ entrenamientoId, datos, onError }: TarjetaEjercicioProps) {
  const { ejercicio, series, objetivo, anteriores } = datos
  const nombre = ejercicio?.nombre ?? 'Ejercicio'
  const registro = ejercicio?.registro ?? 'peso-reps'
  const [hoja, setHoja] = useState<null | 'opciones' | 'tecnica' | Serie>(null)
  const cerrar = () => setHoja(null)
  const hechas = series.filter((s) => s.completadaEn !== undefined).length
  const objetivoTexto = formatearObjetivoSesion(objetivo, series.filter((s) => s.tipo === 'efectiva').length)

  let numero = 0
  const etiquetas = series.map((s) => (s.tipo === 'calentamiento' ? 'C' : String(++numero)))
  // La serie anterior se empareja por posición entre las efectivas.
  const anterioresEfectivas = anteriores.filter((s) => s.tipo === 'efectiva')
  let indiceEfectiva = 0
  const anteriorDe = series.map((s) =>
    s.tipo === 'calentamiento' ? anteriores.find((a) => a.tipo === 'calentamiento') : anterioresEfectivas[indiceEfectiva++],
  )

  const serieElegida = hoja && typeof hoja === 'object' ? hoja : null

  return (
    <Card className="flex flex-col gap-3 px-4" aria-label={nombre}>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1 px-1">
          <h2 className="text-encabezado">{nombre}</h2>
          {objetivoTexto && <p className="cifras text-pie text-topo-texto">{objetivoTexto}</p>}
          {objetivo.notas && <p className="text-pie text-topo-texto italic">{objetivo.notas}</p>}
        </div>
        <span className="cifras mt-1 text-pie font-semibold text-lavanda-tinta">
          {hechas}/{series.length}
        </span>
        <button
          type="button"
          aria-label={`Opciones de ${nombre}`}
          onClick={() => setHoja('opciones')}
          className="area-toque -mt-1 -mr-1 grid size-9 shrink-0 place-items-center rounded-full text-topo-texto active:bg-niebla/60"
        >
          <Ellipsis aria-hidden size={20} strokeWidth={1.75} />
        </button>
      </div>

      <div
        aria-hidden
        className={`grid px-1 text-etiqueta uppercase text-topo-texto ${columnasSeries(registro)}`}
      >
        <span className="text-center">
          <span className="max-[359px]:hidden">Serie</span>
          <span className="hidden max-[359px]:inline">N.º</span>
        </span>
        <span>Anterior</span>
        {registro === 'peso-reps' && <span className="text-center">kg</span>}
        <span className="text-center">{registro === 'tiempo' ? 'Seg' : 'Reps'}</span>
        <span />
      </div>

      <ul aria-label={`Series de ${nombre}`} className="-mt-1 flex flex-col gap-1">
        {series.map((s, i) => (
          <FilaSerie
            key={s.id}
            serie={s}
            etiqueta={etiquetas[i]!}
            anterior={anteriorDe[i]}
            objetivo={objetivo}
            registro={registro}
            descansoSeg={objetivo.descansoSeg ?? DESCANSO_POR_DEFECTO}
            onTocarNumero={() => setHoja(s)}
            onError={onError}
          />
        ))}
      </ul>

      <Button
        variante="discreto"
        tamano="sm"
        icono={Plus}
        className="self-center"
        onClick={() => void agregarSerie(entrenamientoId, datos.ejercicioId)}
      >
        Agregar serie
      </Button>

      <BottomSheet abierto={hoja === 'opciones'} onCerrar={cerrar} titulo={nombre}>
        <ListGroup className="mb-2 shadow-none ring-1 ring-niebla">
          {ejercicio && (
            <ListItem icono={Check} titulo="Cómo se hace" subtitulo="Descripción y consejos técnicos" onClick={() => setHoja('tecnica')} />
          )}
          <ListItem
            icono={Trash2}
            titulo="Quitar del entrenamiento"
            subtitulo="Se borran sus series de hoy"
            onClick={async () => {
              cerrar()
              await quitarEjercicioDeSesion(entrenamientoId, datos.ejercicioId)
            }}
          />
        </ListGroup>
      </BottomSheet>

      <BottomSheet abierto={hoja === 'tecnica'} onCerrar={cerrar} titulo={nombre}>
        {ejercicio && (
          <div className="flex flex-col gap-3 pb-4">
            <p className="text-pie text-topo-texto">
              {NOMBRE_GRUPO[ejercicio.grupoPrincipal]} · {NOMBRE_EQUIPAMIENTO[ejercicio.equipamiento]}
            </p>
            {ejercicio.descripcion && <p className="text-cuerpo">{ejercicio.descripcion}</p>}
            {ejercicio.consejos.length > 0 && (
              <ul className="flex flex-col gap-2">
                {ejercicio.consejos.map((c) => (
                  <li key={c} className="flex gap-2 text-cuerpo">
                    <Check aria-hidden size={16} strokeWidth={2.25} className="mt-1 shrink-0 text-lavanda-tinta" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </BottomSheet>

      <BottomSheet
        abierto={serieElegida !== null}
        onCerrar={cerrar}
        titulo={serieElegida?.tipo === 'calentamiento' ? 'Serie de calentamiento' : `Serie ${serieElegida ? etiquetas[series.indexOf(serieElegida)] ?? '' : ''}`}
      >
        {serieElegida && (
          <ListGroup className="mb-2 shadow-none ring-1 ring-niebla">
            <ListItem
              titulo={serieElegida.tipo === 'calentamiento' ? 'Marcar como serie efectiva' : 'Marcar como calentamiento'}
              subtitulo="El calentamiento no suma al volumen"
              onClick={async () => {
                cerrar()
                await actualizarSerie(serieElegida.id, {
                  tipo: serieElegida.tipo === 'calentamiento' ? 'efectiva' : 'calentamiento',
                })
              }}
            />
            <ListItem
              icono={Trash2}
              titulo="Quitar serie"
              onClick={async () => {
                cerrar()
                await quitarSerie(serieElegida.id)
              }}
            />
          </ListGroup>
        )}
      </BottomSheet>
    </Card>
  )
}
