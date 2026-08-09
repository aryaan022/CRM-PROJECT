# Mini ERP + CRM Operations Portal

A clean, human-built, and robust Mini ERP + CRM Operations Portal designed for a wholesale/distribution company. The application features **Role-Based Access Control (RBAC)**, transaction-safe inventory ledger audits, and a modern, responsive administrative interface.

Built using **Node.js/Express/TypeScript** for the backend, **MySQL** (Sequelize ORM) for the database, and **React/Vite/TypeScript** for the frontend (styled using pure **Vanilla CSS**).

---

## Technical Architecture

The codebase is organized using a **feature/module-based structure** for high maintainability and scaling:

### 1. Backend Design Pattern
- **Routes**: Handle request path mappings and apply auth/role guards.
- **Controllers**: Handle HTTP-specific parsing (requests, query params, responses, status codes).
- **Services**: House the core business logic and database transaction operations.
- **Models**: Define Sequelize schemas, unique indexes, and table relations.
- **Global Error Handler**: Standalone middleware returning standardized JSON responses:
  ```json
  {
    "success": false,
    "error": {
      "code": "INSUFFICIENT_STOCK",
      "message": "Insufficient stock for product...",
      "details": { "available": 5, "requested": 10 }
    }
  }
  ```

### 2. Transaction-Safe Inventory Locking
When confirming a sales challan, the service runs inside an **atomic database transaction** and locks the relevant product rows using row-level locks (`SELECT ... FOR UPDATE` via Sequelize `t.LOCK.UPDATE`). This prevents race conditions where two sales users attempt to sell the same inventory simultaneously. If stock is insufficient, the transaction rolls back cleanly.

### 3. Challan State Machine
We enforce strict state machine rules to prevent duplicate confirmation or illegal status changes:
- `Draft` -> `Confirmed` (Allowed; reduces stock and logs movements in transaction)
- `Draft` -> `Cancelled` (Allowed)
- `Confirmed` -> Anything (Fails; terminal state)
- `Cancelled` -> Anything (Fails; terminal state)

---

## Local Installation & Setup

### Prerequisites
- **Node.js** (v20+ recommended)

### 1. Database Configuration (Zero-Config SQLite)
By default, the application runs using **SQLite** as the database. It stores records in a local file (`backend/database.sqlite`). This enables the project to run out-of-the-box on any system **without requiring any database engine installation, configuration, or passwords**.

*(Note: Because we use **Sequelize ORM**, switching back to **MySQL** or **PostgreSQL** in production is as simple as installing their driver e.g. `mysql2` and changing the `dialect` in `backend/src/config/db.ts` to `'mysql'`.)*

### 2. Run Database Seeding
Open your terminal in the **`backend`** folder and execute:
```bash
npm run seed
```
*This script will automatically initialize the local `database.sqlite` file, synchronize the Sequelize schema, create table indexes, and insert the default sandbox users, customers, and inventory items.*

### 3. Start Backend Server
Inside the **`backend`** folder, run:
```bash
npm run dev
```
*The server will start running on [http://localhost:5000](http://localhost:5000).*

### 4. Start React Frontend
Open a new terminal window in the **`frontend`** folder and execute:
```bash
npm run dev
```
*The React client will launch on [http://localhost:5173](http://localhost:5173).*

---

## Sandbox Login Credentials

Use these pre-seeded sandbox accounts on the login screen to test the different access levels:

| User | Password | Role | Access Level Description |
|---|---|---|---|
| `admin` | `admin123` | **Admin** | Superuser. Full read/write access across all modules. |
| `sales` | `sales123` | **Sales** | Can manage customers, post CRM follow-up notes, and compose/confirm challans. |
| `warehouse` | `warehouse123` | **Warehouse** | Full access to product catalog, location tracking, and stock adjustments. |
| `accounts` | `accounts123` | **Accounts** | View-only dashboard, customers list, and challan list (with print/PDF invoice access). |

---

## Features & Modules

1. **Dashboard & Alerts**: High-level counters and an **Action Required** panel displaying real-time priority alerts (low stock warning, follow-ups due today, draft challans, critical zero-stock).
2. **Customer CRM**: List customers, search, filter by status, view timelines in slide-out drawers, and write follow-up notes.
3. **Inventory Catalog**: List items, highlight low-stock alerts, search SKUs, perform stock adjustments (+/- signed units) with required reasons, and view stock movement ledgers.
4. **Sales Challan Composer**: Dynamic composer grid. Shows live available stock beside selected products, blocking confirmation (with warning badges) if quantity exceeds stock. Uses browser `@media print` styling for high-fidelity Save as PDF/invoice printing.

---

## Known Limitations & Incomplete Parts

1. **SQLite Concurrency**: For zero-configuration testing, we configured SQLite. Because SQLite locks the database file on writes, concurrent row locking (`SELECT ... FOR UPDATE` via transaction UPDATE lock) is simulated. In a production MySQL/PostgreSQL deployment, this maps natively to database row-level locks.
2. **CORS Configuration**: The CORS origins are set to wildcard (`*`) to ensure the local React application connects immediately to the Express server, regardless of the host port. In production, this should be locked down to the frontend domain.
3. **Session Refresh Tokens**: The JWT token expires in 8 hours. There is no automated refresh token logic; users will need to re-login once the token expires.
4. **S3 Image Uploads**: Product image uploading directly to AWS S3 (Bonus task) is not configured.

