# 🚀 SkillForge AI — Full-Stack MERN Learning Platform

> A modern full-stack online learning platform built with the **MERN Stack**, featuring secure authentication, email verification, password recovery, course enrollment, Razorpay payments, student profiles, contact management, and a complete admin dashboard.

🔗 **Live Demo:** [https://skillsforgeai.onrender.com/](https://skillsforgeai.onrender.com/)  
💻 **Repository:** [https://github.com/comradevijay/SkillForgeAi](https://github.com/comradevijay/SkillForgeAi)

---

## 📌 About the Project

**SkillForge AI** is a full-stack web application designed as an online learning and skill-development platform.

The project started as a frontend landing page and was extended into a complete **MERN Stack application** with a real backend, database integration, authentication, email-based account features, course enrollment, payment integration, student profile management, and an admin management system.

The application provides separate functionality for **students** and **administrators**.

### 👨‍🎓 Students can:

- Create an account
- Verify their email address
- Log in securely
- Recover a forgotten password through email
- Browse available courses
- View detailed course information
- Enroll in courses
- Make course payments using Razorpay
- View their enrolled courses
- Manage their student profile
- Cancel enrollments
- Submit contact inquiries

### 👨‍💼 Administrators can:

- Manage courses
- Create, update, and delete courses
- View all student enrollments
- Manage contact leads
- Access dashboard statistics

---

# ✨ Features

## 🔐 Authentication & Authorization

- User registration
- Email verification
- Secure user login
- JWT-based authentication
- Password hashing using bcrypt
- Forgot password functionality
- Password reset through email
- Protected API routes
- Role-based authorization
- Separate student and admin access
- Admin accounts cannot be created directly from the public UI

---

## 📚 Course Management

Users can:

- Browse available courses
- View detailed course information
- Filter courses by category
- Enroll in courses
- View active enrollments from their dashboard
- Cancel enrollments

Administrators can:

- Create courses
- Update course information
- Delete courses
- View all enrollments

---

## 💳 Razorpay Payment Integration

SkillForge AI includes online payment functionality using **Razorpay**.

Users can:

- Initiate course payments
- Complete payments securely through Razorpay
- Proceed with enrollment after successful payment processing

---

## 👤 Student Profile

Students have access to a personal profile section where they can manage their account information.

Features include:

- View profile information
- Update student profile details
- Access enrolled courses
- Manage account information

---

## 📝 Contact Lead Management

The contact form is fully connected to the backend.

When a visitor submits the contact form:

1. The information is sent to the Express API.
2. The request is processed and validated.
3. The lead is stored in MongoDB.
4. Administrators can view and manage submitted leads.

---

## 📊 Admin Dashboard

The admin panel provides centralized management of the platform.

### Admin functionality includes:

- 📚 Course CRUD operations
- 👨‍🎓 View all student enrollments
- 📩 Manage contact leads
- 📈 View dashboard statistics
- 🔒 Admin-only protected routes

---

# 🛠️ Tech Stack

## Frontend

- React
- Vite
- JavaScript
- CSS
- React Router
- Fetch/API Integration

## Backend

- Node.js
- Express.js
- MongoDB
- Mongoose

## Authentication & Security

- JSON Web Tokens (JWT)
- bcrypt
- Email verification
- Password reset via email
- Helmet
- Express Rate Limit
- CORS

## Payment

- Razorpay

## Deployment

- Render

---

# 🏗️ Project Architecture

```text
SkillForgeAi/
│
├── client/
│   ├── public/
│   ├── src/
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
│   ├── seed/
│   ├── utils/
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── Render.yaml
└── README.md
```

---

# 🔄 Application Flow

```text
                ┌─────────────────────┐
                │   React Frontend    │
                │      (Vite)         │
                └──────────┬──────────┘
                           │
                           │ HTTP Requests
                           ▼
                ┌─────────────────────┐
                │    Express API      │
                │     Node.js         │
                └──────────┬──────────┘
                           │
                    Authentication
                    Authorization
                    Validation
                    Payments
                           │
                           ▼
                ┌─────────────────────┐
                │      MongoDB        │
                │       Atlas         │
                └─────────────────────┘
```

---

# 📂 Backend Architecture

The backend follows a structured MVC-style organization.

```text
server/
│
├── config/
│   └── Database configuration
│
├── controllers/
│   └── Application business logic
│
├── middleware/
│   └── Authentication and authorization
│
├── models/
│   └── MongoDB schemas
│
├── routes/
│   └── API route definitions
│
├── seed/
│   └── Initial database data
│
├── utils/
│   └── Helper functions
│
└── server.js
    └── Express application entry point
```

---

# 🔌 API Overview

## 🔐 Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new student |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/auth/me` | Private | Get current user profile |

> The authentication system also supports email verification, forgot password, and password reset functionality.

---

## 📚 Courses

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/courses` | Public | Get all courses |
| GET | `/api/courses?category=` | Public | Filter courses by category |
| GET | `/api/courses/:id` | Public | Get detailed course information |
| POST | `/api/courses` | Admin | Create a course |
| PUT | `/api/courses/:id` | Admin | Update a course |
| DELETE | `/api/courses/:id` | Admin | Delete a course |

---

## 🎓 Enrollments

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/enrollments` | Private | Enroll in a course |
| GET | `/api/enrollments/me` | Private | Get current user's enrollments |
| DELETE | `/api/enrollments/:id` | Private/Admin | Cancel an enrollment |
| GET | `/api/enrollments` | Admin | Get all enrollments |

---

## 💳 Payments

The application integrates **Razorpay** for course payments.

The payment workflow handles:

1. Payment initiation
2. Razorpay checkout
3. Payment verification
4. Successful enrollment processing

---

## 👤 Profile

Students can access and manage their profile information through authenticated profile functionality.

---

## 📩 Contact

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/contact` | Public | Submit contact inquiry |
| GET | `/api/contact/:id` | Admin | Get contact lead |
| PATCH | `/api/contact/:id` | Admin | Update contact lead |
| DELETE | `/api/contact/:id` | Admin | Delete contact lead |

---

## 📊 Admin

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Get dashboard statistics |

---

## ❤️ Health Check

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Check API status |

---

# ⚙️ Local Installation

## 1️⃣ Clone the Repository

```bash
git clone https://github.com/comradevijay/SkillForgeAi.git
```

```bash
cd SkillForgeAi
```

---

# 🖥️ Backend Setup

Navigate to the server directory:

```bash
cd server
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the required environment variables according to the project's `.env.example` file.

Typical configuration includes:

```env
MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=30d

CLIENT_URL=http://localhost:5173

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_admin_password

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

> Add the required email service credentials and any additional variables listed in your `.env.example` file for email verification and password reset functionality.

---

## 🌱 Seed the Database

The seed script creates the initial course data and admin account.

```bash
npm run seed
```

---

## ▶️ Start the Backend

Development mode:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

Test the API:

```text
http://localhost:5000/api/health
```

---

# 💻 Frontend Setup

Navigate to the client directory:

```bash
cd client
```

Install dependencies:

```bash
npm install
```

Create an environment file:

```bash
cp .env.example .env
```

Configure the frontend environment variables according to the project's `.env.example`.

For local development:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the development server:

```bash
npm run dev
```

The frontend will run on:

```text
http://localhost:5173
```

---

# 🔒 Security Features

This project implements several security practices suitable for a full-stack application.

### 🔑 Password Security

Passwords are hashed using **bcrypt** before being stored in the database.

Password hashes are not returned in API responses.

---

### 🎟️ JWT Authentication

Authenticated users receive a JSON Web Token.

Protected routes verify the token before allowing access.

JWT expiration is configurable using:

```env
JWT_EXPIRES_IN
```

---

### ✉️ Email-Based Account Security

The application includes email-based account features such as:

- Email verification
- Forgot password requests
- Password reset through email

---

### 👨‍💼 Role-Based Authorization

Users have different access levels.

```text
Student
   │
   ├── Manage profile
   ├── Browse courses
   ├── View course details
   ├── Make course payments
   ├── Enroll in courses
   ├── Manage own enrollments
   └── Submit contact forms

Admin
   │
   ├── Manage courses
   ├── View all enrollments
   ├── Manage contact leads
   └── Access dashboard statistics
```

New users are registered as **students**.

Users cannot promote themselves to admin through the frontend.

---

### 🛡️ Additional Security

- Helmet security headers
- Rate limiting for login requests
- Rate limiting for contact submissions
- CORS configuration
- Protected API endpoints
- Password hashes excluded from normal API responses
- JWT-based route protection
- Server-side payment verification

> **Note:** JWT tokens are stored in `localStorage` for this portfolio project. In a production application handling sensitive data, httpOnly cookies would generally provide stronger protection against certain XSS-related token theft risks.

---

# 🌐 Deployment

## 🚀 Live Application

**SkillForge AI is deployed and accessible here:**

👉 [https://skillsforgeai.onrender.com/](https://skillsforgeai.onrender.com/)

---

## Backend Deployment

The backend can be deployed as a Node.js web service.

### Build Command

```bash
npm install
```

### Start Command

```bash
npm start
```

Configure all required environment variables from the backend `.env.example` file in your deployment platform.

---

## Frontend Deployment

For frontend deployment:

### Build Command

```bash
npm run build
```

### Output Directory

```text
dist
```

Set the production API URL:

```env
VITE_API_URL=https://your-api-url/api
```

---

# 🧪 How to Test the Application

### 👤 Student Flow

1. Register a new account.
2. Verify your email address.
3. Log in.
4. Browse available courses.
5. Open a course to view detailed information.
6. Select a course and proceed with payment.
7. Complete the payment through Razorpay.
8. Enroll in the course after successful payment.
9. Open the student dashboard.
10. View enrolled courses.
11. Manage your profile.
12. Use forgot password functionality if needed.
13. Cancel an enrollment if required.

---

### 👨‍💼 Admin Flow

1. Configure the admin credentials in the backend `.env`.
2. Run the database seed script.
3. Log in using the admin account.
4. Navigate to:

```text
/admin
```

5. Manage:

- Courses
- Student enrollments
- Contact leads
- Dashboard statistics

---

# 📸 Screenshots

> Add screenshots of the main features below to make the repository more visually attractive.

### 🏠 Home Page

```text
Add screenshot here
```

### 📚 Courses Section

```text
Add screenshot here
```

### 📖 Course Details

```text
Add screenshot here
```

### 💳 Razorpay Payment

```text
Add screenshot here
```

### 👤 Student Dashboard & Profile

```text
Add screenshot here
```

### 👨‍💼 Admin Dashboard

```text
Add screenshot here
```

---

# 🎯 Key Learning Outcomes

This project demonstrates practical experience with:

- Building a complete MERN Stack application
- Designing RESTful APIs
- JWT authentication and authorization
- Email verification
- Password recovery and reset flows
- Password hashing with bcrypt
- Role-based authorization
- MongoDB database integration
- React frontend development
- Protected frontend routes
- Course CRUD operations
- Course enrollment workflows
- Student profile management
- Razorpay payment integration
- Payment verification
- Environment variable management
- Backend security middleware
- API integration
- Full-stack application deployment

---

# 👨‍💻 Author

**Vijay**

GitHub: [https://github.com/comradevijay](https://github.com/comradevijay)

---

# 🔗 Links

🌐 **Live Demo:**  
[https://skillsforgeai.onrender.com/](https://skillsforgeai.onrender.com/)

💻 **Source Code:**  
[https://github.com/comradevijay/SkillForgeAi](https://github.com/comradevijay/SkillForgeAi)

---

## ⭐ Support

If you found this project useful, consider giving the repository a **star ⭐**.

---

<p align="center">
  Built with ❤️ using the MERN Stack
</p>
