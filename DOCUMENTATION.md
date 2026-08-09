# Technical Documentation: Mini ERP + CRM Operations Portal

**Case Study Submission Document**  
**Author:** Full Stack Developer Candidate  
**OS Version:** Windows (Local Run Environment)  
**Database Dialect:** SQLite (for zero-configuration review run) / MySQL compatible  

---

## Table of Contents
1. Executive Summary & Business Flow
2. Technical Architecture & Folder Layout
3. Database Schema Design (Relational Map)
4. Database Row-Locking & State Machine Logic
5. REST API Endpoints Reference
6. Frontend Admin UI & UX Overview
7. Sandbox Test Credentials
8. Known Limitations & Architectural Choices

---

## 1. Executive Summary & Business Flow

This system is a localized operations portal designed for wholesale/distribution companies managing inventory, client CRM interactions, and delivery documentation (Sales Challans). The core workflow models a real-world B2B supply chain:

1. **CRM Interaction**: Sales representatives query/register client profiles, logging detailed communication logs (Follow-up Notes) in client-specific timelines.
2. **Catalog & Inventory**: Warehouse managers update product catalog metrics (metadata, prices, locations) and adjust stock levels with logged audit reasons.
3. **Composing Challans**: Sales representatives draft challans, check real-time stock levels, and prepare item allocations.
4. **Confirming Deliveries**: Confirming a draft challan triggers an atomic database transaction. Row-level locks check product stock, reduce warehouse values, record stock movement logs (`OUT`), and transition the challan into a print-friendly confirmed state.

---

## 2. Technical Architecture & Folder Layout

The project uses a **monorepo structure** split into `backend` and `frontend` folders:

```
/ (Project Root)
├── backend/
│   ├── src/
│   │   ├── config/             # DB Connection Config
│   │   ├── middleware/         # JWT Verification, Role Guards, Error Handlers
│   │   ├── models/             # Sequelize Model Schema Definitions
│   │   ├── modules/            # Domain Modules (Router, Controller, Service)
│   │   │   ├── auth/
│   │   │   ├── customers/
│   │   │   ├── dashboard/
│   │   │   ├── products/
│   │   │   └── challans/
│   │   ├── types.ts            # Local Type Overrides
│   │   ├── seed.ts             # Auto-Seeding Script
│   │   └── index.ts            # Express Entry Point
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
└── frontend/
    ├── src/
    │   ├── components/         # Layout shells, Sidebar Navigation
    │   ├── context/            # Auth Session Context & Fetch Helpers
    │   ├── pages/              # Portal Pages (Login, CRM, Catalog, Challans)
    │   ├── index.css           # Vanilla Custom Stylesheet (HSL Theme)
    │   ├── App.tsx             # Routing & RBAC Guards
    │   └── main.tsx            # React Mount point
    ├── package.json
    └── tsconfig.json
```

### Backend Design Choices (TypeScript + Express + Sequelize)
- **Separation of Concerns**: HTTP requests route to **Controllers** which parse and sanitize arguments, calling dedicated **Services** which interface with database models.
- **Strict Typing**: Standard TypeScript configuration (`noImplicitAny`, `strictNullChecks`, `noUnusedLocals`).
- **Global Error Middleware**: Centralized error interceptor sanitizing database validation exceptions and return uniform error payloads.

### Frontend Design Choices (React + Vite + Vanilla CSS)
- **Vanilla CSS (HSL Palette)**: Styled without Tailwind/Bootstrap using custom CSS variables (Slate Theme) for maximum layout flexibility, smooth animations, and optimized load times.
- **RBAC Page Guards**: Auth Context checks JWT states and blocks unauthorized routes during page render.

---

## 3. Database Schema Design (Relational Map)

The database consists of 7 relational tables with indexes created on search/filter fields:

```mermaid
erDiagram
    Users ||--o{ FollowUpNotes : creates
    Users ||--o{ StockLogs : creates
    Users ||--o{ Challans : creates
    Users ||--o{ Challans : confirms
    Customers ||--o{ FollowUpNotes : has
    Customers ||--o{ Challans : places
    Products ||--o{ StockLogs : tracks
    Products ||--o{ ChallanItems : contains
    Challans ||--o{ ChallanItems : includes
```

### Table Specifications

1. **`Users`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `username`: VARCHAR (Unique, Indexed)
   - `email`: VARCHAR (Unique, Indexed)
   - `password`: VARCHAR (Hashed with bcryptjs)
   - `role`: ENUM ('Admin', 'Sales', 'Warehouse', 'Accounts')

