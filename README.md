# FIT BY CARO

Aplicación personal para registrar entrenamientos y hacer seguimiento del progreso físico.
Es una PWA instalable en iPhone, funciona sin conexión y guarda todo localmente en el dispositivo.

## Stack

- React + TypeScript (modo estricto) + Vite
- Tailwind CSS v4 con tokens de diseño propios (`src/styles/index.css`)
- Tipografía Manrope (incluida en la app, funciona sin conexión)
- React Router · íconos Lucide
- Dexie.js sobre IndexedDB: todos los datos quedan en el dispositivo, sin cuentas ni nube
- Zod para validar datos
- Gráficos propios en SVG (sin librerías externas), con vista de tabla accesible
- PWA con `vite-plugin-pwa`
- Vitest + Testing Library · oxlint

## Datos

- Esquema y relaciones: `src/db/db.ts` y `src/db/tipos.ts`.
- Biblioteca inicial: `src/db/biblioteca/ejercicios.ts`. Al modificarla, subir `VERSION_BIBLIOTECA`:
  la app sincroniza los cambios al abrirse, sin duplicar ni tocar los ejercicios propios.

## Copia de seguridad

- **Exportar** (Ajustes → Copia de seguridad) genera `fit-by-caro-copia-AAAA-MM-DD.json` con **todas** las tablas
  de la base y una huella SHA-256. En iPhone abre la hoja de compartir: elegí *Guardar en Archivos* (iCloud Drive).
- **Importar** valida el archivo (formato, versión, estructura, huella y referencias), muestra una vista previa
  comparada con los datos actuales y pide confirmación. El reemplazo es atómico (todo o nada) y antes se guarda un
  resguardo local para poder **deshacer**.
- Recordatorio en Inicio cada 7 días sin copia (configurable).

## Íconos y pantallas de arranque

`node scripts/generar-iconos.cjs` (requiere Playwright con Chromium) regenera los íconos de la app y las
pantallas de arranque de iOS para cada tamaño de iPhone. Las etiquetas `<link>` resultantes quedan en
`scripts/arranque-ios.html.txt` y están incluidas en `index.html`.

## Rendimiento

- Inicio se carga con la app; las demás pantallas se descargan al abrirlas y quedan guardadas para usar sin conexión.
- Librerías en archivos propios (React, router, Dexie, Zod) para aprovechar la caché entre versiones.
- Pantalla de carga dentro de `index.html` y hoja de estilos sin bloquear el primer dibujo.
- Las versiones nuevas se ofrecen con un aviso ("Actualizar"): la app nunca se recarga sola.

## Desarrollo

```bash
npm install
npm run dev        # servidor local
npm test           # tests
npm run lint       # linter
npm run build      # build de producción en dist/
npm run preview    # sirve el build localmente
```

## Publicación

Cada push a `main` publica la app en GitHub Pages (`.github/workflows/deploy.yml`).
Requiere una única configuración en GitHub: **Settings → Pages → Source: GitHub Actions**.

## Instalar en iPhone

1. Abrí la app en **Safari**.
2. Tocá **Compartir** → **Agregar a pantalla de inicio**.
3. Abrila desde el ícono: funciona a pantalla completa y sin conexión.

## Identidad visual

| Token | HEX | Uso |
|---|---|---|
| niebla | `#E2E1E6` | Fondos de chips, separadores, pistas de progreso |
| malva | `#D7C2D5` | Acentos complementarios, degradés |
| lavanda | `#A89BB9` | Acción principal |
| topo | `#9D9490` | Íconos secundarios, detalles |
| blanco | `#FFFFFF` | Tarjetas |
| carbón | `#2E2C32` | Texto principal |
