# Khushboo Collection — Project Architecture Report
## 2. Folder Structure

```
/Users/anshkumarshaw/Khushboo Collection/
├── .env                          # Runtime secrets (gitignored)
├── .env.example                  # Template for environment variables
├── .gitignore
├── package.json                  # Root workspace — concurrently dev, build, start
├── package-lock.json
├── README.md
├── PROJECT_ARCHITECTURE_REPORT.md
│
├── client/                       # Vite + React frontend (port 5173)
│   ├── index.html
│   ├── vite.config.js            # /api proxy -> http://localhost:5051
│   ├── package.json
│   ├── public/assets/logo
│   ├── src/
│   │   ├── main.jsx              # React entry point
│   │   ├── App.jsx               # Single-file app: all components (1542 lines)
│   │   └── styles.css            # All styles (102 lines, minified single-line)
│   └── dist/                     # Pre-built production static files
│
└── server/                       # Express backend (port 5051)
    ├── package.json
    └── src/
        ├── index.js              # App entry, env validation, DB, Cloudinary, routes, error handler
        ├── config/cloudinary.js  # Cloudinary SDK config
        ├── middleware/requireAdmin.js  # JWT cookie auth middleware
        ├── models/
        │   ├── Admin.js          # Admin user (username + bcrypt passwordHash)
        │   ├── Lead.js           # Contact form inquiries
        │   ├── Media.js          # Image/video assets for storefront sections
        │   ├── Order.js          # Customer orders (PayU payment flow)
        │   └── Product.js        # Catalog products
        └── routes/
            ├── auth.js           # Login / me / logout (rate-limited login)
            ├── leads.js          # POST contact inquiry, GET admin leads
            ├── media.js          # CRUD for media (single + hero batch upload, delete)
            ├── orders.js         # Checkout, PayU return webhook, status, admin orders
            └── products.js       # CRUD for products (images via Cloudinary)
```

## 3. Frontend Architecture

### Routing (client-side, in `App` component)
| Path | Component | Auth Required |
|------|-----------|---------------|
| `/` | `Storefront` | No |
| `/story` | `OurStoryPage` | No |
| `/product/:id` | `ProductDetailsPage` | No |
| `/checkout` | `CheckoutPage` | No |
| `/admin` | `AdminLogin` / `AdminPanel` | Yes (JWT cookie) |

### Key Components
- `SiteHeader` — Navigation + "Get in touch" contact trigger
- `SiteFooter` — Footer links + contact button
- `ContactDialog` — Contact form submits to `POST /api/leads`
- `CartDialog` — Shopping cart, checkout trigger
- `CheckoutPage` — Customer details form + PayU payment handoff
- `AdminPanel` — Full admin studio (overview, library, upload, products, orders, leads, story, videos)
- `AdminLogin` — Username/password login, sets `admin_session` cookie

### State Management
- React `useState` / `useEffect` only (no Redux, Context, or Zustand)
- Cart persisted in `localStorage` (`khushboo-cart`)
- Media, products, orders, leads fetched via `fetch()` to `/api/*`

## 4. Backend Architecture

### Middleware Stack (`index.js`)
1. `helmet` — Security headers (CSP configured)
2. `cors` — Origin from `CLIENT_ORIGIN`, credentials enabled
3. `express.json` (20kb limit) + `express.urlencoded`
4. `cookie-parser`
5. Routes mounted at `/api/auth`, `/api/media`, `/api/products`, `/api/orders`, `/api/leads`
6. `express.static(client/dist)` — Serves built frontend
7. SPA fallback — All non-API routes serve `index.html`
8. Centralized error handler — Mongoose validation, Multer errors, Cloudinary errors, generic 500

