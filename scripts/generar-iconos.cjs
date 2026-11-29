/**
 * Genera los íconos de la app y las pantallas de arranque de iOS.
 * Uso: node scripts/generar-iconos.cjs   (requiere Playwright con Chromium)
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const raiz = path.join(__dirname, '..')
const publico = path.join(raiz, 'public')
const fuente = fs
  .readFileSync(path.join(raiz, 'node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'))
  .toString('base64')

/** Monograma con anillo de progreso: el motivo del objetivo semanal de la app. */
const marca = (tam, { escala = 1, sombra = true } = {}) => {
  const anillo = tam * 0.64 * escala
  const grosor = tam * 0.045 * escala
  const r = (anillo - grosor) / 2
  const c = 2 * Math.PI * r
  return `
  <div style="position:relative;width:${anillo}px;height:${anillo}px;display:grid;place-items:center">
    <svg width="${anillo}" height="${anillo}" style="position:absolute;inset:0;transform:rotate(-90deg)">
      <circle cx="${anillo / 2}" cy="${anillo / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="${grosor}"/>
      <circle cx="${anillo / 2}" cy="${anillo / 2}" r="${r}" fill="none" stroke="#fff" stroke-width="${grosor}"
        stroke-linecap="round" stroke-dasharray="${c * 0.78} ${c}"/>
    </svg>
    <span style="font-family:M;font-weight:800;color:#fff;font-size:${tam * 0.27 * escala}px;letter-spacing:-0.03em;line-height:1;
      ${sombra ? 'text-shadow:0 ' + tam * 0.008 + 'px ' + tam * 0.03 + 'px rgba(111,99,133,.35);' : ''}transform:translateX(-${tam * 0.004}px)">FC</span>
  </div>`
}

const fondoIcono = 'linear-gradient(150deg,#EFE6EE 0%,#D7C2D5 38%,#A89BB9 78%,#8E80A3 100%)'

const htmlIcono = (tam, escala) => `<!doctype html><html><head><style>
@font-face{font-family:M;src:url(data:font/woff2;base64,${fuente}) format('woff2');font-weight:200 800}
html,body{margin:0;width:${tam}px;height:${tam}px}
.f{width:100%;height:100%;display:grid;place-items:center;background:${fondoIcono}}
</style></head><body><div class="f">${marca(tam, { escala })}</div></body></html>`

/** Pantallas de arranque de iOS (vertical) por modelo de iPhone: [ancho, alto, escala]. */
const IPHONES = [
  [375, 667, 2], // SE (2.ª y 3.ª gen.), 8
  [414, 736, 3], // 8 Plus
  [375, 812, 3], // X, XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 2], // XR, 11
  [414, 896, 3], // XS Max, 11 Pro Max
  [390, 844, 3], // 12, 13, 14, 16e
  [428, 926, 3], // 12 Pro Max, 13 Pro Max, 14 Plus
  [393, 852, 3], // 14 Pro, 15, 15 Pro, 16
  [430, 932, 3], // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [402, 874, 3], // 16 Pro, 17, 17 Pro
  [440, 956, 3], // 16 Pro Max, 17 Pro Max
  [420, 912, 3], // Air
]

const htmlArranque = (w, h) => `<!doctype html><html><head><style>
@font-face{font-family:M;src:url(data:font/woff2;base64,${fuente}) format('woff2');font-weight:200 800}
html,body{margin:0;width:${w}px;height:${h}px}
.f{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;
  background:linear-gradient(180deg,#FFFFFF 0%,#F4F3F6 55%,#EEE7F0 100%)}
.i{width:112px;height:112px;border-radius:26px;display:grid;place-items:center;background:${fondoIcono};
  box-shadow:0 1px 2px rgba(46,44,50,.05),0 14px 34px rgba(111,99,133,.22)}
.n{font-family:M;color:#2E2C32;letter-spacing:.22em;font-size:15px;display:flex;align-items:baseline;gap:.45em}
.n b{font-weight:800}.n span{font-weight:400;font-size:.7em;letter-spacing:.28em}
</style></head><body><div class="f"><div class="i">${marca(112, { sombra: false })}</div>
<div class="n"><b>FIT</b><span>BY</span><b>CARO</b></div></div></body></html>`

;(async () => {
  const b = await chromium.launch()
  const iconos = [
    ['pwa-192x192.png', 192, 1],
    ['pwa-512x512.png', 512, 1],
    ['apple-touch-icon.png', 180, 1],
    // Maskable: el contenido entra en el 80 % central (zona segura).
    ['maskable-512x512.png', 512, 0.82],
  ]
  for (const [nombre, tam, escala] of iconos) {
    const p = await b.newPage({ viewport: { width: tam, height: tam } })
    await p.setContent(htmlIcono(tam, escala))
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: path.join(publico, nombre) })
    await p.close()
  }
  const etiquetas = []
  for (const [w, h, dpr] of IPHONES) {
    const nombre = `splash/arranque-${w}x${h}@${dpr}x.png`
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr })
    await p.setContent(htmlArranque(w, h))
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: path.join(publico, nombre) })
    await p.close()
    etiquetas.push(
      `    <link rel="apple-touch-startup-image" href="/${nombre}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)" />`,
    )
  }
  await b.close()
  fs.writeFileSync(path.join(raiz, 'scripts/arranque-ios.html.txt'), etiquetas.join('\n') + '\n')
  console.log(`Listo: ${iconos.length} íconos y ${IPHONES.length} pantallas de arranque.`)
})()
