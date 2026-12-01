# NEXORA — AI-powered E-commerce & Business Automation SaaS

A runnable MVP starter with:
- Django REST API
- JWT authentication
- Business profile, products, customers, orders
- Dashboard summary endpoint
- AI product-copy endpoint (works with OpenAI when configured; safe fallback otherwise)
- React + Vite dashboard UI
- PostgreSQL-ready configuration (SQLite by default for quick local setup)

## Requirements
- Python 3.10+
- Node.js 18+
- PostgreSQL (optional; SQLite is used by default)

## 1. Backend setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux

python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

Backend: http://127.0.0.1:8000  
Admin: http://127.0.0.1:8000/admin  
API: http://127.0.0.1:8000/api/

## 2. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux
npm run dev
```

Frontend: http://localhost:5173

Register a user at `/register`, then log in. The first registered user can create products and orders.

## 3. Optional PostgreSQL

Set these in `backend/.env`:

```env
DB_ENGINE=postgres
DB_NAME=nexora
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
```

Create the database `nexora` first, then run migrations.

## 4. Optional AI integration

Set `OPENAI_API_KEY` in `backend/.env`. The AI endpoint uses the OpenAI Responses API.
Without a key, it returns a deterministic demo description so the UI remains testable.

## Important production work still required
This is a functional MVP foundation, not a finished commercial SaaS launch. Before production:
- add tenant isolation tests and stronger role/permission policies
- configure HTTPS, secure secrets, CORS, backups, monitoring and rate limits
- connect and verify Meta/WhatsApp and courier provider credentials
- integrate a real payment gateway and webhook verification
- add subscription billing, email verification, password reset and audit logs
- review privacy, consumer protection and tax requirements for your operating region

## Main API routes
- `POST /api/auth/register/`
- `POST /api/auth/token/`
- `POST /api/auth/token/refresh/`
- `GET/PATCH /api/business/`
- `GET/POST /api/products/`
- `GET/PUT/PATCH/DELETE /api/products/<id>/`
- `GET/POST /api/customers/`
- `GET/POST /api/orders/`
- `GET /api/dashboard/summary/`
- `POST /api/ai/product-copy/`
