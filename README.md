# 🍕 PizzaHub — Pizza Ordering & Delivery Platform

> A full-stack, role-based pizza ordering and delivery platform where customers discover local pizza shops, vendors manage their menus and orders, and admins oversee the entire platform.

---

## 🌐 Live Links

| Resource | URL |
|---|---|
| 🌐 Live Site | https://pizzahub-web-app.vercel.app |
| 🔗 Server API | https://pizzahub-express-api.vercel.app |
| 📁 Client Repository | https://github.com/asad4405/pizzahub |
| 📁 Server Repository | https://github.com/asad4405/pizzahub-server |

---

## 📖 Project Description

PizzaHub is a modern, full-stack pizza ordering and delivery web application built with **Next.js 16** and **Express.js**. It supports three distinct user roles — **Customer**, **Vendor**, and **Admin** — each with their own dashboard and feature set.

- **Customers** browse the menu, place orders with a delivery date and address, and track their order status.
- **Vendors** (restaurant owners) create a restaurant profile, manage menu items, handle incoming orders, and optionally upgrade to a **Premium subscription** via Stripe for unlimited menu publishing and homepage featured placement.
- **Admins** manage platform users, review and approve menu items, and monitor all transactions.

Authentication is handled entirely through **Better Auth** with JWT tokens, supporting both email/password login and **Google OAuth**.

---

## ✨ Key Features

### 👤 Customer
- Browse, search, and filter menu items (by category, location, price)
- View detailed item information
- Place orders with a custom delivery date and address
- Track real-time order status (Pending → Accepted/Rejected → Delivered)
- Cancel pending orders from the Customer Dashboard

### 🍽️ Vendor
- Create and manage a restaurant profile
- Add, update, and delete menu items (images via ImgBB)
- **Free Plan**: up to 3 active menu items
- **Premium Plan** (\$19.99 one-time, via Stripe): unlimited active items, homepage featured placement, and a "Premium" badge
- View and manage incoming customer orders (accept or reject)
- Subscription management dashboard

### 🛡️ Admin
- View and manage all registered users (vendors and customers)
- Approve, reject, or manage published menu items
- View all platform transactions
- Admin accounts are created securely — not via public registration

### 🔐 General / Security
- Better Auth with JWT plugin for token-based authentication
- Server-side role verification on all protected API routes
- Role-based access control — users cannot access another role's dashboard
- Blocked users cannot access protected platform features
- Stripe Checkout and Webhook for verified premium activation
- Google OAuth sign-in support
- Fully responsive design with professional UI/UX
- Framer Motion animations on the homepage

---

## 🛠️ Technology Stack

### Frontend (Client)

| Package | Purpose |
|---|---|
| `next` | React framework (App Router, Turbopack) |
| `react` | UI library |
| `typescript` | Type safety |
| `better-auth` | Authentication (JWT plugin, jwtClient) |
| `@better-auth/mongo-adapter` | MongoDB adapter for Better Auth |
| `tailwindcss` | Utility-first CSS framework |
| `@radix-ui/react-slot` | Headless UI primitives (ShadCN base) |
| `lucide-react` | Icon library |
| `sonner` | Toast notifications |
| `stripe` | Stripe Node.js SDK |
| `@stripe/stripe-js` | Stripe.js client |
| `mongodb` | MongoDB driver |
| `jose` | JWT creation and verification |
| `next-themes` | Dark/light theme support |
| `class-variance-authority` | Variant-based class names |
| `framer-motion` | Animations |

### Backend (Server)

| Package | Purpose |
|---|---|
| `express` | Web server framework |
| `mongodb` | MongoDB driver |
| `jose` | JWT verification via JWKS |
| `stripe` | Stripe payment & webhook handling |
| `cors` | Cross-Origin Resource Sharing |
| `dotenv` | Environment variable management |

---

## ⚙️ Installation

### Prerequisites
- Node.js 18+
- MongoDB database (Atlas or local)
- Stripe account
- Google OAuth credentials
- ImgBB API key

### Clone & Install

```bash
# Client
git clone https://github.com/asad4405/pizzahub
cd pizzahub
npm install

# Server
git clone https://github.com/asad4405/pizzahub-server
cd pizzahub-server
npm install
```

---

## 🔐 Environment Variables

### Client `.env.local`

```
NEXT_PUBLIC_API_URL
NEXT_PUBLIC_APP_URL
BETTER_AUTH_SECRET
BETTER_AUTH_URL
MONGODB_URL
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
STRIPE_SECRET_KEY
```

### Server `.env`

```
PORT
MONGODB_URL
CLIENT_URL
STRIPE_SECRET_KEY
STRIPE_WEBHOOK_SECRET
```

---

## 🚀 How to Run Locally

### Start the Client

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Start the Server

```bash
npm run dev
```

The API server runs on the port defined in your `.env` (default: `http://localhost:5000`).

---

## 🔑 Admin Credentials

Admin accounts are **not** created through public registration for security reasons.  
Admin credentials for the live site are provided separately.

---

## 📋 Implementation Notes

### Authentication
- **Better Auth** handles all auth flows: email/password, Google OAuth, and JWT session tokens.
- The Express API uses `createRemoteJWKSet` from `jose` to verify Better Auth JWTs via the client's `/api/auth/jwks` endpoint.
- All protected routes use a `verifyToken` middleware; role-based middleware ensures `403` for unauthorized role access.

### Subscription & Payments
- Stripe Hosted Checkout is used for the Premium plan purchase.
- After a successful Stripe session, the subscription page verifies the session directly via the Stripe SDK and updates the vendor's plan in MongoDB.
- Stripe Webhooks provide an additional verification layer in production.

### Menu & Search
- Menu items support query parameters: `?search=`, `?category=`, `?location=`, `?sort=price_asc|price_desc`
- Only **approved** and **active** items are shown publicly on the homepage and Browse Menu page.
