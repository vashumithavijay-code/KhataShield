# KhataShield

**Tagline:** *Know Your Loan Before It Owns You.*

**Category:** FinTech / Financial Awareness / Loan Risk Analysis

**Live Application:** https://khata-shield.vercel.app  
**GitHub Repository:** https://github.com/vashumithavijay-code/KhataShield  
**Backend Health Check:** https://khata-shield-api.onrender.com/api/health

KhataShield is a full-stack MERN (MongoDB Atlas, Express.js, React.js, Node.js) financial awareness platform designed to help small shopkeepers, daily-wage earners, and vulnerable borrowers understand the true cost of borrowing, uncover hidden charges, manage repayments, and identify potentially unfavorable loan terms.

---

## 1. Project Introduction

Informal credit is often quoted using small daily installments or flat monthly interest percentages that conceal the actual cost of borrowing.

KhataShield provides borrowers with a structured financial ledger to record loans, track repayments, calculate borrowing costs, and understand their financial position.

The platform supports simple and compound interest calculations, installment-based interest estimation, daily/weekly/monthly repayment equivalents, and effective annual rate (EAR) calculations.

It also provides an explainable, rule-based loan risk score out of 100 to help users identify potentially risky borrowing conditions.

> **Educational Disclaimer:** KhataShield provides financial awareness insights for educational and personal record-keeping purposes. Its risk scores are not legally certified credit ratings, formal credit bureau scores, or professional lending assessments.

---

## 2. Problem Statement

Many small shopkeepers and daily-wage workers borrow money from informal lenders without having clear visibility into:

- The difference between a nominal stated interest rate and the effective annual rate (EAR).
- Hidden charges, upfront deductions, and additional fees.
- Financial pressure caused by rigid daily or weekly repayment schedules.
- The actual outstanding balance after partial repayments.
- Risks arising from unclear or verbal repayment agreements.

KhataShield addresses these challenges by converting loan information into understandable calculations, repayment records, financial insights, and risk indicators backed by persistent MongoDB Atlas storage.

---

## 3. Core Features

### 3.1 User Authentication and Security

- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected routes and user-specific data access.
- Cross-user resource access prevention.

### 3.2 Financial Dashboard

- Total amount borrowed.
- Outstanding loan balance.
- Total interest.
- Active loans.
- Financial Health Score.
- Interactive Chart.js visualizations.
- Loan repayment trends.
- Borrowed versus outstanding amount.
- Loan risk distribution.
- Monthly repayment analysis.
- High-risk alerts and upcoming repayment information.

### 3.3 Loan Management

- Create, view, edit, and delete loan records.
- Search and filter loans.
- Filter by status, risk category, and repayment frequency.
- Sort and paginate loan records.
- Individual loan details and analysis.

### 3.4 Loan Interest Calculator

- Simple interest calculation.
- Compound interest calculation.
- Flat interest calculation.
- Installment-inferred interest calculation.
- Daily, weekly, and monthly repayment equivalents.
- Nominal versus effective annual rate calculations.
- Additional borrowing charges in borrowing-cost calculations.
- Explicit calculation assumptions.

### 3.5 Loan Risk Assessment

- Explainable rule-based risk assessment.
- Risk score from 0–100.
- Four risk categories: Low, Moderate, High, and Critical.
- Risk breakdown across five factors.
- Warnings, explanations, and recommendations.

### 3.6 Repayment Management

- Record full and partial repayments.
- Maintain repayment history.
- Track paid amount and outstanding balance.
- Calculate repayment progress.
- Track payment date and payment method.
- Optional transaction reference and notes.
- Prevent duplicate transaction references.
- Prevent overpayments.
- Update loan completion status after full repayment.

### 3.7 Financial Health and Debt-Free Planning

- Financial Health Score.
- Debt-to-Income (DTI) analysis.
- Monthly income and expense profile.
- Outstanding debt overview.
- Financial recommendations.
- Debt Avalanche and Debt Snowball strategies.
- Estimated debt-free timelines.
- Non-mutating debt payoff simulations.

### 3.8 Analytics and Forecasting

- Date-range-based analytics.
- Borrowing trends.
- Repayment trends.
- Loan comparison.
- Financial insights.
- Deterministic repayment forecasts.
- Comparison of current repayment plans against additional monthly payments.

### 3.9 Notifications and Smart Alerts

- In-app notifications.
- Upcoming repayment alerts.
- Overdue repayment alerts.
- Notification priority and categories.
- Read and unread notification management.
- Notification preferences.
- Duplicate notification prevention.
- Scheduled background checks.

### 3.10 PDF and Excel Reports

- Individual loan statement PDF.
- Repayment history PDF.
- Financial health PDF.
- Analytics PDF.
- Complete financial report PDF.
- Four-sheet Excel financial workbook.
- Report history management.
- Spreadsheet formula-injection protection.

### 3.11 Responsive User Interface

- Dark navy and teal FinTech design.
- Responsive desktop, tablet, and mobile layouts.
- Collapsible sidebar navigation.
- Interactive charts and financial summaries.
- Consistent interface components.

---

## 4. Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router DOM |
| UI and Styling | HTML5, CSS3, CSS Design Tokens, Lucide React |
| API Communication | Axios |
| Data Visualization | Chart.js, react-chartjs-2 |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| Security | Helmet, CORS, express-rate-limit, input sanitization |
| Scheduling | node-cron |
| Reports | PDF and Excel generation libraries |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Deployment | Vercel, Render, MongoDB Atlas |
| AI Development Assistant | Code0 VS Code Extension |

---

## 5. System Architecture

KhataShield follows a decoupled client-server REST API architecture.

### Frontend – React

The React single-page application handles:

- User interface and navigation.
- Authentication context and protected pages.
- Form handling and validation.
- Financial dashboards and charts.
- API communication through Axios.
- Displaying loan analysis, repayments, notifications, and reports.

### Backend – Node.js and Express

The backend handles:

- REST API routing.
- Authentication and authorization.
- Request validation and sanitization.
- Loan and repayment operations.
- Financial calculations.
- Risk assessment.
- Analytics and forecasting.
- Notification processing.
- PDF and Excel report generation.

### Database – MongoDB Atlas

MongoDB Atlas stores application records using Mongoose models.

