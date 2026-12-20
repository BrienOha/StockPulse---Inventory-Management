# IT 120 — Inventory Management System

**Course:** IT 120 – Integrative Programming and Technologies 2  
**Institution:** Caraga State University – CCIS (1st Semester 2026–2027)  
**Architecture:** Node.js (Express) + React (Vite) + PostgreSQL + Multi-Container Docker Compose  
**Software Design Pattern:** Repository Pattern (`ProductRepository`, `TransactionRepository`)

---

## Overview

A full-stack, containerized **Inventory Management System** that demonstrates:

- **Product Records (CRUD):** Create, view, search, filter, update, and delete inventory items with unique SKUs, categories, minimum stock thresholds, and unit pricing.
- **Stock Monitoring & Low-Stock Alerts:** Automatic real-time classification (`In Stock`, `Low Stock`, `Out of Stock`) with dashboard summary cards and one-click low-stock filtering.
- **Atomic Stock Transactions:** Record **Stock-In (`IN`)** and **Stock-Out (`OUT`)** movements backed by PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) and database `CHECK` constraints that prevent negative stock.
- **Repository Pattern:** All SQL queries are strictly isolated in `server/repositories/ProductRepository.js` and `server/repositories/TransactionRepository.js`, injected into `server/services/InventoryService.js`.
- **Multi-Container Docker Deployment:** Multi-stage `Dockerfile` (React static build + Node.js production server) orchestrated with PostgreSQL 16 via `docker-compose.yml` and a persistent named Docker volume (`pgdata`).

---

## Project Structure

```text
.
├── Dockerfile                         # Multi-stage build (Vite React + Express API)
├── docker-compose.yml                 # Multi-container setup (app + db + pgdata volume)
├── .dockerignore                      # Excludes dev/secret files from Docker build context
├── .env.example                       # Safe environment variable template
├── README.md                          # Project setup & Docker command guide
├── docs/
│   ├── PROJECT_DOCUMENTATION.md       # PDF-ready documentation (with Repository Pattern proof)
│   └── DEMO_CHECKLIST.md              # 17-item IT 120 demonstration & screenshot checklist
├── server/
│   ├── index.js                       # Composition root & HTTP server startup
│   ├── app.js                         # Express app, routes, healthcheck & error middleware
│   ├── db/
│   │   ├── pool.js                    # Environment-configured pg.Pool
│   │   └── schema.sql                 # PostgreSQL tables, indexes & idempotent seed data
│   ├── repositories/
│   │   ├── ProductRepository.js       # Repository Pattern: all products SQL
│   │   └── TransactionRepository.js   # Repository Pattern: atomic stock transactions SQL
│   ├── services/
│   │   └── InventoryService.js        # Business logic & validation (zero SQL)
│   ├── routes/
│   │   ├── products.js                # /api/products REST endpoints
│   │   └── transactions.js            # /api/transactions REST endpoints
│   ├── utils/
│   │   └── AppError.js                # Structured HTTP error class
│   └── tests/
│       ├── repositories.test.js       # Repository Pattern unit tests (node:test)
│       └── api.test.js                # Express REST API & Service tests (node:test)
└── client/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx                    # Main dashboard & state coordination
        ├── api/inventoryApi.js        # Fetch client for Express REST API
        ├── styles/tokens.css          # WCAG AA design tokens
        └── components/                # SummaryCards, ProductTable, Modals, TransactionHistory
```

---

## Prerequisites

- **Docker Engine / Docker Desktop** with **Docker Compose v2+**
- *(Optional for local development & unit tests without Docker)* **Node.js 22+** and **npm**

---

## Quick Start (Docker Compose)

### 1. Configure Environment Variables

Copy `.env.example` to `.env` (never commit `.env` to Git):

```cmd
copy .env.example .env
```

*(On macOS/Linux: `cp .env.example .env`)*

Update `POSTGRES_PASSWORD` and `DATABASE_URL` in `.env` as needed.

### 2. Build and Start the Multi-Container Stack

```cmd
docker compose up --build -d
```

### 3. Verify Containers Are Healthy

```cmd
docker compose ps
docker compose logs --tail=50
```

### 4. Access the Application

Open your browser to:

- **Web Application:** `http://localhost:3000`
- **API Health Check:** `http://localhost:3000/api/health`

---

## Local Development & Testing (Without Docker)

### Run Backend Unit & API Tests

```cmd
cd server
npm install
npm test
```

### Build Frontend Bundle

```cmd
cd client
npm install
npm run build
```

### Run Frontend Dev Server (Proxied to Backend `:3000`)

```cmd
cd client
npm run dev
```

---

## REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Verifies Express server and PostgreSQL database connectivity |
| `GET` | `/api/products` | Lists products with optional `?search=`, `?category=`, `?lowStock=true` + dashboard summary |
| `GET` | `/api/products/:id` | Retrieves a single product by ID |
| `POST` | `/api/products` | Creates a new product (validates payload and enforces unique SKU) |
| `PUT` | `/api/products/:id` | Updates an existing product |
| `DELETE` | `/api/products/:id` | Deletes a product and cascades its transaction history |
| `GET` | `/api/transactions` | Lists stock transactions with optional `?productId=`, `?type=IN\|OUT`, `?limit=` |
| `POST` | `/api/transactions` | Atomically records a `IN` or `OUT` stock movement and updates product stock |

---

## Docker CLI Lifecycle Reference (IT 120)

| Task | Command |
|------|---------|
| Build standalone app image | `docker build -t it120-inventory-app .` |
| Start multi-container stack | `docker compose up --build -d` |
| List running containers | `docker ps` or `docker compose ps` |
| View container logs | `docker logs it120-inventory-app` / `docker logs it120-inventory-db` |
| Inspect container config/network/volumes | `docker inspect it120-inventory-app` / `docker inspect it120-inventory-db` |
| Stop a running container | `docker stop it120-inventory-app` |
| Restart a stopped container | `docker start it120-inventory-app` |
| Tear down stack (keep persistent DB volume) | `docker compose down` |
| Restart stack (verify data persists) | `docker compose up -d` |
| Tear down stack and wipe DB volume | `docker compose down -v` |
| Remove standalone container/image | `docker rm -f <container>` / `docker rmi it120-inventory-app` |

---

## Additional Documentation

- **Full PDF-Ready Project Documentation (Design Pattern Proof & Architecture):** `docs/PROJECT_DOCUMENTATION.md`
- **IT 120 Demonstration & Screenshot Checklist:** `docs/DEMO_CHECKLIST.md`
