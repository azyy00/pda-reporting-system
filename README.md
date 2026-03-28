# Reporting System

Full-stack reporting system with a React frontend and a Node.js/Express backend backed by TiDB Cloud / MySQL-compatible databases and Cloudinary for image storage.

## Project Structure

- `frontend/` - React client
- `backend/` - Express API and database setup scripts
- `api/` - Vercel serverless entrypoint for the backend
- `vercel.json` - root Vercel configuration for deploying the app and API together

## Prerequisites

- Node.js 22+
- npm
- MySQL-compatible database

## Backend Setup

From `backend/`:

```bash
npm install
npm run db:start
npm run setup
npm start
```

Available backend scripts:

- `npm start` - starts the API on `http://localhost:5000`
- `npm run dev` - starts the API in development mode
- `npm run setup` - loads `reporting_system.sql` into MySQL
- `npm run db:start` - starts a clean project-local MariaDB instance using XAMPP's bundled database binaries
- `npm run db:setup` - loads `reporting_system.sql` through XAMPP's `mysql.exe`
- `npm run db:stop` - stops the project-local MariaDB instance

Backend env file:

- Copy `backend/.env.example` to `backend/.env`
- Use `DB_*` for local MySQL / MariaDB
- Use `TIDB_*` for TiDB Cloud
- Use `ALLOWED_ORIGINS` for non-local frontend origins when the frontend and backend are deployed separately
- Use `CLOUDINARY_*` to store uploaded proof images in Cloudinary instead of base64 inside the database

Default database connection in the backend:

- host: `127.0.0.1`
- user: `root`
- password: empty string
- database: `reporting_system`
- port: `3306`

Supported backend environment variables:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`
- `DB_SSL`
- `DB_SSL_CA_PATH`
- `DB_SSL_CA`
- `ALLOWED_ORIGINS`
- `TIDB_HOST`
- `TIDB_PORT`
- `TIDB_USER`
- `TIDB_PASSWORD`
- `TIDB_DATABASE`
- `TIDB_ENABLE_SSL`
- `TIDB_SSL_CA_PATH`
- `TIDB_SSL_CA`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_FOLDER`

If your XAMPP `mysql/data` folder is broken or MariaDB will not start, use the project-local database flow above. It boots MariaDB from XAMPP's clean backup data inside `backend/.mysql-data` instead of relying on the global XAMPP database directory.

If you need different MySQL credentials for setup:

```bash
npm run setup -- your_mysql_user your_mysql_password
```

## Frontend Setup

From `frontend/`:

```bash
npm install
npm start
```

The frontend runs on `http://localhost:3000` by default.

Frontend env file:

- Copy `frontend/.env.example` to `frontend/.env` only if you want to force a specific API base URL
- Leave `REACT_APP_API_BASE_URL` empty when deploying the frontend and API together on the same Vercel project
- Set `REACT_APP_API_BASE_URL=https://your-api-domain.vercel.app` when deploying the frontend and backend as separate projects

## Vercel Deployment

This repo is now wired for a single Vercel deployment using:

- `Vercel` for frontend hosting and the `/api` serverless function
- `TiDB Cloud` for relational data
- `Cloudinary` for uploaded proof images

Recommended deployment steps:

1. Import the repo into Vercel with the project root set to the repo root.
2. Add these Vercel environment variables from `backend/.env`:
   - `TIDB_HOST`
   - `TIDB_PORT`
   - `TIDB_USER`
   - `TIDB_PASSWORD`
   - `TIDB_DATABASE`
   - `TIDB_ENABLE_SSL`
   - `TIDB_SSL_CA`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER`
3. If you use a separate frontend domain, also set:
   - `ALLOWED_ORIGINS=https://your-frontend-domain.vercel.app`
4. Deploy.

How production API URLs work:

- Local development defaults to `http://localhost:5000`
- Production defaults to same-origin `/api`
- Separate frontend/backend deployments can use `REACT_APP_API_BASE_URL`

## Notes

- The backend uses ES modules.
- If PowerShell blocks `npm`, use `npm.cmd` instead.