User-specific records are associated with authenticated users. Protected operations use ownership checks to prevent users from accessing another user's financial information.

### Application Flow

```text
                  USER
                    |
                    v
             REACT FRONTEND
                    |
                    v
             AXIOS API REQUEST
                    |
                    v
             EXPRESS REST API
                    |
                    v
               MIDDLEWARE
                    |
                    v
                 ROUTES
                    |
                    v
               VALIDATION
                    |
                    v
              CONTROLLERS
                    |
                    v
                SERVICES
                    |
                    v
             MONGOOSE MODELS
                    |
                    v
              MONGODB ATLAS
                    |
                    v
             JSON API RESPONSE
                    |
                    v
             REACT FRONTEND
                    |
                    v
               USER INTERFACE
```

---

## 6. Folder Structure

```text
KhataShield/
│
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
│   │
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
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
│
├── screenshots/
│   ├── 01-landing-page.png
│   ├── 02-dashboard.png
│   ├── 03-loan-analysis.png
│   └── 04-repayments.png
│
├── .gitignore
└── README.md
```

---

## 7. Database Configuration

KhataShield uses MongoDB Atlas as its cloud database.

### Main Database Models

| Model | Purpose |
|---|---|
| User | Stores user account and financial profile information |
| Loan | Stores individual loan records and borrowing details |
| Repayment | Stores full and partial repayment transactions |
| Notification | Stores user-specific notifications and preferences |
| ReportHistory | Stores report generation metadata |

### Database Relationships

- A user can have multiple loan records.
- A loan can have multiple repayment records.
- Repayment records are associated with the relevant user and loan.
- Notifications belong to individual users.
- Report history is maintained separately for each user.

### MongoDB Setup

1. Create a MongoDB Atlas account.
2. Create a cluster and database user.
3. Configure Network Access for your development environment.
4. Copy the MongoDB connection string.
5. Add it to `server/.env` as `MONGODB_URI`.

Example connection string:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/khatashield
```

Never publish your actual database credentials.

---

## 8. Installation Instructions

### Prerequisites

Install the following:

- Node.js and npm.
- MongoDB Atlas account.
- Git.
- Visual Studio Code or another code editor.

### Clone the Repository

```bash
git clone https://github.com/vashumithavijay-code/KhataShield.git

cd KhataShield
```

### Install Backend Dependencies

```bash
cd server
npm install
```

### Install Frontend Dependencies

Open another terminal in the project root:

```bash
cd client
npm install
```

---

## 9. Environment Variables

Create a `.env` file inside the `server/` directory using `server/.env.example` as a reference.

### Backend Environment Variables

| Variable | Description | Example |
|---|---|---|
| PORT | Express server port | 5000 |
| NODE_ENV | Application environment | development |
| MONGODB_URI | MongoDB Atlas connection string | Your MongoDB URI |
| JWT_SECRET | Secret used to sign JWT tokens | Long random secret |
| JWT_EXPIRES_IN | JWT expiration duration | 7d |
| CLIENT_URL | Allowed frontend origin | http://localhost:5173 |
| AUTH_RATE_LIMIT_WINDOW_MS | Authentication rate-limit window | 900000 |
| AUTH_RATE_LIMIT_MAX | Maximum authentication requests | 20 |
| NOTIFICATION_CRON | Notification scheduler interval | */30 * * * * |
| NOTIFICATION_TZ | Notification timezone | Asia/Kolkata |
| LOG_REQUESTS | Enable safe request logging | true |

Example:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=20
NOTIFICATION_CRON=*/30 * * * *
NOTIFICATION_TZ=Asia/Kolkata
LOG_REQUESTS=true
```

### Frontend Environment Variables

Create `client/.env` from `client/.env.example` if required.

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Production Configuration

For deployment:

- Set `NODE_ENV=production`.
- Use a strong, randomly generated JWT secret.
- Configure the exact HTTPS frontend origin in `CLIENT_URL`.
- Keep `.env` files out of Git.
- Use HTTPS for frontend and backend communication.
- Restrict MongoDB Atlas network access appropriately.

**Important:** Never upload `.env` files, passwords, JWT secrets, or database credentials to GitHub.

---

## 10. Running the Backend

Open a terminal in the project directory.

```bash
cd server
npm run dev
```

The backend runs locally at:

```text
http://localhost:5000
```

Health check:

```text
GET http://localhost:5000/api/health
```

---

## 11. Running the Frontend

Open another terminal.

```bash
cd client
npm run dev
```

The frontend runs locally at:

```text
http://localhost:5173
```

During local development, Vite proxies `/api` requests to the backend.

---

## 12. Security Architecture

KhataShield implements several application security measures.

### Password Security

- Passwords are hashed using bcryptjs.
- Password fields are excluded from default Mongoose query results.
- Passwords are not returned in normal user profile responses.

### JWT Authentication

- JWT-based authentication.
- Explicit HS256 algorithm verification.
- Token expiration enforcement.
- ObjectId validation for authenticated user identity.
- Protected API routes.

### Authorization and Data Isolation

- User-specific database queries.
- Ownership checks before accessing protected resources.
- Cross-user access attempts are rejected.
- Protected loan, repayment, notification, and report operations.

### Input Validation and Sanitization

- Request validation.
- MongoDB operator sanitization.
- Protection against prototype-pollution keys.
- Validation of repayment amounts and financial profile inputs.
- Spreadsheet formula-injection protection.

### HTTP Security

- Helmet security headers.
- `x-powered-by` disabled.
- Explicit CORS origin allowlist.
- Authentication rate limiting.
- JSON and URL-encoded request body limits.

### Error Handling

- Centralized error handling.
- Safe production error responses.
- No internal stack traces in normal production error responses.
- Safe request logging without logging sensitive request bodies or tokens.

### Known Security Considerations

- JWT authentication is stateless; logout does not provide server-side token revocation.
- Access tokens stored in browser localStorage require careful protection against cross-site scripting.
- Authentication rate limiting is applied to login and registration endpoints; broader API rate limiting could be considered as a future improvement.

---

## 13. API Documentation

Protected endpoints require the following authorization header:

```http
Authorization: Bearer <your_jwt_token>
```

### 13.1 Authentication API

