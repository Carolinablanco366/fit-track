import { Logo } from './Logo'

/**
 * Etapa 0: pantalla de bienvenida provisoria.
 * Verifica tokens, tipografía y la PWA instalada.
 */
export function App() {
  return (
    <main className="pt-seguro pb-seguro mx-auto flex min-h-dvh max-w-md flex-col px-5">
      <header className="flex items-center justify-between py-2">
        <Logo className="text-sm" />
      </header>

      <section className="flex flex-1 flex-col justify-center gap-4">
        <article className="rounded-tarjeta bg-linear-135 from-blanco via-[#eee7f0] to-malva p-6 shadow-suave">
          <p className="text-etiqueta uppercase text-lavanda-tinta">Bienvenida</p>
          <h1 className="mt-2 text-titulo">Tus entrenamientos, tu progreso.</h1>
          <p className="mt-2 text-cuerpo text-topo-texto">
            Muy pronto vas a poder registrar tus rutinas, series y récords desde acá.
          </p>
          <button
            type="button"
            className="mt-6 h-12 w-full rounded-full bg-lavanda text-boton text-carbon transition-colors duration-200 ease-suave active:bg-lavanda-600"
          >
            Empezar
          </button>
        </article>

        <p className="text-center text-pie text-topo-texto">
          Versión <span className="cifras">{__APP_VERSION__}</span>
        </p>
      </section>
    </main>
  )
}
