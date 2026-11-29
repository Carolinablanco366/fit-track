import { ChartLine, History, Trophy } from 'lucide-react'

import { Card, EmptyState, ListGroup, ListItem, PageHeader, SectionTitle } from '../../components/ui'

export function ProgresoPage() {
  return (
    <>
      <PageHeader titulo="Progreso" />
      <div className="flex flex-col gap-5">
        <ListGroup>
          <ListItem a="/historial" icono={History} titulo="Historial" subtitulo="Tus entrenamientos anteriores" />
          <ListItem a="/records" icono={Trophy} titulo="Récords personales" subtitulo="Tus mejores marcas por ejercicio" />
        </ListGroup>
        <section className="flex flex-col gap-3">
          <SectionTitle>Estadísticas</SectionTitle>
          <Card>
            <EmptyState
              icono={ChartLine}
              titulo="Gráficos de progreso"
              texto="Muy pronto: evolución de fuerza, volumen semanal y frecuencia por grupo muscular."
            />
          </Card>
        </section>
      </div>
    </>
  )
}
