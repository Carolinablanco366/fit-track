import { seccionesMas, type Destino } from '../../app/navegacion'
import { ListGroup, ListItem, PageHeader, SectionTitle } from '../../components/ui'

function Seccion({ titulo, destinos }: { titulo: string; destinos: Destino[] }) {
  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>{titulo}</SectionTitle>
      <ListGroup>
        {destinos.map((d) => (
          <ListItem key={d.ruta} a={d.ruta} titulo={d.titulo} subtitulo={d.descripcion} icono={d.icono} />
        ))}
      </ListGroup>
    </section>
  )
}

export function MasPage() {
  return (
    <>
      <PageHeader titulo="Más" />
      <div className="flex flex-col gap-6">
        <Seccion titulo="Registro" destinos={seccionesMas.registro} />
        <Seccion titulo="Biblioteca" destinos={seccionesMas.biblioteca} />
        <Seccion titulo="App" destinos={seccionesMas.app} />
      </div>
    </>
  )
}