Base route: `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a new user |
| POST | `/login` | Authenticate a user |
| GET | `/me` | Retrieve authenticated user profile |
| POST | `/logout` | Logout acknowledgement |

### 13.2 Loan Management API

Base route: `/api/loans`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a loan |
| GET | `/` | Retrieve user's loans |
| GET | `/:id` | Retrieve an individual loan |
| PUT | `/:id` | Update a loan |
| DELETE | `/:id` | Delete a loan |

Supported listing parameters include search, status, risk category, repayment frequency, sorting, page, and limit.

### 13.3 Loan Analysis API

Base route: `/api/analysis`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Retrieve dashboard analytics |
| GET | `/loan/:id` | Retrieve individual loan analysis |
| POST | `/calculate` | Preview loan calculations |

### 13.4 Repayment API

Base routes: `/api/loans/:loanId/repayments` and `/api/repayments`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/loans/:loanId/repayments` | Record a repayment |
| GET | `/api/loans/:loanId/repayments` | Retrieve loan repayment history |
| GET | `/api/repayments` | Retrieve repayment overview |
| DELETE | `/api/repayments/:id` | Delete a repayment record |

### 13.5 Financial Health API

Base route: `/api/financial-health`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/overview` | Financial overview |
| GET | `/score` | Financial Health Score |
| PUT | `/profile` | Update financial profile |
| GET | `/recommendations` | Retrieve financial recommendations |
| POST | `/debt-plan` | Simulate debt payoff strategies |

### 13.6 Analytics API

Base route: `/api/analytics`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/overview` | Analytics summary |
| GET | `/borrowing-trends` | Borrowing trends |
| GET | `/repayment-trends` | Repayment trends |
| GET | `/loan-comparison` | Compare loans |
| GET | `/forecast` | Financial forecast |
| GET | `/insights` | Portfolio insights |

Supported date ranges include `30d`, `3m`, `6m`, `12m`, and `all`, depending on the endpoint.

### 13.7 Notifications API

Base route: `/api/notifications`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Retrieve notifications |
| GET | `/unread-count` | Retrieve unread count |
| POST | `/sync` | Synchronize notification candidates |
| PATCH | `/:id/read` | Mark a notification as read |
| PATCH | `/read-all` | Mark all notifications as read |
| DELETE | `/:id` | Delete a notification |
| DELETE | `/read` | Clear read notifications |
| GET | `/preferences` | Retrieve notification preferences |
| PUT | `/preferences` | Update notification preferences |

### 13.8 PDF and Excel Reports API

