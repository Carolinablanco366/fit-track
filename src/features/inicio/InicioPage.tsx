import { useLiveQuery } from 'dexie-react-hooks'
import { Dumbbell, Play } from 'lucide-react'
import { useNavigate } from 'react-router'

import { Logo } from '../../app/Logo'
import { Button, Card, EmptyState, ProgressRing, SectionTitle } from '../../components/ui'
import { db } from '../../db/db'
import { obtenerEnCurso } from '../../db/entrenamientos'
import { fechaLarga } from '../../lib/formato'

const OBJETIVO_SEMANAL = 4

export function InicioPage() {
  const navigate = useNavigate()
  const realizados = 0
  const enCurso = useLiveQuery(async () => (await obtenerEnCurso()) ?? null, [])
  const activa = useLiveQuery(
    async () => (await db.rutinas.filter((r) => !!r.activa && !r.archivada).first()) ?? null,
    [],
  )

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start justify-between pt-2">
        <div>
          <p className="text-pie text-topo-texto">{fechaLarga(new Date())}</p>
          <h1 className="text-titulo">Hola, Caro</h1>
        </div>
        <Logo className="mt-1 text-[0.6875rem]" />
      </header>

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

      <Card variante="destacada" className="flex items-center gap-5">
        <ProgressRing valor={realizados} maximo={OBJETIVO_SEMANAL} etiqueta="Objetivo semanal" tamano={112}>
          <div>
            <p className="cifras text-[1.75rem] leading-8 font-bold tracking-tight">
              {realizados}/{OBJETIVO_SEMANAL}
            </p>
            <p className="text-pie text-topo-texto">esta semana</p>
          </div>
        </ProgressRing>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {activa ? (
            <>
              <div>
                <p className="text-etiqueta uppercase text-lavanda-tinta">Rutina activa</p>
                <p className="mt-1 text-encabezado">{activa.nombre}</p>
              </div>
              <Button tamano="sm" onClick={() => navigate(`/rutinas/${activa.id}`)} className="self-start">
                Ver rutina
              </Button>
            </>
          ) : (
            <>
              <div>
                <p className="text-etiqueta uppercase text-lavanda-tinta">Objetivo semanal</p>
                <p className="mt-1 text-cuerpo text-topo-texto">
                  Creá tu primera rutina para empezar a sumar entrenamientos.
                </p>
              </div>
              <Button tamano="sm" onClick={() => navigate('/rutinas')} className="self-start">
                Crear rutina
              </Button>
            </>
          )}
        </div>
      </Card>

      <section className="flex flex-col gap-3">
        <SectionTitle>Tu actividad</SectionTitle>
        <Card>
          <EmptyState
            icono={Dumbbell}
            titulo="Todavía no hay entrenamientos"
            texto="Cuando registres tu primer entrenamiento, acá vas a ver tu resumen semanal, récords y progreso."
          />
        </Card>
      </section>
    </div>
  )
}
