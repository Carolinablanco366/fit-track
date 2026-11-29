import { cn } from '../../lib/cn'

type Opcion<T extends string> = { valor: T; etiqueta: string }

type SegmentedControlProps<T extends string> = {
  opciones: ReadonlyArray<Opcion<T>>
  valor: T
  onChange: (valor: T) => void
  etiqueta: string
  className?: string
}

export function SegmentedControl<T extends string>({
  opciones,
  valor,
  onChange,
  etiqueta,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={etiqueta}
      className={cn('flex rounded-full bg-niebla/70 p-1', className)}
    >
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor
        return (
          <button
            key={opcion.valor}
            type="button"
            role="radio"
            aria-checked={activa}
            onClick={() => onChange(opcion.valor)}
            className={cn(
              'h-9 flex-1 rounded-full text-pie font-semibold transition duration-200 ease-suave',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-lavanda-tinta',
              activa ? 'bg-blanco text-carbon shadow-suave' : 'text-topo-texto',
            )}
          >
            {opcion.etiqueta}
          </button>
        )
      })}
    </div>
  )
}
