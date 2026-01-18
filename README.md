# 🛡️ Uptime Health Check (UT-HC)

A modern, high-performance service monitoring dashboard built with Next.js, Prisma, and PostgreSQL. Monitor your websites, APIs, TCP ports, and network connectivity with real-time status updates and historical latency tracking.

### 📊 Preview
| Dashboard | Admin Panel | History Details |
| :---: | :---: | :---: |
| ![Dashboard](./public/dashboard.png) | ![Admin Panel](./public/admin.png) | ![History](./public/history.png) |

## 🚀 Quick Start (Docker)

The fastest and easiest way to run the application is using **Docker Compose**. This will set up both the web application and the PostgreSQL database automatically.

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/install/)

### Deployment Steps
1. **Clone the repository** (or navigate to the project folder).
2. **Start the services**:
   ```bash
   docker compose up -d --build
   ```
3. **Access the application**:
   - Web Dashboard: [http://localhost:3000](http://localhost:3000)
   - Admin Panel: [http://localhost:3000/admin](http://localhost:3000/admin) (Default password is in `docker-compose.yml`)

---

## 🛠️ Manual Development Setup

If you prefer to run the project locally for development:

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://uptime_user:uptime_password@localhost:5432/uptime_db?schema=public"
ADMIN_PASSWORD="your_admin_password"
JWT_SECRET="your_long_random_secret_at_least_32_chars"
```

### 3. Database Migration
```bash
npx prisma generate
npx prisma migrate dev
```

### 4. Run the Dev Server
```bash
npm run dev
```

---

## ✨ Features

- **Multi-Protocol Monitoring**:
  - **HTTP(S)**: Full URL checks with SSL certificate expiry tracking.
  - **TCP Port**: Verify if a specific port (e.g., 80, 443, 3306) is listening.
  - **Ping (ICMP)**: Check network availability via standard ping.
- **Dynamic Dashboard**: Responsive dark-mode UI with real-time status badges.
- **History & Analytics**: Interactive charts showing response time (latency) over time.
- **Admin Panel**:
  - Manage (Add/Edit/Delete) monitors.
  - Custom Branding: Set your own logo URL.
  - Metric Retention: Automatically clean up old data (7, 30, or 90 days).
  - Time Localization: Select your **Global Time Zone** and **12/24-hour clock format**.

---

## 🔒 Security

- Protected Admin panel using JWT (JSON Web Tokens).
- Environment-based or UI-based password management.
- Secure HTTP-only cookies for authentication.

---

## 📄 License
This project is open-source. Feel free to contribute and improve!
