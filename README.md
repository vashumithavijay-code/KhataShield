# KhataShield – Smart Loan Intelligence & Financial Risk Assessment Platform

**Know Your Loan Before It Owns You.**

KhataShield is a full-stack MERN application designed to help small shopkeepers, daily-wage workers, and individuals understand the actual cost and risks associated with borrowing money.

The platform helps users record loans, calculate interest, monitor repayments, identify potentially risky loan terms, and understand their financial position through interactive dashboards and reports.

It aims to make loan information easier to understand and support better financial awareness.

---

## 1. Live Application

| Resource | Link |
|---|---|
| Live Application | https://khata-shield.vercel.app |
| GitHub Repository | https://github.com/vashumithavijay-code/KhataShield |
| Backend Health Check | https://khata-shield-api.onrender.com/api/health |

---

## 2. Problem Statement

Many people borrow money from local lenders without fully understanding the actual interest rate, repayment burden, hidden charges, or penalties involved.

Traditional loan calculations can be difficult to understand, especially when lenders use daily or weekly repayment methods.

This can lead to:

- Unclear borrowing costs.
- Hidden interest and additional charges.
- Difficulty tracking repayments.
- Increasing financial pressure.
- Limited awareness of risky loan conditions.

KhataShield addresses these challenges by providing a simple platform to record, calculate, analyze, and monitor loan information.

---

## 3. Key Features

### Authentication and User Management
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected routes.
- User-specific data access.

### Loan Management
- Add new loan records.
- View, edit, and delete loans.
- Search and filter loan records.
- Sort and paginate loan information.
- Track loan details and repayment status.

### Interest Calculator
- Simple interest calculation.
- Compound interest calculation.
- Flat interest calculation.
- Installment-based interest estimation.
- Daily, weekly, and monthly repayment calculations.
- Nominal interest rate and Effective Annual Rate (EAR) comparison.

### Loan Risk Analysis
- Rule-based loan risk assessment.
- Risk score from 0 to 100.
- Analysis based on multiple loan factors.
- Identification of potentially risky borrowing conditions.
- Explanations to help users understand their results.

### Repayment Management
- Record partial and full repayments.
- Maintain repayment history.
- Track total paid and remaining balance.
- Monitor repayment progress.
- Record payment date, method, reference, and notes.
- Validate repayment amounts and duplicate references.

### Financial Health Dashboard
- Financial health score.
- Debt-to-income ratio (DTI).
- Income and debt overview.
- Financial goal and debt repayment insights.
- Avalanche and snowball repayment planning.

### Analytics and Reports
- Interactive charts and financial summaries.
- Date-based analytics filters.
- Financial trend visualizations.
- Deterministic financial forecasts.
- PDF and Excel report generation.

### Notifications and Reminders
- Repayment reminders.
- Financial alerts.
- Read and unread notification management.
- Notification preferences.
- Notification history.

---

## 4. Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| Authentication | JWT, bcryptjs |
| API Communication | Axios |
| Charts | Chart.js |
| Testing – Backend | Jest, Supertest |
| Testing – Frontend | Vitest, React Testing Library |
| Deployment – Frontend | Vercel |
| Deployment – Backend | Render |
| Version Control | Git, GitHub |
| AI Coding Assistant | Code0 VS Code Extension |

---

## 5. System Architecture

KhataShield follows a client-server architecture using the MERN stack.

```text
                 USER
                  |
                  v
          React Frontend
             (Vercel)
                  |
                  | Axios HTTP Requests
                  | JWT Authentication
                  v
          Express.js Backend
              (Render)
                  |
          -------------------
          |        |        |
          v        v        v
        Routes  Middleware Controllers
                            |
                            v
                         Services
                            |
                            v
                       Mongoose ODM
                            |
                            v
                      MongoDB Atlas
```

### Architecture Explanation

**Frontend – React.js**

The frontend provides the user interface for authentication, loan management, calculations, financial analysis, repayments, and reports.

**Backend – Node.js and Express.js**

The backend handles API requests, authentication, validation, business logic, and communication with the database.

**Database – MongoDB Atlas**

MongoDB Atlas stores user accounts, loan information, repayment records, notifications, and report-related information.

**Authentication – JWT**

JSON Web Tokens are used to authenticate users and protect authorized application routes.

**Data Isolation**

