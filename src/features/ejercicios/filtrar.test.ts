import { describe, expect, it } from 'vitest'

import { BIBLIOTECA } from '../../db/biblioteca/ejercicios'
import type { Ejercicio } from '../../db/tipos'
import { normalizar } from '../../lib/texto'
import { FILTROS_INICIALES, filtrarEjercicios, gruposSugeridos } from './filtrar'

const lista: Ejercicio[] = BIBLIOTECA.map(({ clave, ...e }) => ({
  ...e,
  id: clave,
  origen: 'biblioteca',
  claveBiblioteca: clave,
  nombreNormalizado: normalizar(e.nombre),
  creadoEn: 0,
  actualizadoEn: 0,
}))
lista.push({ ...lista[0]!, id: 'propio-1', origen: 'propio', nombre: 'Mi hip thrust', nombreNormalizado: 'mi hip thrust' })
lista.push({ ...lista[1]!, id: 'archivado', origen: 'propio', nombre: 'Viejo', nombreNormalizado: 'viejo', archivado: true })

const nombres = (r: Ejercicio[]) => r.map((e) => e.nombre)

describe('filtrarEjercicios', () => {
  it('sin filtros muestra todo menos los archivados, en orden alfabético', () => {
    const r = filtrarEjercicios(lista, FILTROS_INICIALES)
    expect(r).toHaveLength(BIBLIOTECA.length + 1)
    expect(nombres(r)).not.toContain('Viejo')
    expect(nombres(r)).toEqual([...nombres(r)].sort((a, b) => a.localeCompare(b, 'es')))
  })

  it('busca por nombre sin importar tildes, mayúsculas ni orden de palabras', () => {
    expect(nombres(filtrarEjercicios(lista, { ...FILTROS_INICIALES, texto: 'ABDUCCIÓN' }))).toEqual(
      expect.arrayContaining(['Abducción de cadera en máquina', 'Abducción con banda sentada']),
    )
    expect(nombres(filtrarEjercicios(lista, { ...FILTROS_INICIALES, texto: 'barra thrust' }))).toEqual([
      'Hip thrust con barra',
    ])
    expect(filtrarEjercicios(lista, { ...FILTROS_INICIALES, texto: 'zzz' })).toEqual([])
  })

  it('filtra por grupo, equipamiento y origen combinados', () => {
    const gluteosBarra = filtrarEjercicios(lista, { ...FILTROS_INICIALES, grupo: 'gluteos', equipamiento: 'barra' })
    expect(gluteosBarra.length).toBeGreaterThan(0)
    expect(gluteosBarra.every((e) => e.grupoPrincipal === 'gluteos' && e.equipamiento === 'barra')).toBe(true)

    expect(nombres(filtrarEjercicios(lista, { ...FILTROS_INICIALES, origen: 'propio' }))).toEqual(['Mi hip thrust'])
    expect(
      nombres(filtrarEjercicios(lista, { ...FILTROS_INICIALES, texto: 'hip', origen: 'biblioteca', grupo: 'gluteos' })),
    ).not.toContain('Mi hip thrust')
  })
})

describe('gruposSugeridos', () => {
  it('suma abductores a cualquier día de pierna', () => {
    expect(gruposSugeridos(['gluteos', 'isquiotibiales']).sort()).toEqual(['abductores', 'gluteos', 'isquiotibiales'])
    expect(gruposSugeridos(['cuadriceps'])).toContain('abductores')
    expect(gruposSugeridos(['gemelos'])).toContain('abductores')
  })
  it('no cambia los días que no son de pierna', () => {
    expect(gruposSugeridos(['espalda', 'hombros'])).toEqual(['espalda', 'hombros'])
    expect(gruposSugeridos([])).toEqual([])
  })
})
