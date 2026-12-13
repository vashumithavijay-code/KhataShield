# KhataShield

**Tagline:** *Know Your Loan Before It Owns You.*

**Category:** FinTech / Financial Awareness / Loan Risk Analysis

KhataShield is a full-stack MERN (MongoDB Atlas, Express.js, React.js, Node.js) financial awareness platform built to help small shopkeepers, daily-wage earners, and vulnerable borrowers understand the true cost of borrowing, uncover hidden fees, and identify potentially unfavorable loan terms before or after taking credit.

---

## 1. Project Introduction

Informal credit is often quoted using small daily installments or flat monthly interest percentages that conceal triple-digit effective annual rates. KhataShield gives borrowers a structured ledger to record loans, calculate true borrowing costs (including simple and compound interest, daily/weekly/monthly equivalents, and effective annual rates), and receive an explainable, rule-based risk score out of 100.

> **Educational Disclaimer:** KhataShield provides rule-based financial awareness insights for educational and personal record-keeping purposes. Its risk scores are not legally certified credit ratings or formal lending assessments.

---

## 2. Problem Statement

Many small shopkeepers and daily-wage workers borrow from informal lenders without clear visibility into:
- The difference between a **nominal stated rate** (e.g., 5% per month) and the **effective annual rate (EAR)**.
- Upfront deductions, file fees, and additional charges that inflate real borrowing cost.
- Cash-flow strain caused by rigid daily or weekly collection schedules.
- Risks arising from verbal-only or unclear repayment agreements.

KhataShield turns complex loan math and hidden conditions into clear, actionable insights backed by real persistent records in MongoDB Atlas.

---

## 3. Core Features

- **Landing Page:** Explains the borrowing problem, three-step workflow, core capabilities, and illustrative risk example.
- **User Authentication & Isolation:** Registration, login, logout, `bcryptjs` password hashing, JWT authentication middleware, and strict per-user data isolation.
- **Overview Financial Dashboard:** Real-time MongoDB-backed KPIs (`Total Amount Borrowed`, `Outstanding Loan Balance`, `Total Interest`, `Active Loans`, `Financial Health Score`), 4 interactive Chart.js visualizations (`Loan Repayment Trends`, `Borrowed vs. Outstanding Amount`, `Loan Risk Distribution`, `Monthly Repayment Analysis`), high-risk alerts, upcoming repayment schedule estimates, and portfolio insights.
- **Loan CRUD & Ledger History:** Add, view, edit, delete, search, filter (status, risk level, frequency), sort, and paginate loan records.
- **Loan Interest Calculator:** Supports simple interest, compound interest, flat interest amounts, installment-inferred interest, daily/weekly/monthly equivalents, nominal vs. effective annual rate (EAR), and explicit calculation assumptions.
- **Rule-Based Risk Assessment Engine:** Scores loans `0–100` across 5 transparent factors (`Low`, `Moderate`, `High`, `Critical`) with score breakdowns, warnings, reasons, and recommendations.
- **Individual Loan Analysis:** Detailed breakdown charts, repayment equivalents, assumptions, and risk explanations per loan.
- **Responsive Dark-Navy FinTech UI:** Collapsible sidebar navigation and responsive desktop, tablet, and mobile layouts.

---

## 4. Technologies Used

- **Frontend:** React 18, Vite, React Router DOM, Axios, Chart.js (`react-chartjs-2`), Lucide React, CSS3 Design Tokens, Vitest, React Testing Library
- **Backend:** Node.js, Express.js, Mongoose, `bcryptjs`, `jsonwebtoken`, Helmet, CORS, `dotenv`, Jest, Supertest
- **Database:** MongoDB Atlas

---

## 5. Architecture

KhataShield uses a decoupled client-server REST architecture:
1. **React SPA (`client/`)** handles routing, JWT session context, form validation, and interactive Chart.js visualizations, communicating with the backend via Axios (`/api/*`).
2. **Express REST API (`server/`)** separates HTTP routing (`routes/`), request validation (`validators/`), controllers (`controllers/`), financial & risk engines (`services/`), JWT/error middleware (`middleware/`), and Mongoose schemas (`models/`).
3. **MongoDB Atlas** persists `User` and `Loan` documents with user-scoped queries (`{ user: req.user._id }`) and ownership checks (`403` on cross-user access).

---

## 6. Folder Structure

