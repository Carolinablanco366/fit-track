import { sincronizarBiblioteca } from './biblioteca/sincronizar'
import { solicitarPersistencia } from './db'

/** Se ejecuta al abrir la app: protege los datos y actualiza la biblioteca. */
export async function prepararDatos(): Promise<void> {
  void solicitarPersistencia()
  try {
    await sincronizarBiblioteca()
  } catch (error) {
    console.error('No se pudo preparar la biblioteca de ejercicios', error)
  }
}
