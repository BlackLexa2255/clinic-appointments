# Сервис записи на приём к врачу с электронной картой пациента

Веб-приложение поликлиники: пациент выбирает врача и свободное время и получает талон, врач ведёт расписание
и заполняет электронную медицинскую карту, администратор управляет врачами и записями.

Стек: React 19 (Vite, React Router, axios) – Node.js 24, Express 5 – PostgreSQL (Sequelize), вход по JWT.

## Ссылки

- Сайт: https://blacklexa2255.github.io/clinic-appointments/
- Сервер (API): https://itivp-clinic.onrender.com, проверка работы – https://itivp-clinic.onrender.com/health
- Описание API: [docs/API.md](docs/API.md)

Сервер работает на бесплатном тарифе Render: если к нему долго не обращались, первый запрос может идти
до минуты.

## Что умеет каждая роль

| Роль | Возможности |
|---|---|
| Гость | список врачей с поиском по ФИО и фильтром по специальности, карточка врача со свободным временем, регистрация |
| Пациент | запись на приём к врачу на свободное время (талон с номером), свои записи и их отмена, своя медкарта |
| Врач | расписание приёмов по дням, приём пациента – запись в медкарту (жалобы, диагноз, назначения), карта своего пациента |
| Администратор | добавление, изменение и удаление врачей; все записи на приём с фильтрами, изменение и удаление; все записи медкарты |

## Тестовые пользователи

| Роль | Email | Пароль |
|---|---|---|
| Администратор | admin@clinic.by | Admin#2026 |
| Врач | doctor@clinic.by | Doctor#2026 |
| Пациент | patient@clinic.by | Patient#2026 |

У остальных врачей и пациентов из начальных данных пароли такие же, как у своей роли.

## Запуск через Docker

Нужен Docker с docker-compose. Из корня репозитория:

```
docker-compose up --build
```

Поднимаются три контейнера: база PostgreSQL, сервер (при первом запуске заполняет пустую базу тестовыми данными)
и сайт на Nginx. Сайт – http://localhost:8080, сервер – http://localhost:3000, база – localhost:5433 (пользователь
и пароль clinic, база clinic_kp). Остановить – `docker-compose down`, удалить и данные базы – `docker-compose down -v`.

## Запуск для разработки

Нужны Node.js 22.22 или новее и PostgreSQL.

Сервер:

```
createdb clinic_kp
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```

Клиент (во втором терминале):

```
cd client
npm install
npm run dev
```

Сайт откроется на http://localhost:5173, запросы `/api` Vite передаёт серверу на порт 3000.

## Переменные окружения сервера

| Переменная | Назначение | Пример |
|---|---|---|
| `DATABASE_URL` | строка подключения к PostgreSQL | `postgres://localhost:5432/clinic_kp` |
| `JWT_SECRET` | секрет для подписи токенов | длинная случайная строка |
| `JWT_EXPIRES_IN` | срок действия токена | `8h` |
| `PORT` | порт сервера | `3000` |
| `NODE_ENV` | режим работы | `development`, `production` |
| `TZ` | часовой пояс для дат приёма | `Europe/Minsk` |
| `CORS_ORIGINS` | адреса сайтов, которым разрешены запросы, через запятую | `https://blacklexa2255.github.io` |
| `MAX_FAILED_ATTEMPTS`, `LOCK_TIME_MINUTES` | блокировка входа после неудачных попыток | `5`, `15` |
| `TEST_DATABASE_URL` | база для автотестов | `postgres://localhost:5432/clinic_kp_test` |
| `HEALTHCHECKS_PING_URL` | адрес сигнала для мониторинга Healthchecks.io (необязательно) | – |

Клиент при сборке читает `VITE_API_URL` (адрес API в облаке; без неё запросы идут на `/api` того же сайта)
и `VITE_BASE` (папка сайта, для GitHub Pages – `/clinic-appointments/`).

## Проверки

```
cd server
createdb clinic_kp_test
npm run lint
npm test
```

34 автотеста Jest и supertest проверяют вход и роли, врачей, записи на приём и медкарту на отдельной базе.
Postman-коллекция – `postman/clinic-appointments.postman_collection.json` (29 запросов), запуск – в
[docs/API.md](docs/API.md#postman).

## Деплой

При каждом push в main GitHub Actions (`.github/workflows/ci.yml`) запускает ESLint и автотесты с базой
PostgreSQL. Если они прошли, сервер деплоится на Render через Render API, а клиент собирается и публикуется
на GitHub Pages. База данных – PostgreSQL в Neon.

## Структура

```
server/           сервер Express
  models/         модели Sequelize и связи таблиц
  routes/         маршруты API
  controllers/    обработка запросов
  middleware/     проверка токена и ролей, проверка данных, ограничители, ошибки
  validation/     схемы Joi
  tests/          автотесты
  seed.js         начальные данные
client/           клиент React
  src/pages/      страницы
  src/components/ общие компоненты
  src/context/    AuthContext – вошедший пользователь
  src/hooks/      useDebounce, useFetch
docs/             описание API и схемы
postman/          коллекция Postman
```

Схемы: [вариантов использования](docs/diagrams/usecase.png), [базы данных](docs/diagrams/er.png),
[архитектуры](docs/diagrams/architecture.png), [входа по JWT](docs/diagrams/jwt.png).
