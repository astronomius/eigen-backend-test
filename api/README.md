# Eigen Backend Library API

A production-grade, containerized full-stack backend Library API built using **NestJS**, **Fastify**, **Drizzle ORM**, and **Bun**, running on a **PostgreSQL** database. Designed to be highly scalable, cloud-native, and Kubernetes ready.

## Architectural Overview

This system implements Domain-Driven Design (DDD) principles:
- **Domain Layer**: Contains the core logic and schemas (`src/db/schema.ts`).
- **Infrastructure Layer**: Manages the database connection and global modules (`src/db/db.module.ts`, `src/db/db.service.ts`).
- **Application Layer**: Contains business services (`src/modules/book` and `src/modules/member`).
- **Presentation Layer**: Exposes endpoints and auto-generates Swagger documentation.

---

## Technical Stack & Features

- **Runtime**: [Bun](https://bun.sh/) - Ultra-fast JavaScript runtime.
- **Framework**: [NestJS](https://nestjs.com/) with Fastify - Highly structured with lower HTTP overhead.
- **ORM**: [Drizzle ORM](https://orm.drizzle.team/) - Type-safe SQL mapper.
- **Database**: PostgreSQL - Relational engine.
- **Dockerized**: Ready-to-go multi-stage lightweight production image.
- **Production Logging**: Structured JSON logging powered by Fastify and `pino`.
- **Health Checks**: Ready-made Kubernetes Liveness and Readiness probes at `/health`.
- **Monitoring**: Real-time Prometheus metrics exported at `/metrics` using `prom-client`.

---

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose
- [Bun](https://bun.sh/) (if running locally without containers)

### Environment Setup

Before running the application, set up your environment variables by copying the example file:

```bash
cp .env.example .env
```

### 1. Run using Docker Compose (Recommended)

To start the database, the adminer console, and build & run the API application itself:

```bash
docker compose up --build -d
```

The database container automatically performs setup and runs a healthcheck. The application will wait until the database is ready, automatically run migrations, seed the mock data, and boot up on port `3000`.

### 2. Run Locally with Bun

If you prefer to run the database in Docker and the application locally:

#### Step A: Start the database container
```bash
docker compose up db -d
```

#### Step B: Install dependencies
```bash
bun install
```

#### Step C: Generate, Run Migrations, and Seed
```bash
bun run db:generate
bun run db:migrate
bun run db:seed
```

#### Step D: Start the server
```bash
bun run start:dev
```

---

## Production-Grade API Setup

### 1. Health Checks (Kubernetes Probes)

Configured for Kubernetes probe integration:
- **Liveness Probe**: `/health/live` (returns 200 to indicate the app is alive)
- **Readiness Probe**: `/health/ready` (queries database `SELECT 1` to verify complete connectivity and health)

### 2. Logging

- **Development**: Pretty printing console logs powered by `pino-pretty`.
- **Production**: High-speed, structured JSON logs outputted directly to `stdout`/`stderr` for aggregator systems like FluentBit, Prometheus Loki, or Datadog.

### 3. Monitoring (Prometheus Metrics)

Exposes standard Node.js runtime metrics at `/metrics` (compatible with Prometheus server scrape configs):
- CPU, memory usage, event loop lag.
- Garbage collection statistics.
- Active handles and request metrics.

---

## Swagger API Documentation

When the application is running, the interactive Swagger documentation is available at:

[http://localhost:3000/api](http://localhost:3000/api)

## Manual Testing (cURL)

You can test the core business use cases using the following `cURL` commands:

### 1. Check all Members
```bash
curl -X GET http://localhost:3000/member
```

### 2. Check all Books
```bash
curl -X GET http://localhost:3000/book
```

### 3. Borrow a Book
```bash
curl -X POST http://localhost:3000/book/borrow \
  -H "Content-Type: application/json" \
  -d '{"memberCode": "M001", "bookCode": "JK-45"}'
```

### 4. Return a Book
```bash
curl -X POST http://localhost:3000/book/return \
  -H "Content-Type: application/json" \
  -d '{"memberCode": "M001", "bookCode": "JK-45"}'
```

---

## Unit Testing

Run Jest unit tests covering controllers and services:

```bash
bun run test
```
