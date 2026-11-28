# Образ сервера: Node.js 24 на Alpine, только зависимости для работы (без jest, eslint, nodemon)
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production TZ=Europe/Minsk
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
# При первом запуске пустая база заполняется тестовыми данными, затем стартует сервер
CMD ["sh", "-c", "node seed.js --if-empty && node server.js"]
