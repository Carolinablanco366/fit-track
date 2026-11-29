import { cn } from '../../lib/cn'

type OptionGroupProps = {
  leyenda: string
  ayuda?: string
  error?: string
  children: React.ReactNode
  className?: string
}

/** Agrupa opciones (chips, control segmentado) con su título y mensaje de error. */
export function OptionGroup({ leyenda, ayuda, error, children, className }: OptionGroupProps) {
  return (
    <fieldset className={cn('flex min-w-0 flex-col gap-2', className)}>
      <legend className="mb-2 text-pie font-semibold text-carbon">{leyenda}</legend>
      {children}
      {(error || ayuda) && (
        <p role={error ? 'alert' : undefined} className={cn('text-pie', error ? 'text-alerta' : 'text-topo-texto')}>
          {error ?? ayuda}
        </p>
      )}
    </fieldset>
  )
}