```text
KhataShield/
├── client/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   └── charts/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── tests/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── .env.example
│   ├── app.js
│   ├── jest.config.js
│   ├── package.json
│   └── server.js
├── screenshots/
├── .gitignore
└── README.md
```

---

## 7. MongoDB Configuration

1. Create a free MongoDB Atlas cluster and database user.
2. Allow your development IP (or `0.0.0.0/0` for testing) under **Network Access**.
3. Copy your SRV connection string (`mongodb+srv://...`) into `server/.env` as `MONGODB_URI`.
4. Verify connectivity safely (without printing any secrets) using:
   ```powershell
   cd server
   node scripts/verifyDb.js
   ```

---

## 8. Installation Instructions

```powershell
# 1. Install backend dependencies
cd server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
```

---

## 9. Environment Variables

Create `server/.env` from `server/.env.example` (never commit `.env` to Git):

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | Express server port | `5000` |
| `NODE_ENV` | Runtime environment (`development` / `production`) | `development` |
| `MONGODB_URI` | MongoDB Atlas connection string | `mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/khatashield` |
| `JWT_SECRET` | Secret key for signing JWT tokens (32+ chars in production) | `<long-random-secret>` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `CLIENT_URL` | Allowed CORS frontend origin(s), comma-separated | `http://localhost:5173` |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Auth rate-limiter window in milliseconds | `900000` |
| `AUTH_RATE_LIMIT_MAX` | Max login/register requests per window | `20` |
| `NOTIFICATION_CRON` | Cron schedule for reminder/overdue checks | `*/30 * * * *` |
| `NOTIFICATION_TZ` | IANA timezone for scheduled checks | `Asia/Kolkata` |
| `LOG_REQUESTS` | Enable safe HTTP access logs (`true`/`false`) | `true` |

### Production Deployment Checklist
- Set `NODE_ENV=production`.
- Use a cryptographically random `JWT_SECRET` of at least 32 characters (validated at startup by `server/config/env.js`).
- Set `CLIENT_URL` to your exact HTTPS frontend origin (never `*`).
- Ensure `.env` files are excluded from Git (already configured in `.gitignore`).
- Serve both frontend and backend over HTTPS with MongoDB Atlas network access restricted appropriately.

Optional frontend environment file (`client/.env` from `client/.env.example`):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000/api` |

---

## 10. How to Run the Backend

```powershell
cd server
npm run dev
```
The API starts on `http://localhost:5000` (health check: `GET /api/health`).

---

## 11. How to Run the Frontend

```powershell
cd client
npm run dev
```
The Vite development server starts on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

---

## 12. Security Architecture & API Authentication

### Security Features Implemented
- **Password Hashing:** `bcryptjs` with per-user salt (`password` excluded from default Mongoose queries via `select: false`).
- **JWT Authentication (`HS256`):** Tokens signed and verified explicitly with `algorithms: ['HS256']`, ObjectId payload validation, and expiry enforcement.
- **Brute-Force Protection:** Fixed-window rate limiting (`429 Too Many Requests` + `RateLimit-*` headers) on `POST /api/auth/register` and `POST /api/auth/login`.
- **HTTP & CORS Hardening:** `helmet` security headers, `x-powered-by` disabled, explicit `CLIENT_URL` origin allowlist, and `256kb` JSON/urlencoded body limits.
- **NoSQL Injection & XSS/Formula Neutralization:** `sanitizeInputs` recursively strips `$` operators, dotted keys, and prototype-pollution keys (`__proto__`, `constructor`, `prototype`); Excel exports escape formula prefixes (`=`, `+`, `-`, `@`).
- **Strict Data Isolation:** All loan, repayment, analysis, financial health, analytics, notification, and report endpoints enforce `protect` JWT middleware and verify document ownership (`403` on cross-user access).
- **Safe Logging & Error Handling:** Request logs omit bodies, tokens, and financial amounts; production error responses hide stack traces and internal `500` details.

### API Authentication Requirements
Every endpoint outside `/api/health`, `/api/auth/register`, `/api/auth/login`, and `/api/auth/logout` requires:
```text
Authorization: Bearer <your_jwt_token>
```

## 13. API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a user (`name`, `email`, `password`, optional `businessOrOccupation`). Returns `201` + JWT.
- `POST /api/auth/login` — Authenticate with `email` & `password`. Returns `200` + JWT.
- `GET /api/auth/me` *(Protected)* — Returns the logged-in user's profile.
- `POST /api/auth/logout` — Stateless logout acknowledgement.

