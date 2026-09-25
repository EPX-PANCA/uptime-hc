# Uptime Health Check (UT-HC)

A modern service monitoring dashboard built with Next.js, Prisma, and PostgreSQL. It watches HTTP, TCP, and ICMP targets with retry/backoff, anti-flap confirmation, degraded latency states, and a live status UI.

### Preview
| Dashboard | Admin Panel | History Details |
| :---: | :---: | :---: |
| ![Dashboard](./public/dashboard.png) | ![Admin Panel](./public/admin.png) | ![History](./public/history.png) |

## Quick Start (Docker)

The fastest way to run the stack is **Docker Compose**. It starts the web app and PostgreSQL together.

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)

### Deployment
1. Clone the repository (or open the project folder).
2. Start the services:
   ```bash
   docker compose up -d --build
   ```
3. Open the app:
   - Dashboard: [http://localhost:3000](http://localhost:3000)
   - Admin: [http://localhost:3000/admin](http://localhost:3000/admin) (default password is in `docker-compose.yml`)

---

## Manual Development Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
Create a `.env` file in the project root:
```env
DATABASE_URL="postgresql://uptime_user:uptime_password@localhost:5432/uptime_db?schema=public"
ADMIN_PASSWORD="your_admin_password"
JWT_SECRET="your_long_random_secret_at_least_32_chars"
```

### 3. Database
```bash
npx prisma generate
npx prisma migrate dev
```

### 4. Dev server
```bash
npm run dev
```

---

## Features

- **Multi-protocol probes**
  - **HTTP(S)** with optional expected status and SSL expiry tracking
  - **TCP** for ports such as 80, 443, 3306, 5432
  - **Ping (ICMP)** for host reachability
- **Stability engine**
  - Retries with short backoff before a probe is treated as failed
  - Confirmation threshold so one blip does not flip the badge to DOWN
  - Interval-aware batching so monitors are only checked when due
  - In-flight lock so overlapping batch jobs cannot stampede the fleet
  - Degraded state when a host is up but slower than its latency budget
  - Last error, timeout, and expected-status stored per monitor
- **Operations UI**
  - Fleet health hero, uptime timeline, and one-click recheck
  - History charts, incident streaks, and paginated probe logs
  - Admin branding, retention cleanup, timezone, and 12/24-hour clocks

---

## Security

- Admin routes and write APIs are protected with JWT cookies
- Password can live in the environment or be changed from the admin UI
- ICMP ping uses a sanitized host and `spawn` (no shell interpolation)

---

## License
This project is open-source. Contributions are welcome.
