# StockWise — Inventory & Procurement Management System

StockWise is a full-stack web application designed to manage inventory, procurement, warehouse operations, and sales orders in one centralized platform.

It helps organizations track products and stock levels, manage suppliers and customers, process purchase orders and goods receipts, and monitor inventory movements with role-based access control.

## Features

- **Dashboard:** Overview of products, categories, suppliers, customers, warehouses, and inventory metrics.
- **Product & Category Management:** Manage product details, pricing, categories, and reorder levels.
- **Inventory Management:** Track stock quantities across multiple warehouses.
- **Stock Movements:** Record stock-in, stock-out, and warehouse transfers.
- **Supplier & Customer Management:** Maintain supplier and customer information.
- **Purchase Orders:** Create and manage procurement orders with approval and receiving workflows.
- **Goods Receipts:** Record full and partial deliveries against purchase orders.
- **Sales Orders:** Manage sales orders and process stock deductions.
- **Reports:** View inventory and business-related reports.
- **User Management:** Manage application users and roles.

## Technology Stack

| Layer | Technologies |
|---|---|
| Backend | Java 21, Spring Boot |
| Frontend | React, Vite, JavaScript |
| Database | MySQL 8 |
| Security | Spring Security, JWT, BCrypt |
| ORM | Spring Data JPA, Hibernate |
| Build Tools | Maven Wrapper, npm |

## Architecture

StockWise follows a client-server architecture.

```text
React Frontend (Vite)
        |
        | REST API / HTTP
        v
Spring Boot Backend
        |
        +-- Controllers
        +-- Services
        +-- Repositories
        +-- Security / JWT
        |
        v
     MySQL Database
```

The frontend communicates with the backend through REST APIs. The backend handles business logic, authentication, authorization, and database operations.

## Core Business Workflows

### Procurement Workflow

1. Create a purchase order for a supplier.
2. Approve the purchase order.
3. Record goods received from the supplier.
4. Support partial or complete deliveries.
5. Update inventory quantities and purchase order status.
6. Record corresponding stock movements.

### Sales Workflow

1. Create a sales order.
2. Confirm the order after stock validation.
3. Deduct available inventory when processed.
4. Record the stock movement.

## Role-Based Access Control

StockWise supports four application roles:

- **ADMIN:** Administrative access and user management.
- **INVENTORY_MANAGER:** Inventory and warehouse operations.
- **PROCUREMENT_OFFICER:** Procurement and purchase order operations.
- **SALES_OFFICER:** Sales order operations.

Backend authorization ensures that users can access only the operations permitted by their roles.

## Getting Started

### Prerequisites

- Java 21
- MySQL 8
- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/aravind268/StockWise.git
cd StockWise
```

### 2. Configure the Backend

Create a local configuration file from the example:

```bash
cd backend
copy src\main\resources\application-example.properties src\main\resources\application.properties
```

Configure the following environment variables in the same terminal:

```cmd
set DB_USERNAME=root
set DB_PASSWORD=your_mysql_password
set JWT_SECRET=your_long_random_jwt_secret
```

Update the database URL in `application.properties` if your MySQL database uses a different host, port, or database name.

**Database note:** StockWise uses `spring.jpa.hibernate.ddl-auto=none`. The required MySQL database and tables must be prepared before starting the backend. The application does not automatically create or modify the schema.

Start the backend:

```cmd
.\mvnw.cmd spring-boot:run
```

Backend default URL: `http://localhost:8080`

### 3. Configure the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend default URL: `http://localhost:5173`

## Testing and Build

Backend tests:

```cmd
cd backend
.\mvnw.cmd test
```

Frontend lint:

```bash
cd frontend
npm run lint
```

Frontend production build:

```bash
npm run build
```

## Security

- JWT-based authentication.
- Password hashing using BCrypt.
- Role-based authorization.
- Sensitive configuration kept outside version control.
- Database schema changes are not automatically applied by Hibernate.

**Important:** Never commit `application.properties`, database passwords, JWT secrets, or other private credentials.

## Project Status

Core application modules, authentication, role-based access control, inventory operations, procurement workflows, sales workflows, and reporting have been implemented.

---

**Developed as a Full Stack Java project using Java, Spring Boot, React, and MySQL.**

## Dashboard Preview

The StockWise dashboard provides an overview of inventory and business operations.

![StockWise Dashboard](docs/screenshots/dashboard.png)

### Reports

The Reports module provides insights into inventory and business operations.

![StockWise Reports](docs/screenshots/reports.png)