Base route: `/api/reports`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/loans/:loanId/pdf` | Individual loan statement |
| GET | `/repayments/pdf` | Repayment history PDF |
| GET | `/financial-health/pdf` | Financial health report |
| GET | `/analytics/pdf` | Analytics report |
| GET | `/complete/pdf` | Complete financial PDF |
| GET | `/complete/excel` | Complete Excel workbook |
| GET | `/history` | Retrieve report history |
| DELETE | `/history/:id` | Delete report history entry |

---

## 14. Screenshots

### 1. Landing Page

![KhataShield Landing Page](screenshots/01-landing-page.png)

### 2. Financial Dashboard

![KhataShield Financial Dashboard](screenshots/02-dashboard.png)

### 3. Loan Analysis

![KhataShield Loan Analysis](screenshots/03-loan-analysis.png)

### 4. Repayment Management

![KhataShield Repayment Management](screenshots/04-repayments.png)

---

## 15. Testing and Quality Assurance

KhataShield has backend and frontend automated test suites.

### 15.1 Backend Testing

**Frameworks:** Jest and Supertest

**Test directory:** `server/tests/`

The backend contains nine test files covering authentication, loan management, repayments, analytics, financial calculations, financial health, notifications, reports, and security.

| Test File | Main Coverage |
|---|---|
| `auth.test.js` | Registration, login, JWT authentication, duplicate email, password validation |
| `loans.test.js` | Loan CRUD, search, pagination, analysis endpoints, user isolation |
| `repayments.test.js` | Repayment calculations, partial/full payments, overpayment, duplicate references |
| `analytics.test.js` | Analytics calculations, trends, forecasts, insights |
| `calculatorAndRisk.test.js` | Interest calculations, EAR, risk scoring and recommendations |
| `financialHealth.test.js` | DTI, financial health scoring, avalanche and snowball planning |
| `notifications.test.js` | Notification generation, preferences, read/unread operations, duplicate prevention |
| `reports.test.js` | PDF and Excel generation, formula-injection protection, report history |
| `security.test.js` | JWT rejection, NoSQL injection, rate limiting, Helmet headers, safe errors |

**Backend test results:**

- 9 test suites passed.
- 76 tests passed.

Run backend tests:

```bash
cd server
npm test
```

**Database note:** The backend tests connect to MongoDB Atlas using the configured environment variables. A dedicated test database is recommended to prevent test data from mixing with real application data.

### 15.2 Frontend Testing

**Frameworks:** Vitest, React Testing Library, and jsdom

**Test directory:** `client/src/tests/`

| Test File | Main Coverage |
|---|---|
| `formatters.test.js` | Currency, percentage, frequency, and risk formatting |
| `dashboardInsights.test.js` | Dashboard calculations, outstanding balance, alerts, and insights |
| `analytics.test.jsx` | Analytics rendering, chart data, filters, and error states |
| `repayments.test.jsx` | Repayment form validation and partial payment submission |
| `reports.test.jsx` | Report page, PDF/Excel downloads, and error states |
| `financialHealth.test.jsx` | Financial health page, validation, and debt payoff strategies |
| `notifications.test.jsx` | Notification bell, unread count, preferences, and notification actions |

**Frontend test results:**

- 7 test files passed.
- 16 tests passed.

Run frontend tests:

```bash
cd client
npm test
```

### 15.3 Production Build

The frontend production build was successfully verified.

Run:

```bash
cd client
npm run build
```

Vite generates the production frontend files in the `client/dist/` directory.

The backend uses Node.js directly and does not require a separate compilation step.

### 15.4 Dependency Security Audit

Dependency audit command:

```bash
cd server
npm audit --omit=dev
```

The production dependency audit identified five moderate vulnerabilities in a legacy `glob` dependency chain associated with ExcelJS/archiver-utils.

No high or critical production dependency findings were identified in that audit.

These findings should be reviewed when updating the affected dependencies. Avoid applying force-based upgrades without checking compatibility.

---

## 16. Known Limitations

- The Settings sidebar module is currently a prepared preview route.
- Notifications are in-app only; external SMS and email provider integrations are not implemented.
- Installment schedules allocate recorded repayments chronologically (FIFO).
- Custom irregular step-up repayment schedules are not currently supported.
- Financial Health and loan risk scores are educational indicators based on deterministic rules and user-provided financial information.
- JWT logout is stateless and does not provide server-side token revocation.
- Automated concurrency and token-expiration edge-case testing can be expanded.
- Backend tests currently depend on MongoDB Atlas connectivity rather than an isolated in-memory database.

---

## 17. Future Enhancements

Potential improvements include:

- SMS, email, and WhatsApp repayment reminders.
- Regional language support, including Tamil, Hindi, Telugu, and Marathi.
- Loan document and repayment receipt uploads.
- Custom repayment schedules for irregular income.
- Enhanced account session management and token revocation.
- More comprehensive concurrency and performance testing.
- Dedicated test database configuration.
- Automated CI/CD testing and deployment workflows.
- Additional accessibility and usability improvements.

---

## 18. Code0 AI Development Experience

Code0 was used through the Visual Studio Code extension as an AI-assisted code review and project analysis tool.

After completing the core KhataShield implementation, I used Code0 to review the existing codebase, understand the architecture, examine backend and database implementation, assess security practices, and evaluate automated testing.

The five activities below were conducted as read-only reviews. Code0 was used to explain and inspect existing implementation rather than to claim that it generated the project's features.

### Activity 1: MERN Architecture Analysis

**Development Task:**  
Understand the overall architecture and communication flow of the completed KhataShield MERN application.

**How Code0 Assisted:**

- Reviewed the React frontend and Express backend structure.
- Explained the communication between React, Axios, Express, and MongoDB Atlas.
- Identified the responsibilities of routes, controllers, middleware, services, and models.
- Explained JWT authentication and user-specific data relationships.

**What I Independently Verified:**

- Inspected the project folder structure in Visual Studio Code.
- Reviewed the frontend and backend configuration files.
- Compared the architectural explanation with the actual project implementation.

**Final Outcome:**  
Developed a clearer understanding of the application's MERN architecture, request flow, and module responsibilities.

### Activity 2: Backend API Review

**Development Task:**  
Review the existing backend API implementation and understand its request-handling process.

**How Code0 Assisted:**

- Analysed backend routes, controllers, middleware, and models.
- Explained authentication and authorization middleware.
- Reviewed loan CRUD and repayment API workflows.
- Identified potential improvements in validation, error handling, and API organization.

**What I Independently Verified:**

- Inspected the actual backend source files.
- Reviewed route and controller responsibilities.
- Compared Code0's observations with the existing API implementation and test coverage.

**Final Outcome:**  
Improved my understanding of REST API design, middleware execution, protected routes, and backend request handling.

### Activity 3: MongoDB Database Review

**Development Task:**  
Understand the database schema, model relationships, and data management approach.

**How Code0 Assisted:**

- Reviewed the User, Loan, Repayment, Notification, and ReportHistory models.
- Explained schema validation, references, and timestamps.
- Analysed user-specific data ownership.
- Identified potential database performance and consistency improvements.

**What I Independently Verified:**

- Inspected the existing Mongoose model files.
- Checked model references and validation rules.
- Compared the database relationships with the application's actual features.

**Final Outcome:**  
Gained a better understanding of MongoDB document relationships, schema design, and user-specific data management.

### Activity 4: Security Review

**Development Task:**  
Evaluate the application's existing authentication, authorization, input validation, and security practices.

**How Code0 Assisted:**

- Reviewed JWT verification and password hashing.
- Examined ownership checks and user data isolation.
- Analysed input sanitization and NoSQL injection protection.
- Reviewed CORS, Helmet, rate limiting, environment configuration, and error handling.
- Identified security considerations and potential improvements.

**What I Independently Verified:**

- Inspected authentication and security-related source files.
- Reviewed the existing security test implementation.
- Compared identified issues with the application's configured security measures.

**Final Outcome:**  
Developed a better understanding of practical web application security, common risks, and areas requiring further improvement.

### Activity 5: Testing and Quality Review

**Development Task:**  
Evaluate the automated backend and frontend testing implementation and identify missing test scenarios.

**How Code0 Assisted:**

- Analysed the Jest and Supertest backend test suite.
- Reviewed the Vitest and React Testing Library frontend test suite.
- Identified authentication, authorization, loan CRUD, repayment, validation, and security coverage.
- Suggested additional tests for concurrency, token expiration, and error-handling edge cases.
- Reviewed production build and test execution instructions.

**What I Independently Verified:**

- Reviewed the actual test files and test names.
- Checked the existing backend and frontend test results.
- Verified the frontend production build.
- Distinguished existing test coverage from Code0's suggested additional scenarios.

**Final Outcome:**  
Confirmed the breadth of existing automated test coverage and identified opportunities to improve application reliability and testing quality.

### Overall Code0 Experience

Using Code0 helped me understand my existing implementation more deeply, review different application layers, identify potential improvements, and interpret automated testing results.

The activities improved my ability to analyse a full-stack application, verify implementation details independently, and use AI-assisted development tools responsibly.

---

## 19. Deployment Information

KhataShield is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

### Live Links

**Live Application:**  
https://khata-shield.vercel.app

**GitHub Repository:**  
https://github.com/vashumithavijay-code/KhataShield

**Backend Health Check:**  
https://khata-shield-api.onrender.com/api/health

---

## 20. Conclusion

KhataShield demonstrates how full-stack web development can be applied to a real-world financial awareness problem.

By combining loan calculations, explainable risk assessment, repayment tracking, financial health analysis, notifications, and downloadable reports, the application provides users with a structured way to understand and manage borrowing information.

Developing this project helped me gain practical experience with the MERN stack, REST API development, MongoDB database management, authentication, application security, automated testing, deployment, and AI-assisted code review.

---

**Developed as a FinTech financial awareness project.**

*KhataShield – Know Your Loan Before It Owns You.*# KhataShield

**Tagline:** *Know Your Loan Before It Owns You.*

**Category:** FinTech / Financial Awareness / Loan Risk Analysis

**Live Application:** https://khata-shield.vercel.app  
**GitHub Repository:** https://github.com/vashumithavijay-code/KhataShield  
**Backend Health Check:** https://khata-shield-api.onrender.com/api/health

KhataShield is a full-stack MERN (MongoDB Atlas, Express.js, React.js, Node.js) financial awareness platform designed to help small shopkeepers, daily-wage earners, and vulnerable borrowers understand the true cost of borrowing, uncover hidden charges, manage repayments, and identify potentially unfavorable loan terms.

---

## 1. Project Introduction

Informal credit is often quoted using small daily installments or flat monthly interest percentages that conceal the actual cost of borrowing.

KhataShield provides borrowers with a structured financial ledger to record loans, track repayments, calculate borrowing costs, and understand their financial position.

The platform supports simple and compound interest calculations, installment-based interest estimation, daily/weekly/monthly repayment equivalents, and effective annual rate (EAR) calculations.

It also provides an explainable, rule-based loan risk score out of 100 to help users identify potentially risky borrowing conditions.

> **Educational Disclaimer:** KhataShield provides financial awareness insights for educational and personal record-keeping purposes. Its risk scores are not legally certified credit ratings, formal credit bureau scores, or professional lending assessments.

---

## 2. Problem Statement

Many small shopkeepers and daily-wage workers borrow money from informal lenders without having clear visibility into:

- The difference between a nominal stated interest rate and the effective annual rate (EAR).
- Hidden charges, upfront deductions, and additional fees.
- Financial pressure caused by rigid daily or weekly repayment schedules.
- The actual outstanding balance after partial repayments.
- Risks arising from unclear or verbal repayment agreements.

KhataShield addresses these challenges by converting loan information into understandable calculations, repayment records, financial insights, and risk indicators backed by persistent MongoDB Atlas storage.

---

## 3. Core Features

### 3.1 User Authentication and Security

- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected routes and user-specific data access.
- Cross-user resource access prevention.

### 3.2 Financial Dashboard

- Total amount borrowed.
- Outstanding loan balance.
- Total interest.
- Active loans.
- Financial Health Score.
- Interactive Chart.js visualizations.
- Loan repayment trends.
- Borrowed versus outstanding amount.
- Loan risk distribution.
- Monthly repayment analysis.
- High-risk alerts and upcoming repayment information.

### 3.3 Loan Management

- Create, view, edit, and delete loan records.
- Search and filter loans.
- Filter by status, risk category, and repayment frequency.
- Sort and paginate loan records.
- Individual loan details and analysis.

### 3.4 Loan Interest Calculator

- Simple interest calculation.
- Compound interest calculation.
- Flat interest calculation.
- Installment-inferred interest calculation.
- Daily, weekly, and monthly repayment equivalents.
- Nominal versus effective annual rate calculations.
- Additional borrowing charges in borrowing-cost calculations.
- Explicit calculation assumptions.

### 3.5 Loan Risk Assessment

- Explainable rule-based risk assessment.
- Risk score from 0–100.
- Four risk categories: Low, Moderate, High, and Critical.
- Risk breakdown across five factors.
- Warnings, explanations, and recommendations.

### 3.6 Repayment Management

- Record full and partial repayments.
- Maintain repayment history.
- Track paid amount and outstanding balance.
- Calculate repayment progress.
- Track payment date and payment method.
- Optional transaction reference and notes.
- Prevent duplicate transaction references.
- Prevent overpayments.
- Update loan completion status after full repayment.

### 3.7 Financial Health and Debt-Free Planning

- Financial Health Score.
- Debt-to-Income (DTI) analysis.
- Monthly income and expense profile.
- Outstanding debt overview.
- Financial recommendations.
- Debt Avalanche and Debt Snowball strategies.
- Estimated debt-free timelines.
- Non-mutating debt payoff simulations.

### 3.8 Analytics and Forecasting

- Date-range-based analytics.
- Borrowing trends.
- Repayment trends.
- Loan comparison.
- Financial insights.
- Deterministic repayment forecasts.
- Comparison of current repayment plans against additional monthly payments.

### 3.9 Notifications and Smart Alerts

- In-app notifications.
- Upcoming repayment alerts.
- Overdue repayment alerts.
- Notification priority and categories.
- Read and unread notification management.
- Notification preferences.
- Duplicate notification prevention.
- Scheduled background checks.

### 3.10 PDF and Excel Reports

- Individual loan statement PDF.
- Repayment history PDF.
- Financial health PDF.
- Analytics PDF.
- Complete financial report PDF.
- Four-sheet Excel financial workbook.
- Report history management.
- Spreadsheet formula-injection protection.

### 3.11 Responsive User Interface

- Dark navy and teal FinTech design.
- Responsive desktop, tablet, and mobile layouts.
- Collapsible sidebar navigation.
- Interactive charts and financial summaries.
- Consistent interface components.

---

## 4. Technologies Used

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router DOM |
| UI and Styling | HTML5, CSS3, CSS Design Tokens, Lucide React |
| API Communication | Axios |
| Data Visualization | Chart.js, react-chartjs-2 |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| Security | Helmet, CORS, express-rate-limit, input sanitization |
| Scheduling | node-cron |
| Reports | PDF and Excel generation libraries |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Deployment | Vercel, Render, MongoDB Atlas |
| AI Development Assistant | Code0 VS Code Extension |

---

## 5. System Architecture

KhataShield follows a decoupled client-server REST API architecture.

### Frontend – React

The React single-page application handles:

- User interface and navigation.
- Authentication context and protected pages.
- Form handling and validation.
- Financial dashboards and charts.
- API communication through Axios.
- Displaying loan analysis, repayments, notifications, and reports.

### Backend – Node.js and Express

The backend handles:

- REST API routing.
- Authentication and authorization.
- Request validation and sanitization.
- Loan and repayment operations.
- Financial calculations.
- Risk assessment.
- Analytics and forecasting.
- Notification processing.
- PDF and Excel report generation.

### Database – MongoDB Atlas

MongoDB Atlas stores application records using Mongoose models.

User-specific records are associated with authenticated users. Protected operations use ownership checks to prevent users from accessing another user's financial information.

### Application Flow

```text
                  USER
                    |
                    v
             REACT FRONTEND
                    |
                    v
             AXIOS API REQUEST
                    |
                    v
             EXPRESS REST API
                    |
                    v
               MIDDLEWARE
                    |
                    v
                 ROUTES
                    |
                    v
               VALIDATION
                    |
                    v
              CONTROLLERS
                    |
                    v
                SERVICES
                    |
                    v
             MONGOOSE MODELS
                    |
                    v
              MONGODB ATLAS
                    |
                    v
             JSON API RESPONSE
                    |
                    v
             REACT FRONTEND
                    |
                    v
               USER INTERFACE
