# Веб‑приложение для управления складом

## Структура проекта

- `backend/` — API на FastAPI (Python, SQLite)
- `frontend/` — SPA на React + TypeScript (Vite)

## Запуск backend

1. Установите зависимости:

```bash
cd backend
pip install -r requirements.txt
```

2. Запустите сервер:

```bash
uvicorn app.main:app --reload --port 8000
```

API будет доступно по адресу `http://localhost:8000`, префикс для всех эндпоинтов — `/api`.

## Запуск frontend

1. Установите зависимости:

```bash
cd frontend
npm install
```

2. Запустите dev‑сервер:

```bash
npm run dev
```

По умолчанию приложение открывается на `http://localhost:5173` и использует API `http://localhost:8000/api`.

## Склады и профиль

- В системе несколько **складов** (таблица `warehouses`, демо: основной, региональный, комплектации). Товары привязаны к складу (`products.warehouse_id`); артикул уникален в пределах склада.
- API принимает заголовок **`X-Warehouse-Id`** — текущий склад. Если заголовок не передан, используется первый склад из списка.
- На фронтенде склад выбирается в **шапке** и в окне **«Профиль»**; значение хранится в `localStorage` (`warehouse_id`).

При обновлении со старой БД без поля `warehouse_id` выполняется простая миграция при старте приложения; при ошибках схемы можно удалить `backend/warehouse.db` и заново выполнить `python -m app.seed_db`.

