import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { BIBLIOTECA } from '../../db/biblioteca/ejercicios'
import { idBiblioteca, sincronizarBiblioteca } from '../../db/biblioteca/sincronizar'
import { db } from '../../db/db'
import { renderizarEn } from '../../test/renderizar'

beforeEach(async () => {
  await db.delete()
  await db.open()
  await sincronizarBiblioteca()
})

const total = BIBLIOTECA.length
const contador = (n: number) => screen.findByText(n === 1 ? '1 ejercicio' : `${n} ejercicios`)
const filas = () => within(screen.getByRole('list', { name: 'Resultados' })).getAllByRole('listitem')

describe('Biblioteca de ejercicios: búsqueda y filtros', () => {
  it('muestra la biblioteca completa', async () => {
    renderizarEn('/ejercicios')
    await contador(total)
    expect(filas()).toHaveLength(total)
  })

  it('busca por nombre sin importar tildes', async () => {
    const usuario = userEvent.setup()
    renderizarEn('/ejercicios')
    await contador(total)
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar ejercicio' }), 'abduccion')
    await contador(3)
    for (const fila of filas()) expect(fila).toHaveTextContent(/Abducción/)
  })

  it('combina filtros de grupo y equipamiento, y los limpia', async () => {
    const usuario = userEvent.setup()
    renderizarEn('/ejercicios')
    await contador(total)
    await usuario.click(within(screen.getByRole('group', { name: 'Grupo muscular' })).getByRole('button', { name: 'Glúteos' }))
    const gluteos = BIBLIOTECA.filter((e) => e.grupoPrincipal === 'gluteos')
    await contador(gluteos.length)

    await usuario.click(within(screen.getByRole('group', { name: 'Equipamiento' })).getByRole('button', { name: 'Barra' }))
    const gluteosBarra = gluteos.filter((e) => e.equipamiento === 'barra')
    await contador(gluteosBarra.length)
    for (const fila of filas()) expect(fila).toHaveTextContent('Glúteos · Barra')

    await usuario.type(screen.getByRole('searchbox'), 'xyz')
    await screen.findByText('Sin resultados')
    await usuario.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    await contador(total)
  })

  it('el filtro "Propios" invita a crear el primero', async () => {
    const usuario = userEvent.setup()
    renderizarEn('/ejercicios')
    await contador(total)
    await usuario.click(screen.getByRole('radio', { name: 'Propios' }))
    expect(await screen.findByText('Todavía no creaste ejercicios')).toBeInTheDocument()
  })
})