2. **`Customers`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `name`: VARCHAR (Contact person name)
   - `mobile`: VARCHAR (Indexed)
   - `email`: VARCHAR
   - `businessName`: VARCHAR (Indexed)
   - `gstNumber`: VARCHAR (Optional, Nullable)
   - `customerType`: ENUM ('Retail', 'Wholesale', 'Distributor')
   - `address`: TEXT
   - `status`: ENUM ('Lead', 'Active', 'Inactive') (Indexed)
   - `followUpDate`: DATE (Optional, Nullable)
   - `notes`: TEXT (Optional, Nullable)

3. **`FollowUpNotes`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `customerId`: INTEGER (Foreign Key -> `Customers.id`, cascade delete)
   - `note`: TEXT (CRM Timeline Note text)
   - `createdBy`: INTEGER (Foreign Key -> `Users.id`, set null)
   - `createdAt`: DATETIME

4. **`Products`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `name`: VARCHAR
   - `sku`: VARCHAR (Unique, Indexed)
   - `category`: VARCHAR (Indexed)
   - `unitPrice`: DECIMAL(10,2)
   - `currentStock`: INTEGER (Default 0)
   - `minStockAlert`: INTEGER (Default 5)
   - `warehouseLocation`: VARCHAR (Shelf location e.g. Aisle A-1)

5. **`StockLogs`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `productId`: INTEGER (Foreign Key -> `Products.id`, cascade delete)
   - `quantityChanged`: INTEGER (Signed integer e.g. +50, -10)
   - `movementType`: ENUM ('IN', 'OUT')
   - `reason`: VARCHAR (Audit log text e.g. Delivery Batch, Invoice adjustment)
   - `referenceType`: VARCHAR (e.g. 'CHALLAN', 'STOCK_ADJUSTMENT')
   - `referenceId`: VARCHAR (e.g. Challan Number)
   - `createdBy`: INTEGER (Foreign Key -> `Users.id`, set null)
   - `createdAt`: DATETIME (Indexed)

6. **`Challans`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `challanNumber`: VARCHAR (Unique, Indexed, e.g. `CHLN-2026-0001`)
   - `customerId`: INTEGER (Foreign Key -> `Customers.id`)
   - `totalQuantity`: INTEGER
   - `totalAmount`: DECIMAL(10,2)
   - `status`: ENUM ('Draft', 'Confirmed', 'Cancelled') (Indexed)
   - `createdBy`: INTEGER (Foreign Key -> `Users.id`)
   - `confirmedBy`: INTEGER (Foreign Key -> `Users.id`, Nullable)
   - `confirmedAt`: DATETIME (Nullable)

7. **`ChallanItems`**
   - `id`: INTEGER (Primary Key, Auto-increment)
   - `challanId`: INTEGER (Foreign Key -> `Challans.id`, cascade delete)
   - `productId`: INTEGER (Foreign Key -> `Products.id`)
   - `productName`: VARCHAR (Snapshot of product name)
   - `sku`: VARCHAR (Snapshot of product SKU)
   - `unitPrice`: DECIMAL(10,2) (Snapshot of product unit price)
   - `quantity`: INTEGER
   - `subtotal`: DECIMAL(10,2)

---

## 4. Database Row-Locking & State Machine Logic

To prevent double-confirmations and stock race conditions (concurrency issues), we enforce these architectural rules:

### State Machine Constraints
- The Challan state machine is one-way: `Draft` -> `Confirmed` or `Draft` -> `Cancelled`.
- `Confirmed` and `Cancelled` states are terminal. Any incoming PUT or POST trying to adjust a confirmed/cancelled challan is blocked by database validation.

### Atomic Confirmation Transaction
When the confirmation route `/api/challans/:id/confirm` is triggered, the service runs inside a transaction block:
1. **Status Lock**: Fetches the Challan header and validates that the status is `'Draft'`.
2. **Row Locking**: For each item in the Challan, the service locks the product row in the database using:
   `SELECT * FROM products WHERE id = ? FOR UPDATE`  
   *(Implemented via Sequelize using `lock: transaction.LOCK.UPDATE`)*
3. **Stock Validation**: Validates that `product.currentStock >= item.quantity`. If insufficient, throws an `INSUFFICIENT_STOCK` error immediately, rolling back the entire transaction.
4. **Stock Deduction & Logging**: Subtracts the quantity from `products`, updates the stock level, creates an `OUT` `StockLog` referencing the Challan Number, and stamps the Challan as `Confirmed` (updating `confirmedBy` and `confirmedAt`).
5. **Commit**: Commits all actions to disk.

---

## 5. REST API Endpoints Reference

### Authentication
- `POST /api/auth/login`
  - Body: `{ "username": "sales", "password": "sales123" }`
  - Response: `200 OK` returns JWT token + user metadata.