### Loans (`/api/loans`, all Protected via `Authorization: Bearer <token>`)
- `POST /api/loans` — Create a new loan record with live calculation & risk assessment.
- `GET /api/loans` — List authenticated user's loans (`search`, `status`, `riskCategory`, `frequency`, `method`, `sortBy`, `order`, `page`, `limit`).
- `GET /api/loans/:id` — Retrieve a single owned loan (`403` if owned by another user).
- `PUT /api/loans/:id` — Update an owned loan and recalculate metrics.
- `DELETE /api/loans/:id` — Delete an owned loan.

### Analysis (`/api/analysis`, all Protected)
- `GET /api/analysis/dashboard` — Aggregated real MongoDB summary metrics, risk/status distributions, repayment totals, and recent loans.
- `GET /api/analysis/loan/:id` — Full cost breakdown, assumptions, risk assessment, repayment progress summary, and installment schedule for a single owned loan.
- `POST /api/analysis/calculate` — Preview loan calculation and risk score without persisting to MongoDB.

### Repayments (`/api/loans/:loanId/repayments` & `/api/repayments`, all Protected)
- `POST /api/loans/:loanId/repayments` — Record a full or partial repayment (`amount`, `paymentDate`, `paymentMethod`, optional `transactionReference`, `notes`) with overpayment and concurrency protection.
- `GET /api/loans/:loanId/repayments` — Retrieve a loan's repayment history, outstanding balance breakdown, and installment schedule.
- `GET /api/repayments` — Retrieve portfolio repayment overview, monthly payment trends, paid vs. outstanding breakdown, and filterable payment history.
- `DELETE /api/repayments/:id` — Delete a repayment record and atomically recalculate the loan's remaining balance and status.

---

### Financial Health & Debt-Free Planner (`/api/financial-health`, all Protected)
- `GET /api/financial-health/overview` — Returns Debt Overview, DTI Analysis, explainable Financial Health Score (`0–100`), recommendations, and baseline Debt-Free projection.
- `GET /api/financial-health/score` — Returns Financial Health Score and Debt-to-Income analysis.
- `PUT /api/financial-health/profile` — Validates and saves `monthlyIncome`, `monthlyExpenses`, `savingsGoal`, and `extraDebtBudget`.
- `GET /api/financial-health/recommendations` — Returns data-grounded financial recommendations.
- `POST /api/financial-health/debt-plan` — Simulates Debt Avalanche vs. Debt Snowball payoff timelines without mutating MongoDB loan records.

### Analytics & Loan Intelligence (`/api/analytics`, all Protected)
- `GET /api/analytics/overview?range=all` — Range-filtered summary metrics (`30d`, `3m`, `6m`, `12m`, `all`) and 6 chart datasets.
- `GET /api/analytics/borrowing-trends?range=all` — Chronological monthly borrowing volume.
- `GET /api/analytics/repayment-trends?range=all` — Chronological monthly recorded repayment totals.
- `GET /api/analytics/loan-comparison?range=all` — Loan-by-loan normalized comparison and intelligence highlights.
- `GET /api/analytics/forecast?extraMonthlyBudget=1000` — Non-mutating deterministic forecast comparing current path vs. extra monthly payments.
- `GET /api/analytics/insights` — Rule-based portfolio insights grounded in actual MongoDB records.

### Notifications & Smart Alerts (`/api/notifications`, all Protected)
- `GET /api/notifications` — List user notifications (`filter=all|unread|read`, `category`, `priority`, `page`, `limit`).
- `GET /api/notifications/unread-count` — Get unread notification count for the header bell.
- `POST /api/notifications/sync` — Evaluate schedules, overdue installments, and health changes on demand.
- `PATCH /api/notifications/:id/read` — Mark a single notification as read.
- `PATCH /api/notifications/read-all` — Mark all unread notifications as read.
- `DELETE /api/notifications/:id` — Delete a single notification.
- `DELETE /api/notifications/read` — Clear all read notifications.
- `GET /api/notifications/preferences` & `PUT /api/notifications/preferences` — Read and update notification category toggles.

#### Scheduled Notifications & Downtime Behavior
- On server startup (`server.js`), `startNotificationScheduler()` runs a catch-up sweep and schedules periodic checks using `node-cron` (default `*/30 * * * *`, configurable via `NOTIFICATION_CRON` and `NOTIFICATION_TZ`).
- **When the backend is stopped:** Background cron sweeps pause while the Node process is offline—no notifications are sent or created during downtime. Once the server restarts, the startup catch-up sweep (plus `POST /api/notifications/sync` via "Check Alerts") evaluates current schedules and generates any newly due or overdue alerts without creating duplicates (`dedupeKey` unique index).

