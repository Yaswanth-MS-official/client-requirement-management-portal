# ReqFlow Enterprise — Client Requirement Management Portal

A full-stack **MERN** enterprise portal for managing clients, requirements, approval workflows, projects, tasks (Kanban & Table), teams, real-time messaging, documents, notifications, and analytics.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS (Light & Dark Mode), React Router DOM, Axios, React Hook Form, Recharts, Lucide React, Socket.IO Client
- **Backend:** Node.js, Express.js, MongoDB & Mongoose, JWT Authentication, bcryptjs, Socket.IO, Multer, Cloudinary (optional with local fallback), Nodemailer (optional with dev console fallback), PDFKit, ExcelJS, Helmet, Rate Limiting

## Prerequisites
- Node.js 18+ (tested on Node v24)
- MongoDB (local `mongodb://127.0.0.1:27017` or MongoDB Atlas URI)

## Local Setup & Running

### 1. Backend Setup
```bash
cd server
cp .env.example .env
# Edit .env if using MongoDB Atlas, Cloudinary, or SMTP
npm install
npm run seed   # Seeds Admin, Manager, Employee, Client & sample projects/tasks
npm run dev    # Starts API + Socket.IO server on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

### 3. Demo Login Credentials (after `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@reqflow.io` | `Password@123` |
| **Project Manager** | `manager@reqflow.io` | `Password@123` |
| **Employee** | `employee@reqflow.io` | `Password@123` |
| **Client** | `client@reqflow.io` | `Password@123` |

### 4. Running Automated Tests
```bash
cd server
npm test
```
