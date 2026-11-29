import './styles/fuente.css'
import './styles/index.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { App } from './app/App'
import { PantallaError } from './app/PantallaError'
import { db } from './db/db'
import { prepararDatos } from './db/preparar'

const root = document.getElementById('root')
if (!root) throw new Error('No se encontró el elemento #root')

// Si otra pestaña actualiza la base a una versión nueva, se recarga para usarla.
db.on('versionchange', () => {
  db.close()
  window.location.reload()
})

/** Espera a que la hoja de estilos (cargada sin bloquear) esté aplicada, para no mostrar la app sin estilos. */
function estilosListos(): Promise<unknown> {
  const hojas = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')]
  return Promise.all(
    hojas.map((h) =>
      h.media === 'all' || h.media === ''
        ? null
        : new Promise((listo) => {
            h.addEventListener('load', listo, { once: true })
            h.addEventListener('error', listo, { once: true })
            setTimeout(listo, 4000)
          }),
    ),
  )
}

const raiz = createRoot(root)

// La base se abre en paralelo con el primer dibujo; si no se puede usar, se avisa.
db.open().catch(() => {
  // Sin IndexedDB (modo privado, almacenamiento bloqueado o lleno) no se puede guardar nada.
  raiz.render(
    <PantallaError
      titulo="No se pueden guardar datos"
      texto="Este navegador no permite que FIT BY CARO guarde tus datos. Si estás en navegación privada, abrila en una ventana normal o instalala en tu pantalla de inicio. También puede deberse a que el almacenamiento del teléfono esté lleno."
      conBotones={false}
    />,
  )
})

void estilosListos().then(() => {
  if (!db.isOpen() && db.hasFailed()) return
  void prepararDatos()
  raiz.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