The application associates loan and repayment records with their respective users. Ownership checks help prevent users from accessing other users' records.

---

## 6. Project Folder Structure

```text
KhataShield/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── tests/
│       ├── utils/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   └── server.js
│
├── screenshots/
│   ├── .gitkeep
│   ├── 01-landing-page.png
│   ├── 02-dashboard.png
│   ├── 03-loan-analysis.png
│   └── 04-repayments.png
│
├── .gitignore
└── README.md
```

---

## 7. Database Design

The application uses MongoDB Atlas as its cloud database.

The main collections include:

| Collection | Purpose |
|---|---|
| Users | Stores user account and profile information |
| Loans | Stores individual loan details |
| Repayments | Stores repayment transactions |
| Notifications | Stores reminders and notifications |
| ReportHistory | Stores report-related history |

### Database Relationships

- A user can have multiple loans.
- A loan can have multiple repayment records.
- Repayment records are associated with the relevant loan and user.
- Notifications are associated with individual users.
- User ownership checks are applied when accessing protected records.

---

## 8. Installation and Setup

Follow these instructions to run KhataShield locally.

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone https://github.com/vashumithavijay-code/KhataShield.git
```

Navigate into the project:

```bash
cd KhataShield
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file inside the `server` directory.

Add the following variables using your own configuration:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173
```

**Important:**

- Replace the MongoDB placeholder with your own MongoDB Atlas connection string.
- Generate a strong, private JWT secret.
- Never upload your `.env` file or expose database credentials and authentication secrets.
- Ensure `.env` is included in `.gitignore`.

### Step 5: Start the Backend

From the `server` directory:

```bash
npm run dev
```

If your project uses a different development script, use the script defined in `server/package.json`.

### Step 6: Start the Frontend

From the `client` directory:

```bash
npm run dev
```

Open the local frontend address displayed in the terminal, usually:

```text
http://localhost:5173
```

---

## 9. API Modules

The backend provides REST API functionality for the following modules:

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, and authentication |
| Loans | Loan creation and management |
| Analysis | Interest calculations and risk analysis |
| Repayments | Repayment recording and tracking |
| Financial Health | Financial health calculations and insights |
| Analytics | Financial summaries and trends |
| Notifications | Alerts and reminders |
| Reports | PDF and Excel report generation |

Protected endpoints require valid authentication. Public authentication endpoints are available for users who have not logged in.

---

## 10. Security Implementation

Security is an important part of KhataShield.

The application includes:

- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected API routes.
- User-specific resource ownership checks.
- Input validation and sanitization.
- MongoDB query/operator injection protections.
- Helmet security headers.
- Rate limiting for authentication endpoints.
- Configurable CORS settings.
- Environment-based configuration.
- Safe error responses.
- Excel formula-injection protection in generated reports.

Sensitive credentials are stored in environment variables rather than committed to the repository.

---

## 11. Testing

The application was tested using backend and frontend automated testing tools.

### Backend Testing

**Frameworks:** Jest and Supertest

- 9 test suites passed.
- 76 tests passed.

Backend tests cover:

- Authentication and authorization.
- Loan management.
- Repayment management.
- Interest calculation and risk analysis.
- Financial health.
- Analytics.
- Notifications.
- PDF and Excel reports.
- Security-related scenarios.

### Frontend Testing

**Frameworks:** Vitest and React Testing Library

- 7 test files passed.
- 16 tests passed.

Frontend tests cover:

- Utility and formatting functions.
- Dashboard insights.
- Analytics.
- Repayment functionality.
- Report functionality.
- Financial health.
- Notifications.

### Production Build

The frontend production build completed successfully.

**Note:** The backend integration tests use the configured MongoDB connection. A working database configuration is required when running those tests locally.

---

## 12. Dependency Audit

A production dependency audit was performed using:

```bash
npm audit --omit=dev
```

The audit identified five moderate vulnerabilities associated with a legacy `glob` dependency chain used through the ExcelJS/archiver-utils dependency tree.

No high or critical production vulnerabilities were reported in that audit.

The findings should be reviewed when updating dependencies. Dependency changes should be tested before deployment.

---

## 13. Screenshots

### 1. Landing Page

![KhataShield Landing Page](screenshots/01-landing-page.png)

### 2. Financial Dashboard

![KhataShield Financial Dashboard](screenshots/02-dashboard.png)

### 3. Loan Analysis

![KhataShield Loan Analysis](screenshots/03-loan-analysis.png)

### 4. Repayment Management

![KhataShield Repayment Management](screenshots/04-repayments.png)

---

## 14. Code0 AI-Assisted Development Review

Code0, a VS Code AI coding assistant, was used during the final project review to understand and evaluate the existing codebase.

The activities were performed as read-only reviews. The project files were not modified by Code0 during these review activities.

### Activity 1: Architecture Analysis

**Objective:** Understand the overall MERN application architecture.

**How Code0 Helped:**
- Explained the frontend and backend structure.
- Identified communication between React and Express.
- Explained MongoDB data storage.
- Reviewed authentication and user-specific data flow.

**Independent Verification:**
Reviewed the actual project folders, API services, authentication context, and backend structure.

**Outcome:** Improved understanding of the complete application architecture and how its modules communicate.

### Activity 2: Backend API Review

**Objective:** Understand backend routes, controllers, middleware, and API communication.

**How Code0 Helped:**
- Reviewed backend API modules.
- Explained controller and route responsibilities.
- Identified authentication and authorization flow.
- Explained frontend API communication through Axios.

**Independent Verification:**
Checked the existing route, controller, middleware, and API service files.

**Outcome:** Improved understanding of backend request handling and API organization.

### Activity 3: Database Review

**Objective:** Review the database models and relationships.

**How Code0 Helped:**
- Explained User, Loan, Repayment, Notification, and ReportHistory models.
- Reviewed schema fields and validation.
- Explained relationships between users, loans, and repayments.
- Identified possible database performance and consistency improvements.

**Independent Verification:**
Reviewed the Mongoose model files and their references.

**Outcome:** Better understanding of database design, data relationships, and potential improvements.

### Activity 4: Security Review

**Objective:** Review the application's security implementation.

**How Code0 Helped:**
- Reviewed JWT authentication.
- Examined password hashing.
- Explained resource ownership checks.
- Reviewed validation, sanitization, CORS, Helmet, and rate limiting.
- Highlighted areas requiring additional security attention.

**Independent Verification:**
Checked the authentication middleware, backend configuration, validation logic, and environment setup.

**Outcome:** Improved awareness of application security practices and possible security enhancements.

### Activity 5: Testing Review

**Objective:** Understand the existing automated testing coverage.

**How Code0 Helped:**
- Reviewed backend Jest test files.
- Reviewed frontend Vitest test files.
- Explained the major tested application modules.
- Identified additional edge cases that could be tested.

**Independent Verification:**
Checked the test files and compared the review with the actual test execution results.

**Outcome:** Better understanding of automated testing, test coverage, and future testing requirements.

**Overall Result:** Code0 was used as a code-understanding and review assistant. Its suggestions were treated as review findings and checked against the existing project wherever possible.

---

## 15. Deployment

KhataShield is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | MongoDB Atlas |
| Source Code | GitHub |

### Deployment Links

**Live Application:**  
https://khata-shield.vercel.app

**Backend Health Check:**  
https://khata-shield-api.onrender.com/api/health

**GitHub Repository:**  
https://github.com/vashumithavijay-code/KhataShield

---

## 16. Future Enhancements

Potential future improvements include:

- SMS, email, and WhatsApp repayment reminders.
- Support for additional regional languages.
- Loan document and receipt uploads.
- Custom repayment schedules for irregular payments.
- Improved session and device management.
- Automated CI/CD testing and deployment.
- Additional financial education resources.

---

## 17. Important Disclaimer

KhataShield is an educational financial-awareness and personal loan record-management application.

Its interest calculations, financial health indicators, and risk scores are intended to help users understand their recorded loan information.

The risk score is a rule-based educational indicator. It is not a formal credit bureau rating, legally certified credit assessment, or professional financial recommendation.

Users should independently verify loan agreements and seek qualified financial or legal guidance when required.

---

## 18. Conclusion

KhataShield demonstrates how full-stack web development can be used to address a practical financial-awareness problem.

By combining loan management, interest calculations, repayment tracking, risk analysis, financial insights, notifications, and downloadable reports, the platform provides users with a structured way to understand and monitor their borrowing information.

The project helped strengthen practical knowledge of the MERN stack, REST API development, database design, authentication, application security, testing, and deployment.

---

**Developed as a FinTech project focused on financial awareness and responsible borrowing.*