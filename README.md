# Reto 90

Aplicación web ligera y privada para el seguimiento del peso corporal y proyecciones metabólicas adaptativas (suavizado gaussiano, regresión Theil-Sen, modelo Hall reducido y análisis de sensibilidad). Todos los datos se almacenan únicamente en `localStorage` del navegador.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
```

## Publicar en GitHub Pages

Este proyecto ya incluye `base: './'` en `vite.config.ts` para funcionar en cualquier subruta de GitHub Pages:

1. En tu repositorio de GitHub ve a **Settings → Pages**.
2. En **Build and deployment → Source**, elige **GitHub Actions** (o **Deploy from a branch** si subes la carpeta `dist`).
3. Si eliges **GitHub Actions**, pulsa **Configure** sobre el flujo estático sugerido (o crea `.github/workflows/deploy.yml` directamente en GitHub con `npm ci` + `npm run build` publicando `./dist`).
