import { CircleAlert } from 'lucide-react'
import { isRouteErrorResponse, useRouteError } from 'react-router'

import { Logo } from './Logo'

type PantallaErrorProps = { titulo?: string; texto?: string; conBotones?: boolean }

/** Pantalla amable ante un error inesperado. Los datos están a salvo en el teléfono. */
export function PantallaError({ titulo, texto, conBotones = true }: PantallaErrorProps) {
  return (
    <main className="pt-seguro pb-seguro mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <Logo className="text-sm" />
      <span className="grid size-14 place-items-center rounded-full bg-malva-50 text-alerta">
        <CircleAlert aria-hidden size={26} strokeWidth={1.75} />
      </span>
      <h1 className="text-titulo">{titulo ?? 'Algo salió mal'}</h1>
      <p className="text-cuerpo text-topo-texto">
        {texto ?? 'No pudimos mostrar esta pantalla. Tus datos están guardados en el teléfono y no se perdieron.'}
      </p>
      {conBotones && (
        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-12 rounded-full bg-lavanda font-semibold text-carbon shadow-suave active:bg-lavanda-600"
          >
            Recargar
          </button>
          <a href={import.meta.env.BASE_URL} className="grid h-12 place-items-center rounded-full font-semibold text-lavanda-tinta">
            Ir al inicio
          </a>
        </div>
      )}
    </main>
  )
}

/** Error dentro de una ruta (por ejemplo, una pantalla que no se pudo descargar). */
export function ErrorDeRuta() {
  const error = useRouteError()
  const esCarga =
    error instanceof Error && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message)
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <PantallaError titulo="No encontramos esta pantalla" texto="Puede que el enlace sea viejo. Volvé al inicio para seguir." />
  }
  return esCarga ? (
    <PantallaError
      titulo="No se pudo cargar esta pantalla"
      texto="Puede que haya una versión nueva o que falte conexión. Recargá para continuar; tus datos no se perdieron."
    />
  ) : (
    <PantallaError />
  )
}
