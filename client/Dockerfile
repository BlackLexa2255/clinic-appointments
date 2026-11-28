# Этап 1: сборка клиента. VITE_API_URL не задаётся – запросы идут на /api того же адреса
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Этап 2: готовые файлы раздаёт Nginx, в образ не попадают Node.js и исходники
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
