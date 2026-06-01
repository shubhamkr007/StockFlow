# StockFlow — Frontend (React + Vite)

Single-page UI for the Inventory & Order Management System. See the
[root README](../README.md) for the full picture.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173 (proxies /api to http://localhost:8000)
```

Set `VITE_API_URL` (see `.env.example`) only when the API is not reachable via
the dev proxy — e.g. on Vercel/Netlify.

## Scripts

```bash
npm run build    # production build to dist/
npm run preview  # serve the production build
npm run lint     # eslint
```

## Layout

```
src/
  api/         thin axios wrappers per resource
  hooks/       TanStack Query hooks (+ theme, debounce)
  lib/         axios client, query client, formatters, error mapping
  components/
    ui/        design system (Button, Card, Modal, Table, …)
    layout/    AppLayout, Sidebar, Topbar
    products|customers|orders/  feature modals
  pages/       Dashboard, Products, Customers, Orders, NotFound
```