### PDF & Excel Financial Reports (`/api/reports`, all Protected)
- `GET /api/reports/loans/:loanId/pdf` — Download an individual Loan Statement PDF with schedule & payment history.
- `GET /api/reports/repayments/pdf?range=all&loanId=` — Download a paginated Repayment History PDF.
- `GET /api/reports/financial-health/pdf` — Download a Financial Health Report PDF with score, DTI, debt-free estimate, and disclaimer.
- `GET /api/reports/analytics/pdf?range=all` — Download an Analytics Report PDF with native vector charts, comparisons, and insights.
- `GET /api/reports/complete/pdf?range=all` — Download a Complete Financial Report PDF.
- `GET /api/reports/complete/excel?range=all` — Download a formatted 4-sheet `.xlsx` workbook (`Loan Summary`, `Repayment History`, `Installment Schedule`, `Financial Overview`) with formula-injection protection.
- `GET /api/reports/history` & `DELETE /api/reports/history/:id` — Manage lightweight report generation metadata.

## 13. Screenshots

Place captured screenshots inside the `screenshots/` directory and update links below before final submission:

- `screenshots/01-landing-page.png` — Landing Page
- `screenshots/02-dashboard.png` — Financial Overview Dashboard
- `screenshots/03-loan-analysis.png` — Individual Loan Analysis & Risk Breakdown
- `screenshots/04-calculator.png` — Interest & Risk Calculator

---

## 15. Testing & Security Audit Instructions

### Backend Tests (Jest + Supertest, including Security Suite)
```powershell
cd server
npm test
```
Includes dedicated security tests in `server/tests/security.test.js` covering missing/invalid/expired JWTs, cross-user `403` isolation across loans/repayments/notifications/reports, NoSQL operator injection prevention, rate limiting (`429`), and safe error responses.

### Dependency Audit (Non-Destructive)
```powershell
cd server
npm audit --omit=dev

cd ../client
npm audit --omit=dev
```
*(Avoid `npm audit fix --force` so major breaking upgrades are not applied blindly.)*
Covers health check, registration, duplicate email rejection, login, JWT protection, Loan CRUD, cross-user `403` isolation, dashboard/loan analysis APIs, interest calculator math, and risk assessment rules.

### Frontend Tests (Vitest) & Production Build Check
```powershell
cd client
npm test
npm run build
```

---

## 15. Known Limitations

- Sidebar module **Settings** (`Soon`) remains a prepared preview route.
- Notifications are in-app only (no external SMS/email provider integration).
- Installment schedules allocate actual recorded repayments chronologically (FIFO) against equal scheduled installments; custom irregular step-up schedules are not yet supported.
- Financial Health Score and loan risk scoring are educational awareness indicators based on deterministic rules and user-reported income, not formal credit bureau ratings.

---

## 16. Future Enhancements

- Installment payment ledger with partial-payment and receipt uploads.
- Multi-loan debt payoff planner (avalanche vs. snowball strategies).
- Exportable PDF/CSV borrowing cost & risk reports.
- Configurable due-date alerts and multi-language regional support (Hindi, Tamil, Telugu, Marathi, etc.).

---

## Code0 AI Development Experience (Template)

> *Complete the entries below with your actual Code0-assisted development activities before final submission.*

### Activity 1: `[Insert Development Task]`
- **Development Task:** _Describe the specific module, bug fix, or feature you worked on._
- **How Code0 Assisted:** _Explain how you used Code0 (e.g., architecture review, code generation, debugging, refactoring)._
- **What I Independently Verified:** _List the files inspected, tests run, or manual checks performed to validate correctness._
- **Final Outcome:** _Summarize the verified result._

### Activity 2: `[Insert Development Task]`
- **Development Task:** _Describe the task._
- **How Code0 Assisted:** _Explain Code0's assistance._
- **What I Independently Verified:** _List independent verification steps._
- **Final Outcome:** _Summarize the outcome._

### Activity 3: `[Insert Development Task]`
- **Development Task:** _Describe the task._
- **How Code0 Assisted:** _Explain Code0's assistance._
- **What I Independently Verified:** _List independent verification steps._
- **Final Outcome:** _Summarize the outcome._