```

---

## 6. Folder Structure

```text
KhataShield/
│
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
│   │
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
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
│
├── screenshots/
│   ├── 01-landing-page.png
│   ├── 02-dashboard.png
│   ├── 03-loan-analysis.png
│   └── 04-repayments.png
│
├── .gitignore
└── README.md
```

---

## 7. Database Configuration

KhataShield uses MongoDB Atlas as its cloud database.

### Main Database Models

| Model | Purpose |
|---|---|
| User | Stores user account and financial profile information |
| Loan | Stores individual loan records and borrowing details |
| Repayment | Stores full and partial repayment transactions |
| Notification | Stores user-specific notifications and preferences |
| ReportHistory | Stores report generation metadata |

### Database Relationships

- A user can have multiple loan records.
- A loan can have multiple repayment records.
- Repayment records are associated with the relevant user and loan.
- Notifications belong to individual users.
- Report history is maintained separately for each user.

### MongoDB Setup

1. Create a MongoDB Atlas account.
2. Create a cluster and database user.
3. Configure Network Access for your development environment.
4. Copy the MongoDB connection string.
5. Add it to `server/.env` as `MONGODB_URI`.

Example connection string:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/khatashield
```

Never publish your actual database credentials.

---

## 8. Installation Instructions

### Prerequisites

