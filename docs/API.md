# API

Базовый адрес локально: http://localhost:3000, в облаке: https://itivp-clinic.onrender.com.
Все маршруты, кроме `/health`, начинаются с `/api`, принимают и отдают JSON.
Защищённые запросы требуют заголовок `Authorization: Bearer <токен>`.
Ошибка всегда приходит в виде `{ "error": "текст на русском" }`.

Роли: `patient` – пациент, `doctor` – врач, `admin` – администратор. Пациент регистрируется сам,
врача создаёт администратор, администратор есть только в начальных данных.

## Аутентификация

| Метод и адрес | Кто | Тело | Ответ |
|---|---|---|---|
| POST /api/auth/register | гость | fullName, email, password, birthDate, phone | 201 `{ token, user }` |
| POST /api/auth/login | гость | email, password | 200 `{ token, user }` |
| GET /api/auth/me | вошедший | – | 200 user |

Пароль – не короче 8 символов, хотя бы одна цифра и один спецсимвол. Поле `role` при регистрации
не принимается: всегда создаётся пациент. Токен действует 8 часов. После 5 неудачных входов подряд
вход закрывается на 15 минут (423). user – `{ id, email, role, fullName, birthDate, phone }`.

## Врачи и специальности

| Метод и адрес | Кто | Параметры / тело | Ответ |
|---|---|---|---|
| GET /api/specialties | все | – | 200 `[{ id, name }]` |
| GET /api/doctors | все | `?q=` часть ФИО, `?specialtyId=` | 200 `[doctor]` |
| GET /api/doctors/:id | все | – | 200 doctor |
| GET /api/doctors/:id/slots | все | `?date=ГГГГ-ММ-ДД` | 200 `[{ time, free }]` |
| POST /api/doctors | admin | fullName, email, password, specialtyId, cabinet, workStart, workEnd | 201 doctor |
| PUT /api/doctors/:id | admin | fullName, specialtyId, cabinet, workStart, workEnd | 200 doctor |
| DELETE /api/doctors/:id | admin | – | 204 |

doctor – `{ id, cabinet, workStart, workEnd, specialty: { id, name }, user: { id, fullName, email } }`.
Часы приёма – «ЧЧ:00» или «ЧЧ:30», конец позже начала. Приём идёт с понедельника по пятницу,
интервалы по 30 минут; в выходной и прошедший день `slots` возвращает пустой список.
Врача, у которого есть записи на приём, удалить нельзя (409).

## Записи на приём

| Метод и адрес | Кто | Параметры / тело | Ответ |
|---|---|---|---|
| GET /api/appointments | вошедший | `?date=`, `?status=`, `?doctorId=` (только admin) | 200 `[appointment]` |
| GET /api/appointments/:id | владелец, admin | – | 200 appointment |
| POST /api/appointments | patient | doctorId, date, time, complaint | 201 appointment |
| PUT /api/appointments/:id | patient – только `{ "status": "cancelled" }`; admin – любые поля | doctorId, date, time, status, complaint | 200 appointment |
| DELETE /api/appointments/:id | admin | – | 204 |

appointment – `{ id, ticketCode, date, time, status, complaint, patient: { id, fullName, birthDate, phone },
doctor: { id, cabinet, specialty: { name }, user: { fullName } }, record: { id } | null }`.
Пациент видит свои записи, врач – записи к себе, администратор – все. Номер талона `T-2026-0017`
составляется из года приёма и номера записи. Статусы: `scheduled` – запланирована, `completed` – завершена,
`cancelled` – отменена. Записаться можно только на будущее свободное время в часы приёма врача;
занятое время – 409. Запись, по которой есть запись медкарты, удалить нельзя (409).

## Электронная медицинская карта

| Метод и адрес | Кто | Параметры / тело | Ответ |
|---|---|---|---|
| GET /api/records | вошедший | `?patientId=` (doctor, admin) | 200 `[record]` |
| GET /api/records/:id | см. ниже | – | 200 record |
| POST /api/records | doctor | appointmentId, complaints, diagnosis, prescriptions | 201 record |
| PUT /api/records/:id | doctor | complaints, diagnosis, prescriptions | 200 record |
| DELETE /api/records/:id | admin | – | 204 |

record – `{ id, complaints, diagnosis, prescriptions, createdAt, appointment: { id, ticketCode, date, time,
patient: { id, fullName, birthDate }, doctor: { id, specialty: { name }, user: { fullName } } } }`.
Пациент видит свою медкарту. Врач видит карту пациента, у которого был или будет приём у этого врача,
а изменяет только записи по своим приёмам. Запись медкарты создаётся по своему приёму, дата которого
наступила; приём при этом получает статус «Завершена». По одному приёму – одна запись (409).

## Служебное

GET /health – `{ "status": "ok", "db": "ok" }`, если сервер работает и база доступна, иначе 503.

## Коды ответов

| Код | Когда |
|---|---|
| 400 | данные не прошли проверку, выходной день, время вне часов приёма или в прошлом |
| 401 | нет токена, токен недействителен или истёк, неверный email или пароль |
| 403 | действие не разрешено роли или запись чужая |
| 404 | запись или маршрут не найдены |
| 409 | email уже зарегистрирован, время занято, вторая запись медкарты, удаление со связанными данными |
| 423 | вход временно заблокирован |
| 429 | слишком много запросов: 300 за 15 минут к API, 20 за 15 минут на вход и регистрацию |
| 500 | внутренняя ошибка сервера |

## Postman

Коллекция `postman/clinic-appointments.postman_collection.json` – 29 запросов в папках «Аутентификация»,
«Врачи», «Записи на приём», «Медкарта», «Ошибки» с проверками кодов ответов. Запуск после начального
заполнения базы:

```
cd server
npm run seed
npm start
npx newman run ../postman/clinic-appointments.postman_collection.json
```