- `GET /api/auth/me`
  - Headers: `Authorization: Bearer <TOKEN>`
  - Response: `200 OK` returns current session metadata.

### Dashboard
- `GET /api/dashboard`
  - Headers: `Authorization: Bearer <TOKEN>`
  - Response: `200 OK` returns summary stats and active priority alerts counts.

### Customers CRM
- `GET /api/customers?page=1&limit=10&search=...&status=...`
  - Response: `200 OK` returns paginated, searchable customer records.
- `POST /api/customers` *(Admin/Sales only)*
  - Body: Customer fields (name, mobile, businessName, address, type, etc.)
  - Response: `201 Created`
- `PUT /api/customers/:id` *(Admin/Sales only)*
  - Body: Updated customer fields.
  - Response: `200 OK`
- `POST /api/customers/:id/notes` *(Admin/Sales only)*
  - Body: `{ "note": "Timeline note details..." }`
  - Response: `201 Created`

### Products Catalog
- `GET /api/products?page=1&limit=10&search=...&lowStock=true`
  - Response: `200 OK` returns catalog items with stock filters.
- `POST /api/products` *(Admin/Warehouse only)*
  - Body: Product metadata fields (name, sku, category, unitPrice, minStockAlert, warehouseLocation) + optional `initialStock`.
- `PUT /api/products/:id` *(Admin/Warehouse only)*
  - Body: Product metadata fields (currentStock cannot be modified here).
- `POST /api/products/:id/stock-adjustment` *(Admin/Warehouse only)*
  - Body: `{ "quantity": 50, "reason": "Audit Log details..." }`
  - Response: `200 OK` updates inventory level and registers `StockLog`.
- `GET /api/products/:id/logs`
  - Response: `200 OK` returns history list of stock movements.

### Sales Challans
- `GET /api/challans?page=1&limit=10&status=...`
  - Response: `200 OK` returns paginated challans list.
- `GET /api/challans/:id`
  - Response: `200 OK` returns detailed challan with customer data and item snapshots.
- `POST /api/challans` *(Admin/Sales only)*
  - Body: `{ "customerId": 1, "items": [{ "productId": 1, "quantity": 10 }] }`
  - Response: `201 Created` creates a `Draft` challan.
- `POST /api/challans/:id/confirm` *(Admin/Sales only)*
  - Response: `200 OK` runs confirmation transaction and reduces inventory.
- `POST /api/challans/:id/cancel` *(Admin/Sales only)*
  - Response: `200 OK` cancels the draft.

---

## 6. Frontend Admin UI & UX Overview

The client-side React portal utilizes pure CSS grids and flexbox to construct a responsive dashboard:
- **Dashboard Widget**: Integrates active stats counters and the **Action Required** panel, highlighting out-of-stock items, urgent client follow-ups due today, and draft documents awaiting execution.
- **CRM Timeline View**: Slides open details drawers for customers, showing contact details and rendering note histories in timeline nodes.
- **Inventory Threshold Cards**: Catalog cards flash warning badges for items nearing thresholds, prompting warehouse adjustments.
- **Challan Composer (Live Stock Warnings)**: Selects products and pulls stock quantities directly into the form. If quantities exceed stock, a warning badge flashes and disables the "Confirm" action (while still allowing "Save as Draft").
- **High-Fidelity Invoice Print CSS**: Integrates `@media print` rules. Triggering browser print prints the invoice document while stripping sidebars, filters, and action buttons.

---

## 7. Sandbox Test Credentials

The database contains pre-configured test users matching key company roles:

| Username | Password | Role | System Permissions |
|---|---|---|---|
| `admin` | `admin123` | **Admin** | Full system write/read access. |
| `sales` | `sales123` | **Sales** | Write access to Customers CRM and Challans. Read-only to Catalog. |
| `warehouse` | `warehouse123` | **Warehouse** | Write access to Catalog metadata and Stock adjustments. Read-only to CRM/Challans. |
| `accounts` | `accounts123` | **Accounts** | View-only access to Dashboard, Customers, and Challans (Print access). |

---

## 8. Known Limitations & Architectural Choices

1. **SQLite Database Locking**: SQLite database writes lock the entire database file. Therefore, database-level row locks (`FOR UPDATE`) are simulated. For high-scale concurrency deployments, changing `dialect: 'sqlite'` in `db.ts` to `'mysql'` or `'postgres'` handles transactional row locks natively.
2. **Session Refresh Cycle**: Token sessions expire after 8 hours. There is no background silent token refresh mechanism; users must log back in after expiration.
3. **AWS S3 Image Uploads**: Product image uploading directly to AWS S3 (Bonus task) is not configured.
4. **CORS Restrictions**: Standard wildcard CORS is set to allow connections from any local development host.