describe('Ejercicios propios: crear, editar y eliminar', () => {
  it('valida el formulario y evita duplicados', async () => {
    const usuario = userEvent.setup()
    renderizarEn('/ejercicios/nuevo')
    await usuario.click(await screen.findByRole('button', { name: 'Crear ejercicio' }))
    expect(await screen.findByText('Escribí un nombre de al menos 2 letras')).toBeInTheDocument()
    expect(screen.getByText('Elegí el grupo muscular principal')).toBeInTheDocument()
    expect(screen.getByText('Elegí el equipamiento')).toBeInTheDocument()

    await usuario.type(screen.getByLabelText('Nombre'), 'hip THRUST con barra')
    await usuario.click(screen.getByRole('button', { name: 'Glúteos' }))
    await usuario.click(screen.getByRole('button', { name: 'Barra' }))
    await usuario.click(screen.getByRole('button', { name: 'Crear ejercicio' }))
    expect(await screen.findByText('"Hip thrust con barra" ya está en la biblioteca')).toBeInTheDocument()
    expect(await db.ejercicios.count()).toBe(total)
  })

  it('crea, edita y elimina un ejercicio propio sin tocar la biblioteca', async () => {
    const usuario = userEvent.setup()
    const { router } = renderizarEn('/ejercicios/nuevo')

    // Crear
    await usuario.type(await screen.findByLabelText('Nombre'), 'Patada de glúteo con banda')
    await usuario.click(within(screen.getByRole('group', { name: 'Grupo muscular principal' })).getByRole('button', { name: 'Glúteos' }))
    await usuario.click(within(screen.getByRole('group', { name: /Músculos secundarios/ })).getByRole('button', { name: 'Isquiotibiales' }))
    await usuario.click(within(screen.getByRole('group', { name: 'Equipamiento' })).getByRole('button', { name: 'Banda elástica' }))
    await usuario.click(screen.getByRole('radio', { name: 'Solo reps' }))
    await usuario.type(screen.getByLabelText('Cómo se hace'), 'En cuadrupedia, extendé la cadera.')
    await usuario.type(screen.getByLabelText('Consejos técnicos'), 'Abdomen firme{Enter}Sin arquear')
    await usuario.click(screen.getByRole('button', { name: 'Crear ejercicio' }))

    expect(await screen.findByRole('heading', { name: 'Patada de glúteo con banda' })).toBeInTheDocument()
    expect(screen.getByText('Ejercicio creado')).toBeInTheDocument()
    const [creado] = await db.ejercicios.where('origen').equals('propio').toArray()
    expect(creado).toMatchObject({
      grupoPrincipal: 'gluteos',
      musculosSecundarios: ['isquiotibiales'],
      equipamiento: 'banda',
      registro: 'reps',
      consejos: ['Abdomen firme', 'Sin arquear'],
    })
    expect(router.state.location.pathname).toBe(`/ejercicios/${creado!.id}`)

    // Editar
    await usuario.click(screen.getByRole('button', { name: 'Editar ejercicio' }))
    const nombre = await screen.findByLabelText('Nombre')
    expect(nombre).toHaveValue('Patada de glúteo con banda')
    await usuario.clear(nombre)
    await usuario.type(nombre, 'Patada de glúteo en banco')
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByRole('heading', { name: 'Patada de glúteo en banco' })).toBeInTheDocument()
    expect((await db.ejercicios.get(creado!.id))?.nombre).toBe('Patada de glúteo en banco')

    // Eliminar
    await usuario.click(screen.getByRole('button', { name: 'Eliminar ejercicio' }))
    const dialogo = await screen.findByRole('dialog', { name: '¿Eliminar este ejercicio?' })
    await usuario.click(within(dialogo).getByRole('button', { name: 'Sí, eliminar' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/ejercicios'))
    expect(await db.ejercicios.get(creado!.id)).toBeUndefined()
    expect(await db.ejercicios.count()).toBe(total)
  })

  it('los ejercicios de la biblioteca no se editan, pero se pueden copiar como propios', async () => {
    const usuario = userEvent.setup()
    renderizarEn(`/ejercicios/${idBiblioteca('hip-thrust-barra')}`)
    expect(await screen.findByRole('heading', { name: 'Hip thrust con barra' })).toBeInTheDocument()
    expect(screen.getByText('Consejos técnicos')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar ejercicio' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar ejercicio' })).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Crear mi versión' }))
    expect(await screen.findByLabelText('Nombre')).toHaveValue('Hip thrust con barra (mi versión)')
    await usuario.click(screen.getByRole('button', { name: 'Crear ejercicio' }))
    expect(await screen.findByRole('heading', { name: 'Hip thrust con barra (mi versión)' })).toBeInTheDocument()

    const original = await db.ejercicios.get(idBiblioteca('hip-thrust-barra'))
    expect(original?.nombre).toBe('Hip thrust con barra')
    expect(await db.ejercicios.count()).toBe(total + 1)
  })

  it('no permite abrir la edición de un ejercicio de la biblioteca', async () => {
    renderizarEn(`/ejercicios/${idBiblioteca('plancha')}/editar`)
    expect(await screen.findByText('Este ejercicio no se puede editar')).toBeInTheDocument()
  })
})