### Routes Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | No (rate-limited: 10/15min) | Admin login, sets JWT cookie |
| GET | `/api/auth/me` | Yes (cookie) | Verify session |
| POST | `/api/auth/logout` | No | Clear cookie |
| POST | `/api/leads` | No (rate-limited: 10/15min) | Contact form submission |
| GET | `/api/leads/admin` | Yes | List all inquiries |
| GET | `/api/media` | No | Public media listing |
| GET | `/api/media/admin` | Yes | Admin media listing |
| POST | `/api/media` | Yes | Single image/video upload |
| POST | `/api/media/hero-batch` | Yes | Up to 8 hero images |
| DELETE | `/api/media/:id` | Yes | Delete media (+ Cloudinary cleanup) |
| GET | `/api/products` | No | Active products |
| GET | `/api/products/admin` | Yes | All products |
| POST | `/api/products` | Yes | Create product (up to 8 images) |
| POST | `/api/products/:id/images` | Yes | Add more product images |
| DELETE | `/api/products/:id/images/:imageId` | Yes | Remove product image |
| DELETE | `/api/products/:id` | Yes | Soft-delete (active=false) |
| PATCH | `/api/products/:id` | Yes | Update stock/active |
| POST | `/api/orders` | No (rate-limited: 12/15min) | Checkout + stock reservation |
| POST | `/api/orders/payu/return` | No | PayU webhook/return |
| GET | `/api/orders/status/:id` | No | Order payment status |
| GET | `/api/orders/admin` | Yes | All orders |
| PATCH | `/api/orders/:id/status` | Yes | Update fulfillment status |
| GET | `/api/health` | No | Health check |

### Database Models

**Admin:** username (unique), passwordHash (bcrypt, 12 rounds), timestamps  
**Lead:** name, email, phone, requirement, timestamps  
**Media:** title, mediaType (image/video), category (enum), url, publicId (unique), uploadedBy (ref Admin), timestamps  
**Order:** items[], customer{}, totalInPaise, paymentStatus (pending/paid/failed), orderStatus (processing/shipped/delivered/cancelled), paymentId, timestamps  
**Product:** name, description, category (festive/sarees/celebration), priceInPaise, stock, imageUrl, imagePublicId (unique), images[], active, timestamps

### Background Jobs
- `releaseExpiredReservations()` — Runs every 5 minutes via `setInterval`, releases stock for orders pending >30 min

## 5. Third-Party Integrations

| Service | Purpose | Config | Status |
|---------|---------|--------|--------|
| MongoDB Atlas | Primary database | `MONGODB_URI` | Configured in `.env` |
| Cloudinary | Image/video storage | `CLOUDINARY_URL` or individual keys | Configured |
| PayU | Payment gateway | `PAYU_KEY`, `PAYU_SALT`, `PAYU_ENV` | Configured (test mode) |
| bcryptjs | Password hashing | `JWT_SECRET` (32+ chars) | Configured |
| jsonwebtoken | Session tokens | `JWT_SECRET` | Configured |

## 6. Environment Variables

**Required:** `MONGODB_URI`, `JWT_SECRET` (32+ chars), `ADMIN_USERNAME`, `ADMIN_PASSWORD`  
**Optional:** `PORT` (default 5051), `CLIENT_ORIGIN`, `CLOUDINARY_*`, `PAYU_*`, `NODE_ENV`, `MONGODB_TLS_*`

## 7. Known Gaps & Concerns (Pre-Audit)

1. **Zero test coverage** — No unit, integration, or e2e tests
2. **No graceful shutdown** — DB connections not closed on process termination
3. **No request logging** — No Morgan/Winston logger
4. **No response compression** — No compression middleware
5. **No CSRF protection** — Cookie-based auth without CSRF tokens
6. **No database indexes on `createdAt`** for Lead, Order, Media (sorting performance)
7. **Helmet CSP bug** — `upgradeInsecureRequests: []` in non-production
8. **No Docker / CI/CD** — Not containerized, no automated pipeline
9. **`.env.example` incomplete** — Missing PAYU and CLOUDINARY_URL variables
10. **Real credentials in `.env`** — Must never be committed (gitignored, but present on disk)
11. **No password reset flow** — Admin lockout risk
12. **No session refresh/rotation** — JWT 8h expiry, no refresh token
13. **No audit logging** — Admin actions not logged
14. **No production health check** — `/api/health` doesn't verify DB connectivity

## 1. Overview

**Project:** Khushboo Collection — Indian occasion wear e-commerce storefront + admin studio  
**Stack:** React 18 (Vite) frontend + Express 4 backend + MongoDB (Mongoose) + Cloudinary storage + PayU payments  
**Architecture:** Monorepo (npm workspaces), server-side rendered static frontend served by Express in production