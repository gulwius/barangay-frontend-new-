# Barangay Monitoring System — Frontend

React + Vite frontend for the Barangay Task and Equipment Monitoring System. This is a Progressive Web App (PWA) that connects to a Django REST Framework backend via a local proxy in development.

---

## Tech Stack

| Tool            | Purpose                 |
| --------------- | ----------------------- |
| React 19        | UI framework            |
| React Router 7  | Client-side routing     |
| Vite 8          | Build tool & dev server |
| Tailwind CSS 4  | Styling                 |
| Axios           | HTTP client             |
| React-Leaflet   | Interactive maps        |
| vite-plugin-pwa | PWA / Service Worker    |
| Lucide React    | Icons                   |

---

## Prerequisites

- **Node.js 20+** — [Download here](https://nodejs.org/)
- **npm** (comes with Node) or **yarn**
- The **backend repo** cloned and running (see [Backend Setup](#backend-setup) below)

---

## Getting Started

### 1. Clone this repo

```bash
git clone <this-repo-url>
cd frontend
```

### 2. Install dependencies

```bash
npm install
```

> `node_modules/` is gitignored — you must run this every time you clone or pull new dependency changes.

### 3. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` if your Django backend is running somewhere other than `http://localhost:8000`.  
For local development you generally **don't need to change anything** — the Vite dev server proxies all `/api` requests to `http://127.0.0.1:8000` automatically.

| Variable       | Default                 | Description                                           |
| -------------- | ----------------------- | ----------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:8000` | Used by the Public page for unauthenticated API calls |

> **Never commit `.env`** — it is already listed in `.gitignore`.

### 4. Start the dev server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` by default.  
API requests to `/api/...` are proxied to the Django backend at `http://127.0.0.1:8000`.

---

## Backend Setup

This frontend **requires the Django backend** to be running. Follow the steps in the backend repo's README, but in summary:

```bash
# In the backend repo directory
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt

python manage.py migrate
python manage.py runserver     # starts at http://127.0.0.1:8000
```

Make sure the backend is running **before** you start the frontend dev server.

---

## Available Scripts

| Command           | Description                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start development server with hot reload |
| `npm run build`   | Build for production (output to `dist/`) |
| `npm run preview` | Preview the production build locally     |
| `npm run lint`    | Run ESLint                               |

---

## Project Structure

```
frontend/
├── public/                  # Static assets (PWA icons, favicon)
├── src/
│   ├── api/
│   │   └── axios.js         # Axios instance with JWT interceptors
│   ├── components/
│   │   └── LocationPicker.jsx
│   ├── context/
│   │   └── AuthContext.jsx  # Auth state (login, logout, token refresh)
│   ├── hooks/
│   │   ├── useClock.js
│   │   └── usePushNotifications.js
│   ├── layouts/
│   │   ├── AdminLayout.jsx
│   │   └── StaffLayout.jsx
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Public.jsx       # Public-facing page (no auth required)
│   │   ├── admin/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ManageUsers.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── ReportHistory.jsx
│   │   │   └── Validate.jsx
│   │   └── staff/
│   │       └── Dashboard.jsx
│   ├── sw.js                # Custom service worker (PWA)
│   ├── App.jsx              # Root component with routing
│   └── main.jsx             # Entry point
├── .env.example             # Template for environment variables
├── .gitignore
├── index.html
├── package.json
└── vite.config.js           # Vite config + dev proxy to Django
```

---

## Authentication

- Login posts to `/api/login/` and receives JWT access + refresh tokens
- Tokens are stored in `localStorage`
- Axios automatically attaches the access token to every request
- On a `401` response, Axios attempts to refresh via `/api/token/refresh/` before redirecting to `/login`
- Role-based routing: `is_staff: true` → `/admin/*`, otherwise → `/staff/*`

---

## PWA Notes

The app is configured as a PWA with a custom service worker (`src/sw.js`).  
Icons (`pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`) must be present in `public/` before running a production build.

---

## Common Issues

### `node_modules not found` / import errors

Run `npm install` first.

### API calls return 404 or CORS errors

Make sure the Django backend is running at `http://127.0.0.1:8000`. The Vite proxy (`/api → http://127.0.0.1:8000`) only works during `npm run dev`. For production deployments you need to configure the web server (nginx/caddy) to proxy `/api` to Django.

### White screen / routing issues on refresh

This is normal for SPAs served as static files. Configure your web server to serve `index.html` for all routes.
