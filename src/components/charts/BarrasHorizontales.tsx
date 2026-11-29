export type DatoHorizontal = { etiqueta: string; valor: number; texto: string }

/** Barras horizontales de magnitud (un solo tono), de mayor a menor, con el valor escrito. */
export function BarrasHorizontales({ datos, descripcion }: { datos: DatoHorizontal[]; descripcion: string }) {
  const max = Math.max(...datos.map((d) => d.valor), 1)
  return (
    <ul aria-label={descripcion} className="flex flex-col gap-2.5">
      {datos.map((d) => (
        <li key={d.etiqueta} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3">
          <span className="truncate text-pie font-semibold">{d.etiqueta}</span>
          <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-niebla/60">
            <span
              className="block h-full rounded-full bg-linear-to-r from-malva to-lavanda transition-[width] duration-500 ease-suave"
              style={{ width: `${Math.max(4, (d.valor / max) * 100)}%` }}
            />
          </span>
          <span className="cifras min-w-8 text-right text-pie text-topo-texto">{d.texto}</span>
        </li>
      ))}
    </ul>
  )
}
