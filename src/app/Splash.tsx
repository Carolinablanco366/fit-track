/**
 * Pantalla de carga. Es la misma que está escrita en index.html (que se ve
 * antes de que cargue el JavaScript), así la transición no parpadea.
 */
export function Splash() {
  return (
    <div className="splash" role="status" aria-label="Cargando FIT BY CARO">
      <div className="splash__marca" aria-hidden="true">
        <svg className="splash__anillo" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" />
          <circle cx="60" cy="60" r="52" className="splash__arco" />
        </svg>
        <span className="splash__monograma">FC</span>
      </div>
      <p className="splash__nombre" aria-hidden="true">
        <b>FIT</b> <span>BY</span> <b>CARO</b>
      </p>
    </div>
  )
}