Install the following:

- Node.js and npm.
- MongoDB Atlas account.
- Git.
- Visual Studio Code or another code editor.

### Clone the Repository

```bash
git clone https://github.com/vashumithavijay-code/KhataShield.git

cd KhataShield
```

### Install Backend Dependencies

```bash
cd server
npm install
```

### Install Frontend Dependencies

Open another terminal in the project root:

```bash
cd client
npm install
```

---

## 9. Environment Variables

Create a `.env` file inside the `server/` directory using `server/.env.example` as a reference.

### Backend Environment Variables

| Variable | Description | Example |
|---|---|---|
| PORT | Express server port | 5000 |
| NODE_ENV | Application environment | development |
| MONGODB_URI | MongoDB Atlas connection string | Your MongoDB URI |
| JWT_SECRET | Secret used to sign JWT tokens | Long random secret |
| JWT_EXPIRES_IN | JWT expiration duration | 7d |
| CLIENT_URL | Allowed frontend origin | http://localhost:5173 |
| AUTH_RATE_LIMIT_WINDOW_MS | Authentication rate-limit window | 900000 |
| AUTH_RATE_LIMIT_MAX | Maximum authentication requests | 20 |
| NOTIFICATION_CRON | Notification scheduler interval | */30 * * * * |
| NOTIFICATION_TZ | Notification timezone | Asia/Kolkata |
| LOG_REQUESTS | Enable safe request logging | true |

Example:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
AUTH_RATE_LIMIT_WINDOW_MS=900000
AUTH_RATE_LIMIT_MAX=20
NOTIFICATION_CRON=*/30 * * * *
NOTIFICATION_TZ=Asia/Kolkata
LOG_REQUESTS=true
```

### Frontend Environment Variables

Create `client/.env` from `client/.env.example` if required.

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

### Production Configuration

For deployment:

- Set `NODE_ENV=production`.
- Use a strong, randomly generated JWT secret.
- Configure the exact HTTPS frontend origin in `CLIENT_URL`.
- Keep `.env` files out of Git.
- Use HTTPS for frontend and backend communication.
- Restrict MongoDB Atlas network access appropriately.

**Important:** Never upload `.env` files, passwords, JWT secrets, or database credentials to GitHub.

---

## 10. Running the Backend

Open a terminal in the project directory.

```bash
cd server
npm run dev
```

The backend runs locally at:

```text
http://localhost:5000
```

Health check:

```text
GET http://localhost:5000/api/health
```

---

## 11. Running the Frontend

Open another terminal.

```bash
cd client
npm run dev
```

The frontend runs locally at:

```text
http://localhost:5173
```

During local development, Vite proxies `/api` requests to the backend.

---

## 12. Security Architecture

KhataShield implements several application security measures.

### Password Security

- Passwords are hashed using bcryptjs.
- Password fields are excluded from default Mongoose query results.
- Passwords are not returned in normal user profile responses.

### JWT Authentication

- JWT-based authentication.
- Explicit HS256 algorithm verification.
- Token expiration enforcement.
- ObjectId validation for authenticated user identity.
- Protected API routes.

### Authorization and Data Isolation

- User-specific database queries.
- Ownership checks before accessing protected resources.
- Cross-user access attempts are rejected.
- Protected loan, repayment, notification, and report operations.

### Input Validation and Sanitization

- Request validation.
- MongoDB operator sanitization.
- Protection against prototype-pollution keys.
- Validation of repayment amounts and financial profile inputs.
- Spreadsheet formula-injection protection.

### HTTP Security

- Helmet security headers.
- `x-powered-by` disabled.
- Explicit CORS origin allowlist.
- Authentication rate limiting.
- JSON and URL-encoded request body limits.

### Error Handling

- Centralized error handling.
- Safe production error responses.
- No internal stack traces in normal production error responses.
- Safe request logging without logging sensitive request bodies or tokens.

### Known Security Considerations

- JWT authentication is stateless; logout does not provide server-side token revocation.
- Access tokens stored in browser localStorage require careful protection against cross-site scripting.
- Authentication rate limiting is applied to login and registration endpoints; broader API rate limiting could be considered as a future improvement.

---

## 13. API Documentation

Protected endpoints require the following authorization header:

```http
Authorization: Bearer <your_jwt_token>
```

### 13.1 Authentication API

Base route: `/api/auth`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a new user |
| POST | `/login` | Authenticate a user |
| GET | `/me` | Retrieve authenticated user profile |
| POST | `/logout` | Logout acknowledgement |

### 13.2 Loan Management API

Base route: `/api/loans`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create a loan |
| GET | `/` | Retrieve user's loans |
| GET | `/:id` | Retrieve an individual loan |
| PUT | `/:id` | Update a loan |
| DELETE | `/:id` | Delete a loan |

Supported listing parameters include search, status, risk category, repayment frequency, sorting, page, and limit.

### 13.3 Loan Analysis API

Base route: `/api/analysis`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Retrieve dashboard analytics |
| GET | `/loan/:id` | Retrieve individual loan analysis |
| POST | `/calculate` | Preview loan calculations |

### 13.4 Repayment API

Base routes: `/api/loans/:loanId/repayments` and `/api/repayments`

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/loans/:loanId/repayments` | Record a repayment |
| GET | `/api/loans/:loanId/repayments` | Retrieve loan repayment history |
| GET | `/api/repayments` | Retrieve repayment overview |
| DELETE | `/api/repayments/:id` | Delete a repayment record |

