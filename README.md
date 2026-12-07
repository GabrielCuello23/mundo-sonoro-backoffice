# Mundo Sonoro Backoffice

Backoffice administrativo de Mundo Sonoro construido con React, TypeScript y Vite.

## Requisitos

- Node.js 22+
- npm 10+
- API de Mundo Sonoro disponible en `http://localhost:3001` para iniciar sesión y cargar los datos de la aplicación.

## Desarrollo

```bash
npm install
yarn start:develop
```

El backoffice queda disponible en `http://localhost:5173`.

## Scripts

- `yarn start:develop`: servidor de desarrollo con `.env.development`
- `yarn dev:staging`: servidor de desarrollo con hot reload y `.env.staging`
- `yarn start:staging`: compila y sirve el preview con `.env.staging`
- `yarn build:staging` / `yarn serve:staging`: build y preview local de staging
- `yarn start:prod`: compila y sirve el preview con `.env.production`
- `yarn build:prod` / `yarn serve:prod`: separa compilación y preview de producción
- `npm run build`: chequeo de TypeScript y build de producción
- `npm run preview`: sirve el build localmente
- `npm run lint`: ejecuta ESLint
- `npm run test`: ejecuta los tests en modo watch
- `npm run test:run`: ejecuta los tests una vez

## Arquitectura

- `src/features`: módulos de negocio y sus páginas/hooks/API.
- `src/components`: componentes compartidos de UI y layout.
- `src/providers`: providers técnicos de la aplicación.
- `src/stores`: estado de cliente con Zustand.
- `src/lib/api-client.ts`: instancia Axios centralizada.

Los dashboards de administración, productor y comprador cargan sus datos desde los endpoints del backend. La autenticación consulta `/auth/me` y usa la sesión del backend en una cookie `HttpOnly`. El backoffice incluye módulos para catálogo, productos, membresías, ofertas, compras, operaciones, archivos, playlists, notificaciones, recompensas, rankings, moderación y configuración de la tienda.

Vite carga automáticamente `.env`, `.env.local` y el archivo asociado al modo indicado por el script. Las variables `VITE_*` quedan incorporadas al bundle, por lo que deben definirse antes de ejecutar el build.
