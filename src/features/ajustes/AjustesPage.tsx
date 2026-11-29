import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { DatabaseBackup } from 'lucide-react'

import { Card, EmptyState, NumberStepper, OptionGroup, PageHeader, SectionTitle } from '../../components/ui'
import { guardarAjustes, obtenerAjustes, type Ajustes } from '../../db/ajustes'

type Rango = { min: number; max: number }

function EditorRango({
  leyenda,
  ayuda,
  valor,
  limite,
  onChange,
}: {
  leyenda: string
  ayuda: string
  valor: Rango
  limite: Rango
  onChange: (r: Rango) => void
}) {
  return (
    <OptionGroup leyenda={leyenda} ayuda={ayuda}>
      <div className="flex justify-around gap-2">
        <NumberStepper
          etiqueta="Mínimo"
          valor={valor.min}
          min={limite.min}
          max={limite.max}
          compacto
          onChange={(min) => onChange({ min, max: Math.max(min, valor.max) })}
        />
        <NumberStepper
          etiqueta="Máximo"
          valor={valor.max}
          min={limite.min}
          max={limite.max}
          compacto
          onChange={(max) => onChange({ min: Math.min(valor.min, max), max })}
        />
      </div>
    </OptionGroup>
  )
}

export function AjustesPage() {
  const guardados = useLiveQuery(() => obtenerAjustes(), [])
  if (!guardados) return null
  return <FormAjustes inicial={guardados} />
}

/**
 * El estado local es la fuente de verdad mientras se edita: así los toques
 * rápidos en + y − no se pierden esperando a que se guarde el anterior.
 */
function FormAjustes({ inicial }: { inicial: Ajustes }) {
  const [ajustes, setAjustes] = useState(inicial)
  const guardar = (cambios: Partial<Ajustes>) => {
    setAjustes((a) => ({ ...a, ...cambios }))
    void guardarAjustes(cambios)
  }

  return (
    <>
      <PageHeader titulo="Ajustes" volver />
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <SectionTitle>Objetivos</SectionTitle>
          <Card className="flex flex-col gap-6">
            <EditorRango
              leyenda="Días de entrenamiento por semana"
              ayuda="Con el mínimo cumplís tu objetivo; con el máximo, semana perfecta."
              valor={ajustes.objetivoSemanal}
              limite={{ min: 1, max: 7 }}
              onChange={(objetivoSemanal) => guardar({ objetivoSemanal })}
            />
            <EditorRango
              leyenda="Ejercicios por día"
              ayuda="Se usa como recomendación al armar cada día de tu rutina."
              valor={ajustes.ejerciciosPorDia}
              limite={{ min: 1, max: 15 }}
              onChange={(ejerciciosPorDia) => guardar({ ejerciciosPorDia })}
            />
          </Card>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>Hábitos</SectionTitle>
          <Card className="flex flex-col items-center gap-6">
            <NumberStepper
              etiqueta="Meta de agua por día"
              unidad="l"
              decimales
              paso={0.25}
              min={0.5}
              max={6}
              valor={ajustes.metaAguaMl / 1000}
              onChange={(l) => guardar({ metaAguaMl: Math.round(l * 1000) })}
            />
            <NumberStepper
              etiqueta="Meta de sueño"
              unidad="h"
              decimales
              paso={0.5}
              min={4}
              max={12}
              valor={ajustes.metaSuenoHoras}
              onChange={(h) => guardar({ metaSuenoHoras: h })}
            />
          </Card>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle>Copia de seguridad</SectionTitle>
          <Card>
            <EmptyState
              icono={DatabaseBackup}
              titulo="Exportar e importar tus datos"
              texto="Muy pronto vas a poder guardar una copia de todo en un archivo y recuperarla cuando quieras."
            />
          </Card>
        </section>
      </div>
    </>
  )
}