### 13.5 Financial Health API

Base route: `/api/financial-health`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/overview` | Financial overview |
| GET | `/score` | Financial Health Score |
| PUT | `/profile` | Update financial profile |
| GET | `/recommendations` | Retrieve financial recommendations |
| POST | `/debt-plan` | Simulate debt payoff strategies |

### 13.6 Analytics API

Base route: `/api/analytics`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/overview` | Analytics summary |
| GET | `/borrowing-trends` | Borrowing trends |
| GET | `/repayment-trends` | Repayment trends |
| GET | `/loan-comparison` | Compare loans |
| GET | `/forecast` | Financial forecast |
| GET | `/insights` | Portfolio insights |

Supported date ranges include `30d`, `3m`, `6m`, `12m`, and `all`, depending on the endpoint.

### 13.7 Notifications API

Base route: `/api/notifications`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Retrieve notifications |
| GET | `/unread-count` | Retrieve unread count |
| POST | `/sync` | Synchronize notification candidates |
| PATCH | `/:id/read` | Mark a notification as read |
| PATCH | `/read-all` | Mark all notifications as read |
| DELETE | `/:id` | Delete a notification |
| DELETE | `/read` | Clear read notifications |
| GET | `/preferences` | Retrieve notification preferences |
| PUT | `/preferences` | Update notification preferences |

### 13.8 PDF and Excel Reports API

