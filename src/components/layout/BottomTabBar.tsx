import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useLocation } from 'react-router'

import { pestanas, rutasMas } from '../../app/navegacion'
import { obtenerEnCurso } from '../../db/entrenamientos'
import { cn } from '../../lib/cn'

export function BottomTabBar() {
  const { pathname } = useLocation()
  const enCurso = useLiveQuery(async () => !!(await obtenerEnCurso()), [])

  const estaActiva = (ruta: string) => {
    if (ruta === '/') return pathname === '/'
    if (ruta === '/mas') return pathname.startsWith('/mas') || rutasMas.some((r) => pathname.startsWith(r))
    return pathname.startsWith(ruta)
  }

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-niebla/70 bg-blanco/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        {pestanas.map(({ ruta, titulo, icono: Icono }) => {
          const activa = estaActiva(ruta)

          if (ruta === '/entrenar') {
            return (
              <li key={ruta} className="flex justify-center">
                <Link
                  to={ruta}
                  aria-label={enCurso ? `${titulo} (entrenamiento en curso)` : titulo}
                  aria-current={activa ? 'page' : undefined}
                  className={cn(
                    'relative -mt-6 grid size-14 place-items-center rounded-full bg-lavanda text-carbon shadow-suave ring-4 ring-blanco',
                    'transition duration-200 ease-suave active:scale-95 active:bg-lavanda-600',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lavanda-tinta',
                  )}
                >
                  <Icono aria-hidden size={24} strokeWidth={1.75} className="translate-x-px" />
                  {enCurso && (
                    <span
                      aria-hidden
                      className="absolute top-0.5 right-0.5 size-3.5 animate-pulse rounded-full bg-malva ring-2 ring-blanco"
                    />
                  )}
                </Link>
              </li>
            )
          }

          return (
            <li key={ruta} className="flex justify-center">
              <Link
                to={ruta}
                aria-current={activa ? 'page' : undefined}
                className="group flex min-w-14 flex-col items-center gap-0.5 rounded-interno py-1 focus-visible:outline-2 focus-visible:outline-lavanda-tinta"
              >
                <span
                  className={cn(
                    'grid h-7 w-12 place-items-center rounded-full transition-colors duration-200 ease-suave',
                    activa ? 'bg-lavanda-50 text-lavanda-tinta' : 'text-topo-texto',
                  )}
                >
                  <Icono aria-hidden size={22} strokeWidth={1.75} />
                </span>
                <span
                  className={cn(
                    'text-[0.6875rem] leading-4 font-semibold',
                    activa ? 'text-lavanda-tinta' : 'text-topo-texto',
                  )}
                >
                  {titulo}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
