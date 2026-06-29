# BusCart

Веб-приложение для просмотра сведений о проездном билете Минского метрополитена. Данные загружаются с официального сайта [metropoliten.by](https://metropoliten.by/).

## Стек

- **Backend:** FastAPI, SQLAlchemy, PostgreSQL, JWT
- **Frontend:** React, Vite, React Router
- **Инфраструктура:** Docker Compose

## Быстрый старт (Docker)

```bash
cp .env.example .env
# Отредактируйте SECRET_KEY и пароль PostgreSQL в .env

docker compose up --build -d
```

Приложение будет доступно на `http://localhost:3002` (порт настраивается через `FRONTEND_PORT`).
Backend API: `http://localhost:8090` (порт настраивается через `BACKEND_PORT`).

## Локальная разработка

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt

set DATABASE_URL=postgresql://buscart:buscart@localhost:5432/buscart
uvicorn app.main:app --reload --port 8090
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Фронтенд: `http://localhost:3002` (проксирует `/api` на backend `:8090`).

## API

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Вход |
| GET | `/api/auth/me` | Текущий пользователь |
| GET | `/api/cards` | Список привязанных карт |
| POST | `/api/cards` | Привязать карту |
| GET | `/api/cards/{id}?refresh=true` | Данные / обновление |
| DELETE | `/api/cards/{id}` | Удалить привязку |