Base route: `/api/reports`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/loans/:loanId/pdf` | Individual loan statement |
| GET | `/repayments/pdf` | Repayment history PDF |
| GET | `/financial-health/pdf` | Financial health report |
| GET | `/analytics/pdf` | Analytics report |
| GET | `/complete/pdf` | Complete financial PDF |
| GET | `/complete/excel` | Complete Excel workbook |
| GET | `/history` | Retrieve report history |
| DELETE | `/history/:id` | Delete report history entry |

---

## 14. Screenshots

### 1. Landing Page

![KhataShield Landing Page](screenshots/01-landing-page.png)

### 2. Financial Dashboard

![KhataShield Financial Dashboard](screenshots/02-dashboard.png)

### 3. Loan Analysis

![KhataShield Loan Analysis](screenshots/03-loan-analysis.png)

### 4. Repayment Management

![KhataShield Repayment Management](screenshots/04-repayments.png)

---

## 15. Testing and Quality Assurance

KhataShield has backend and frontend automated test suites.

### 15.1 Backend Testing

**Frameworks:** Jest and Supertest

**Test directory:** `server/tests/`

The backend contains nine test files covering authentication, loan management, repayments, analytics, financial calculations, financial health, notifications, reports, and security.

| Test File | Main Coverage |
|---|---|
| `auth.test.js` | Registration, login, JWT authentication, duplicate email, password validation |
| `loans.test.js` | Loan CRUD, search, pagination, analysis endpoints, user isolation |
| `repayments.test.js` | Repayment calculations, partial/full payments, overpayment, duplicate references |
| `analytics.test.js` | Analytics calculations, trends, forecasts, insights |
| `calculatorAndRisk.test.js` | Interest calculations, EAR, risk scoring and recommendations |
| `financialHealth.test.js` | DTI, financial health scoring, avalanche and snowball planning |
| `notifications.test.js` | Notification generation, preferences, read/unread operations, duplicate prevention |
| `reports.test.js` | PDF and Excel generation, formula-injection protection, report history |
| `security.test.js` | JWT rejection, NoSQL injection, rate limiting, Helmet headers, safe errors |

**Backend test results:**

- 9 test suites passed.
- 76 tests passed.

Run backend tests:

```bash
cd server
npm test
```

**Database note:** The backend tests connect to MongoDB Atlas using the configured environment variables. A dedicated test database is recommended to prevent test data from mixing with real application data.

### 15.2 Frontend Testing

**Frameworks:** Vitest, React Testing Library, and jsdom

**Test directory:** `client/src/tests/`

| Test File | Main Coverage |
|---|---|
| `formatters.test.js` | Currency, percentage, frequency, and risk formatting |
| `dashboardInsights.test.js` | Dashboard calculations, outstanding balance, alerts, and insights |
| `analytics.test.jsx` | Analytics rendering, chart data, filters, and error states |
| `repayments.test.jsx` | Repayment form validation and partial payment submission |
| `reports.test.jsx` | Report page, PDF/Excel downloads, and error states |
| `financialHealth.test.jsx` | Financial health page, validation, and debt payoff strategies |
| `notifications.test.jsx` | Notification bell, unread count, preferences, and notification actions |

**Frontend test results:**

- 7 test files passed.
- 16 tests passed.

Run frontend tests:

```bash
cd client
npm test
```

### 15.3 Production Build

The frontend production build was successfully verified.

Run:

```bash
cd client
npm run build
```

Vite generates the production frontend files in the `client/dist/` directory.

The backend uses Node.js directly and does not require a separate compilation step.

### 15.4 Dependency Security Audit

Dependency audit command:

```bash
cd server
npm audit --omit=dev
```

The production dependency audit identified five moderate vulnerabilities in a legacy `glob` dependency chain associated with ExcelJS/archiver-utils.

No high or critical production dependency findings were identified in that audit.

These findings should be reviewed when updating the affected dependencies. Avoid applying force-based upgrades without checking compatibility.

---

## 16. Known Limitations

- The Settings sidebar module is currently a prepared preview route.
- Notifications are in-app only; external SMS and email provider integrations are not implemented.
- Installment schedules allocate recorded repayments chronologically (FIFO).
- Custom irregular step-up repayment schedules are not currently supported.
- Financial Health and loan risk scores are educational indicators based on deterministic rules and user-provided financial information.
- JWT logout is stateless and does not provide server-side token revocation.
- Automated concurrency and token-expiration edge-case testing can be expanded.
- Backend tests currently depend on MongoDB Atlas connectivity rather than an isolated in-memory database.

---

## 17. Future Enhancements

Potential improvements include:

- SMS, email, and WhatsApp repayment reminders.
- Regional language support, including Tamil, Hindi, Telugu, and Marathi.
- Loan document and repayment receipt uploads.
- Custom repayment schedules for irregular income.
- Enhanced account session management and token revocation.
- More comprehensive concurrency and performance testing.
- Dedicated test database configuration.
- Automated CI/CD testing and deployment workflows.
- Additional accessibility and usability improvements.

---

## 18. Code0 AI Development Experience

Code0 was used through the Visual Studio Code extension as an AI-assisted code review and project analysis tool.

After completing the core KhataShield implementation, I used Code0 to review the existing codebase, understand the architecture, examine backend and database implementation, assess security practices, and evaluate automated testing.

The five activities below were conducted as read-only reviews. Code0 was used to explain and inspect existing implementation rather than to claim that it generated the project's features.

### Activity 1: MERN Architecture Analysis

**Development Task:**  
Understand the overall architecture and communication flow of the completed KhataShield MERN application.

**How Code0 Assisted:**

- Reviewed the React frontend and Express backend structure.
- Explained the communication between React, Axios, Express, and MongoDB Atlas.
- Identified the responsibilities of routes, controllers, middleware, services, and models.
- Explained JWT authentication and user-specific data relationships.

**What I Independently Verified:**

- Inspected the project folder structure in Visual Studio Code.
- Reviewed the frontend and backend configuration files.
- Compared the architectural explanation with the actual project implementation.

**Final Outcome:**  
Developed a clearer understanding of the application's MERN architecture, request flow, and module responsibilities.

### Activity 2: Backend API Review

**Development Task:**  
Review the existing backend API implementation and understand its request-handling process.

**How Code0 Assisted:**

- Analysed backend routes, controllers, middleware, and models.
- Explained authentication and authorization middleware.
- Reviewed loan CRUD and repayment API workflows.
- Identified potential improvements in validation, error handling, and API organization.

**What I Independently Verified:**

- Inspected the actual backend source files.
- Reviewed route and controller responsibilities.
- Compared Code0's observations with the existing API implementation and test coverage.

**Final Outcome:**  
Improved my understanding of REST API design, middleware execution, protected routes, and backend request handling.

### Activity 3: MongoDB Database Review

**Development Task:**  
Understand the database schema, model relationships, and data management approach.

**How Code0 Assisted:**

- Reviewed the User, Loan, Repayment, Notification, and ReportHistory models.
- Explained schema validation, references, and timestamps.
- Analysed user-specific data ownership.
- Identified potential database performance and consistency improvements.

**What I Independently Verified:**

- Inspected the existing Mongoose model files.
- Checked model references and validation rules.
- Compared the database relationships with the application's actual features.

**Final Outcome:**  
Gained a better understanding of MongoDB document relationships, schema design, and user-specific data management.

### Activity 4: Security Review

**Development Task:**  
Evaluate the application's existing authentication, authorization, input validation, and security practices.

**How Code0 Assisted:**

- Reviewed JWT verification and password hashing.
- Examined ownership checks and user data isolation.
- Analysed input sanitization and NoSQL injection protection.
- Reviewed CORS, Helmet, rate limiting, environment configuration, and error handling.
- Identified security considerations and potential improvements.

**What I Independently Verified:**

- Inspected authentication and security-related source files.
- Reviewed the existing security test implementation.
- Compared identified issues with the application's configured security measures.

**Final Outcome:**  
Developed a better understanding of practical web application security, common risks, and areas requiring further improvement.

### Activity 5: Testing and Quality Review

**Development Task:**  
Evaluate the automated backend and frontend testing implementation and identify missing test scenarios.

**How Code0 Assisted:**

- Analysed the Jest and Supertest backend test suite.
- Reviewed the Vitest and React Testing Library frontend test suite.
- Identified authentication, authorization, loan CRUD, repayment, validation, and security coverage.
- Suggested additional tests for concurrency, token expiration, and error-handling edge cases.
- Reviewed production build and test execution instructions.

**What I Independently Verified:**

- Reviewed the actual test files and test names.
- Checked the existing backend and frontend test results.
- Verified the frontend production build.
- Distinguished existing test coverage from Code0's suggested additional scenarios.

**Final Outcome:**  
Confirmed the breadth of existing automated test coverage and identified opportunities to improve application reliability and testing quality.

### Overall Code0 Experience

Using Code0 helped me understand my existing implementation more deeply, review different application layers, identify potential improvements, and interpret automated testing results.

The activities improved my ability to analyse a full-stack application, verify implementation details independently, and use AI-assisted development tools responsibly.

---

## 19. Deployment Information

KhataShield is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |

### Live Links

**Live Application:**  
https://khata-shield.vercel.app

**GitHub Repository:**  
https://github.com/vashumithavijay-code/KhataShield

**Backend Health Check:**  
https://khata-shield-api.onrender.com/api/health

---

## 20. Conclusion

KhataShield demonstrates how full-stack web development can be applied to a real-world financial awareness problem.

By combining loan calculations, explainable risk assessment, repayment tracking, financial health analysis, notifications, and downloadable reports, the application provides users with a structured way to understand and manage borrowing information.

Developing this project helped me gain practical experience with the MERN stack, REST API development, MongoDB database management, authentication, application security, automated testing, deployment, and AI-assisted code review.

---

**Developed as a FinTech financial awareness project.**

*KhataShield – Know Your Loan Before It Owns You.*