# Mundo Sonoro Backoffice

Backoffice administrativo de Mundo Sonoro construido con React, TypeScript y Vite.

## Requisitos

- Node.js 22+
- npm 10+
- API de Mundo Sonoro disponible en `http://localhost:3001` (opcional para navegar con mocks)

## Desarrollo

```bash
npm install
cp .env.example .env
npm run dev
```

El backoffice queda disponible en `http://localhost:5173`.

## Scripts

- `npm run dev`: servidor de desarrollo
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

El dashboard utiliza datos mock hasta que estén disponibles los endpoints administrativos del backend. La sesión está preparada para migrar a cookies `HttpOnly` sin acoplar las páginas a un mecanismo de autenticación concreto.
