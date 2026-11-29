import type { LucideIcon } from 'lucide-react'

import { Card, EmptyState, PageHeader } from '../components/ui'

type ProximamenteProps = {
  titulo: string
  icono: LucideIcon
  mensaje: string
  texto: string
  volver?: boolean
}

/** Pantalla provisoria mientras se construye cada sección. */
export function Proximamente({ titulo, icono, mensaje, texto, volver }: ProximamenteProps) {
  return (
    <>
      <PageHeader titulo={titulo} volver={volver} />
      <Card>
        <EmptyState icono={icono} titulo={mensaje} texto={texto} />
      </Card>
    </>
  )
}
