# CHPulse

CHPulse is a full-stack application foundation with a React/Vite frontend, an
Express API, and PostgreSQL managed with Docker Compose.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- Docker Desktop (or Docker Engine) with Compose

## Local setup

1. Start PostgreSQL from the project root:

   ```powershell
   docker compose up -d
   ```

   Compose creates a persistent `postgres_data` volume. Its development
   defaults are database `chpulse`, user `chpulse`, and password
   `chpulse_dev_password`. Set `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and
   optionally `DB_PORT` in a root `.env` file to override them.

2. Configure and start the backend in a separate terminal:

   ```powershell
   Copy-Item .\chpulse-backend\.env.example .\chpulse-backend\.env
   Set-Location .\chpulse-backend
   npm install
   npm run dev
   ```

   The API starts at <http://localhost:3000>. The backend `.env` values must
   match the PostgreSQL settings used by Compose.

3. Configure and start the frontend in another terminal:

   ```powershell
   Copy-Item .\chpulse-frontend\.env.example .\chpulse-frontend\.env
   Set-Location .\chpulse-frontend
   npm install
   npm run dev
   ```

   Open the Vite URL printed in the terminal (normally
   <http://localhost:5173>). The page checks the API health endpoint and shows
   whether PostgreSQL is reachable through the backend.

To stop PostgreSQL, run `docker compose down` from the project root. To also
remove its persisted local data, run `docker compose down -v`.

## API

- `GET /api/health` — verifies the PostgreSQL connection and returns the
  service/database status. Returns HTTP 503 when the database is unavailable.

## Project structure

```text
chpulse-backend/   Express API and Sequelize PostgreSQL connection
chpulse-frontend/  React application built with Vite
docker-compose.yml PostgreSQL development service
```

The Compose credentials are for local development only. Use environment
variables and managed secrets for any shared or deployed environment.
