import { useLiveQuery } from 'dexie-react-hooks'
import { ListChecks, Play, Plus, Zap } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'

import { Button, Card, Chip, EmptyState, ListGroup, ListItem, PageHeader, ProgressBar, SectionTitle, useToast } from '../../components/ui'
import { NOMBRE_GRUPO } from '../../db/catalogos'
import { ErrorEntrenamiento, iniciarEntrenamiento } from '../../db/entrenamientos'
import { formatearDuracion } from '../../lib/formato'
import { useAhora } from '../../lib/hooks'
import { cargarEstadoEntrenar, type DiaParaEntrenar } from './consultas'

const textoEjercicios = (n: number) => (n === 1 ? '1 ejercicio' : `${n} ejercicios`)
const subtitulo = (d: DiaParaEntrenar) =>
  [textoEjercicios(d.ejercicios), d.dia.grupos.map((g) => NOMBRE_GRUPO[g]).join(', ')].filter(Boolean).join(' · ')

export function EntrenarPage() {
  const navigate = useNavigate()
  const { mostrar } = useToast()
  const estado = useLiveQuery(cargarEstadoEntrenar, [])
  const ahora = useAhora(30_000)
  const [iniciando, setIniciando] = useState(false)

  const empezar = async (diaId?: string) => {
    setIniciando(true)
    try {
      const e = await iniciarEntrenamiento(diaId ? { diaId } : {})
      navigate(`/entrenamiento/${e.id}`)
    } catch (error) {
      mostrar(error instanceof ErrorEntrenamiento ? error.message : 'No se pudo empezar')
    } finally {
      setIniciando(false)
    }
  }

  if (!estado) return null
  const { enCurso, rutina, sugerido, otros } = estado

  return (
    <>
      <PageHeader titulo="Entrenar" />
      <div className="flex flex-col gap-5">
        {enCurso ? (
          <Card variante="destacada" className="flex flex-col gap-4">
            <div>
              <p className="text-etiqueta uppercase text-lavanda-tinta">Entrenamiento en curso</p>
              <h2 className="text-titulo">{enCurso.entrenamiento.titulo}</h2>
              <p className="cifras text-pie text-topo-texto">
                Empezaste hace {formatearDuracion((ahora - enCurso.entrenamiento.inicio) / 1000)} · {enCurso.completadas} de{' '}
                {enCurso.total} series
              </p>
            </div>
            <ProgressBar valor={enCurso.completadas} maximo={Math.max(1, enCurso.total)} etiqueta="Series completadas" />
            <Button icono={Play} bloque onClick={() => navigate(`/entrenamiento/${enCurso.entrenamiento.id}`)}>
              Continuar
            </Button>
          </Card>
        ) : (
          <>
            {sugerido && rutina ? (
              <Card variante="destacada" className="flex flex-col gap-4">
                <div>
                  <p className="text-etiqueta uppercase text-lavanda-tinta">Sugerido para hoy</p>
                  <h2 className="text-titulo">{sugerido.dia.nombre}</h2>
                  <p className="text-pie text-topo-texto">
                    {rutina.nombre} · {textoEjercicios(sugerido.ejercicios)}
                  </p>
                </div>
                {sugerido.dia.grupos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sugerido.dia.grupos.map((g) => (
                      <Chip key={g} className="bg-blanco/70!">
                        {NOMBRE_GRUPO[g]}
                      </Chip>
                    ))}
                  </div>
                )}
                <Button icono={Play} bloque disabled={iniciando} onClick={() => void empezar(sugerido.dia.id)}>
                  Empezar
                </Button>
              </Card>
            ) : (
              <Card>
                <EmptyState
                  icono={ListChecks}
                  titulo={rutina ? 'Tu rutina no tiene días' : 'Sin rutina activa'}
                  texto={
                    rutina
                      ? 'Agregá días y ejercicios a tu rutina, o empezá un entrenamiento libre.'
                      : 'Creá una rutina para recibir sugerencias, o empezá un entrenamiento libre.'
                  }
                  accion={
                    <Button
                      tamano="sm"
                      variante="secundario"
                      onClick={() => navigate(rutina ? `/rutinas/${rutina.id}` : '/rutinas')}
                    >
                      {rutina ? 'Ver rutina' : 'Crear rutina'}
                    </Button>
                  }
                />
              </Card>
            )}

            {otros.length > 0 && (
              <section className="flex flex-col gap-3">
                <SectionTitle>Otros días de {rutina?.nombre}</SectionTitle>
                <ListGroup>
                  {otros.map((d) => (
                    <ListItem
                      key={d.dia.id}
                      icono={Play}
                      titulo={d.dia.nombre}
                      subtitulo={subtitulo(d)}
                      onClick={() => void empezar(d.dia.id)}
                    />
                  ))}
                </ListGroup>
              </section>
            )}

            <Button variante="secundario" icono={Zap} bloque disabled={iniciando} onClick={() => void empezar()}>
              Entrenamiento libre
            </Button>
            <p className="-mt-2 flex items-center justify-center gap-1 text-center text-pie text-topo-texto">
              <Plus aria-hidden size={14} strokeWidth={2} /> Empezás vacío y agregás los ejercicios que quieras.
            </p>
          </>
        )}
      </div>
    </>
  )
}
