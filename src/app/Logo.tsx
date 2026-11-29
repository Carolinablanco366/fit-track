type LogoProps = { className?: string }

/** Logotipo: FIT (800) · BY (400, menor) · CARO (800). */
export function Logo({ className = '' }: LogoProps) {
  return (
    <span
      className={`inline-flex items-baseline gap-[0.35em] uppercase tracking-[0.18em] text-carbon ${className}`}
      aria-label="FIT BY CARO"
    >
      <span className="font-extrabold">Fit</span>
      <span className="text-[0.62em] font-normal tracking-[0.24em]">by</span>
      <span className="font-extrabold">Caro</span>
    </span>
  )
}
