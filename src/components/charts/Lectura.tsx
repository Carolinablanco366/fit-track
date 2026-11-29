type LecturaProps = { titulo?: string; valor?: string; ayuda: string }

/**
 * Lectura del punto o barra elegida, fija debajo del gráfico: nunca tapa
 * controles ni datos (más cómodo en el iPhone que un globo flotante).
 */
export function Lectura({ titulo, valor, ayuda }: LecturaProps) {
  return (
    <p
      role="status"
      aria-live="polite"
      className="flex min-h-9 items-center justify-center gap-2 rounded-interno bg-fondo px-3 text-center text-pie"
    >
      {titulo && valor ? (
        <>
          <span className="text-topo-texto">{titulo}</span>
          <span aria-hidden className="text-topo">·</span>
          <span className="cifras font-bold text-carbon">{valor}</span>
        </>
      ) : (
        <span className="text-topo-texto">{ayuda}</span>
      )}
    </p>
  )
}
