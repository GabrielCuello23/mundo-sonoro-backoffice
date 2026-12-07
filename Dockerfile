FROM node:22.20.0-alpine AS build
WORKDIR /app
ARG VITE_API_URL=https://api.mundosonoro.com/api/v1
ARG VITE_PUBLIC_APP_URL=https://mundosonoro.com
ARG VITE_FRONTEND_URL=https://mundosonoro.com
ARG VITE_STORE_DOMAIN=mundosonoro.com
ARG VITE_BASE_PATH=
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_PUBLIC_APP_URL=$VITE_PUBLIC_APP_URL
ENV VITE_FRONTEND_URL=$VITE_FRONTEND_URL
ENV VITE_STORE_DOMAIN=$VITE_STORE_DOMAIN
ENV VITE_BASE_PATH=$VITE_BASE_PATH
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
