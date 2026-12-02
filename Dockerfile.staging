FROM node:22.20.0-alpine AS build
WORKDIR /app
ARG VITE_API_URL
ARG VITE_PUBLIC_APP_URL
ARG VITE_FRONTEND_URL
ARG VITE_STORE_DOMAIN
ARG VITE_BASE_PATH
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
COPY <<'EOF' /etc/nginx/conf.d/default.conf
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;
  location / {
    try_files $uri $uri/ /index.html;
  }
}
EOF
EXPOSE 80
