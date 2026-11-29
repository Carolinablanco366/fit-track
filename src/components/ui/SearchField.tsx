import { Search, X } from 'lucide-react'

type SearchFieldProps = {
  valor: string
  onChange: (valor: string) => void
  etiqueta: string
  placeholder?: string
}

export function SearchField({ valor, onChange, etiqueta, placeholder }: SearchFieldProps) {
  return (
    <div className="relative">
      <Search
        aria-hidden
        size={18}
        strokeWidth={1.75}
        className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-topo-texto"
      />
      <input
        type="search"
        role="searchbox"
        aria-label={etiqueta}
        value={valor}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        enterKeyHint="search"
        autoComplete="off"
        className="h-12 w-full rounded-full bg-blanco pr-11 pl-11 font-medium text-carbon shadow-suave outline-none placeholder:text-topo-texto focus:ring-2 focus:ring-lavanda [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <button
          type="button"
          aria-label="Borrar búsqueda"
          onClick={() => onChange('')}
          className="area-toque absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-topo-texto active:bg-niebla/60"
        >
          <X aria-hidden size={16} strokeWidth={2} />
        </button>
      )}
    </div>
  )
}
