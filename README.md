# FIT BY CARO

Aplicación personal para registrar entrenamientos y hacer seguimiento del progreso físico.
Es una PWA instalable en iPhone, funciona sin conexión y guarda todo localmente en el dispositivo.

## Stack

- React + TypeScript (modo estricto) + Vite
- Tailwind CSS v4 con tokens de diseño propios (`src/styles/index.css`)
- Tipografía Manrope (incluida en la app, funciona sin conexión)
- React Router · íconos Lucide
- PWA con `vite-plugin-pwa`
- Vitest + Testing Library · oxlint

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
