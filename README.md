# 🌾 Smart Farmer Procurement Management System
### *AI-Based Queue Optimization, Smart Centre Recommendations & Multilingual Assistance*

An enterprise-grade, accessibility-first **MERN Stack Web Platform** engineered for transparent agricultural crop procurement, atomic capacity-controlled slot reservations, real-time weighbridge queue streaming, and direct benefit transfer (DBT) verification.

Developed strictly following the **Smart Farmer Procurement Management System Project Blueprint**.

---

## 📋 Table of Contents
1. [Key Features & Highlights](#-key-features--highlights)
2. [Tech Stack](#-tech-stack)
3. [Prerequisites](#-prerequisites)
4. [Step-by-Step Installation & Local Setup](#-step-by-step-installation--local-setup)
5. [Pre-Seeded Demo Accounts (1-Click Logins)](#-pre-seeded-demo-accounts-1-click-logins)
6. [Step-by-Step User Guide (How to Use)](#-step-by-step-user-guide-how-to-use)
   - [Farmer Workflow](#1-farmer-workflow)
   - [Procurement Officer Workflow](#2-procurement-officer-workflow)
   - [State Administrator Workflow](#3-state-administrator-workflow)
   - [Live Mandi Queue Display Board](#4-live-mandi-queue-display-board)
7. [AI & Intelligence Engine Breakdown](#-ai--intelligence-engine-breakdown)
8. [REST API Specification](#-rest-api-specification)
9. [Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🌟 Key Features & Highlights

- 🔒 **Concurrency-Safe Atomic Slot Allocation:** Uses MongoDB atomic conditional updates (`$expr: { $lt: ['$bookedCount', '$capacity'] }`) to guarantee **zero overbooking** even under simultaneous peak booking spikes. Built-in idempotency keys prevent duplicate reservations.
- 🚦 **Tri-State Separated Architecture:**
  - **Booking State:** `BOOKED` ➔ `CHECKED_IN` ➔ `IN_SERVICE` ➔ `COMPLETED` (or `CANCELLED`, `NO_SHOW`).
  - **Procurement Outcome:** `PENDING`, `ACCEPTED`, `PARTIALLY_ACCEPTED`, `REJECTED`.
  - **Payment State:** `NOT_INITIATED`, `PENDING`, `PROCESSED`, `FAILED`, `UNKNOWN`.
- ⏱️ **AI Queue Waiting-Time Estimation:** Real-time mathematical duration model factoring active weighbridges, peak-hour multipliers, and vehicle categories with an explicit uncertainty bound ($\pm 5\text{ mins}$).
- 🗺️ **Smart Mandi Recommendation:** Multi-criteria decision ranking algorithm combining normalized distance, queue wait, slot availability, and daily capacity strain with transparent factor explanations.
- 🗣️ **Multilingual AI Assistant (Kisan Sahayak):** Grounded Q&A in **Punjabi (ਪੰਜਾਬੀ)**, **Hindi (हिन्दी)**, and **English**, retrieving real-time token states, official MSP rates (Wheat ₹2,275/qtl, Paddy ₹2,320/qtl), moisture limits (12%), and documents checklist without hallucination. Includes Web Speech API read-aloud support.
- 📜 **Official Printable Form-J (ਜੇ-ਫਾਰਮ) Certificate:** Digital weighment and procurement slip with gross/tare/net weight breakdown, moisture deductions, PFMS DBT account references, Mandi Board seals, and browser `window.print()` support.
- 📡 **Real-Time Live Mandi Signage Board:** WebSocket/Socket.IO-powered digital display board for Mandi gate LED screens, featuring "Now Serving" alerts, next-in-line tokens, and audio chimes.

---

## 🛠 Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS, Lucide Icons, Recharts, Socket.IO Client, Canvas-Confetti
- **Backend:** Node.js (v20+), Express.js, Socket.IO (WebSockets), JSON Web Tokens (JWT), Bcrypt.js, Morgan
- **Database:** MongoDB (Local or Atlas) with Mongoose ODM
- **Language Support:** English, हिन्दी (Hindi), ਪੰਜਾਬੀ (Punjabi)

---

## 💻 Prerequisites

Ensure you have the following installed on your system before proceeding:
1. **Node.js:** `v18.0.0` or higher (Recommended: Node.js LTS `v20.x` or `v22.x`)  
   Check via: `node -v`
2. **npm:** `v9.x` or higher  
   Check via: `npm -v`
3. **MongoDB:** A running MongoDB instance (Local Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)  
   Verify local service is running: `mongod --version` or check Windows Services for "MongoDB Server".
4. **Git:** `git --version`

---

## 🚀 Step-by-Step Installation & Local Setup

### Step 1: Clone the Repository
```bash
git clone https://github.com/your-username/smart-farmer-procurement.git
cd smart-farmer-procurement
```

---

### Step 2: Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables:
   Copy `.env.example` to `.env`:
   - On Windows (PowerShell):
     ```powershell
     Copy-Item .env.example .env
     ```
   - On Linux / macOS / Git Bash:
     ```bash
     cp .env.example .env
     ```
   Default contents of `backend/.env`:
   ```env
   PORT=5000
   NODE_ENV=development
   FRONTEND_ORIGIN=http://localhost:5173
   MONGODB_URI=mongodb://127.0.0.1:27017/farmer_procurement
   JWT_SECRET=super_secret_procurement_key_2026_capstone_secure
   ```
   *(If you are using MongoDB Atlas, replace `MONGODB_URI` with your connection string).*

---

### Step 3: Seed the Database with Realistic Demo Data
Run the synthetic seed script to populate realistic Mandis (Khanna, Rajpura, Jagraon), crops with official MSPs (Wheat, Paddy, Mustard), time slots, and pre-configured test users:
```bash
npm run seed
```
*Output will confirm: "Database successfully populated with realistic demo dataset!"*

---

### Step 4: Frontend Setup
1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```

---

### Step 5: Start the Application

#### Option A: Single-Click Launcher (Windows)
If on Windows, you can double-click [`start.bat`](start.bat) in the project root to automatically start both servers and open the portal in your browser!

#### Option B: Manual Command Line
- **Terminal 1 (Backend API):**
  ```bash
  cd backend
  npm start
  ```
  *(Server starts on `http://localhost:5000`)*

- **Terminal 2 (Frontend Client):**
  ```bash
  cd frontend
  npm run dev
  ```
  *(Vite development server starts on `http://localhost:5173`)*

3. Open your browser and navigate to:  
   👉 **[http://localhost:5173](http://localhost:5173)**

---

## 👥 Pre-Seeded Demo Accounts (1-Click Logins)

The portal features a **"Demo Switcher"** button in the navigation bar and on the login page for instant persona switching:

| Role | Persona Name | Phone Number | Password | Scenario / Assigned Mandi |
| :--- | :--- | :--- | :--- | :--- |
| **Farmer** | Sardar Harjit Singh | `9876543210` | `password123` | Active Token `TK-002`, Waiting in queue at Khanna Mandi |
| **Farmer** | Smt. Balwinder Kaur | `9812345678` | `password123` | Active Token `TK-001`, Currently In-Service on Weighbridge #1 |
| **Procurement Officer**| Sh. Gurpreet Singh | `9876500001` | `password123` | Assigned to Khanna Central Mandi (Gate & Weighbridge Desk) |
| **State Admin** | Dr. Manmohan Singh | `9999900000` | `password123` | Joint Director Agriculture (Analytics, Forecast & Audit) |

---

## 📖 Step-by-Step User Guide (How to Use)

### 1. Farmer Workflow
1. **Sign In:**
   - Go to [http://localhost:5173/login](http://localhost:5173/login).
   - Enter `9876543210` / `password123` (or click **"Sardar Harjit Singh (Farmer)"** on the 1-click switcher).
2. **Farmer Dashboard:**
   - If you have an active booking, you will see a prominent **Active Mandi Token Card** with your token number (e.g. `TK-002`), current queue position, scheduled time window, and AI estimated waiting time ($\approx 20\text{ mins}$).
3. **Book a Procurement Slot:**
   - Click **"Book Mandi Slot"** in the navbar.
   - **Step 1:** Select your registered harvest (e.g., Wheat 120 Qtl).
   - **Step 2:** View **AI Recommended Mandis** ranked by distance, live queue delay, and open slots with factor explanations. Select a mandi.
   - **Step 3:** Select a date and an open slot. Observe the real-time capacity progress bar (e.g., `8 / 12 Slots Left`).
   - **Step 4:** Enter transport vehicle details (e.g., Tractor Trolley `PB-10-XX-1234`).
   - **Step 5:** Click **"Confirm Slot Reservation"**. Confetti celebration triggers and your unique token number is confirmed atomically.
4. **Register a New Crop:**
   - Click **"Crop Registration"** in the navbar.
   - Select commodity, acreage, expected yield in quintals, and Land Khasra number. Click Submit to verify.
5. **View & Print J-Form Slips:**
   - Go to **"Procurement Slips"**.
   - Click **"Print J-Form Slip"** next to any completed record to open the authentic Punjab Mandi Board Form-J certificate with official stamps and browser print dialog.
6. **Consult Kisan AI Assistant:**
   - Click **"Kisan AI Sahayak"** in the navbar.
   - Switch language to **ਪੰਜਾਬੀ (Punjabi)**, **हिन्दी (Hindi)**, or **English**.
   - Click any prompt pill or ask questions about your token status, official MSP rates, moisture limits, or DBT payment timelines.

---

### 2. Procurement Officer Workflow
1. **Sign In:**
   - Sign in as `9876500001` / `password123` (or click **"Sh. Gurpreet Singh (Mandi Officer)"**).
2. **Gate Arrival Check-In Desk:**
   - Go to the **"Gate Check-In"** tab on the Officer Desk.
   - Arriving tractor trolleys for today's slots appear in the list.
   - Search by token or phone number and click **"Verify & Check-In"**.
   - This records the arrival timestamp, advances status to `CHECKED_IN`, sends an SMS notification to the farmer, and updates the live mandi queue board.
3. **Weighbridge & Quality Grading Station:**
   - Switch to the **"Weighbridge & Quality"** tab.
   - Click **"Call to Weighbridge (Start Service)"** for the next farmer in line. Status advances to `IN_SERVICE`.
   - Enter **Gross Weight** (e.g. `6,500 kg`) and **Tare Weight** (e.g. `2,500 kg`). Net Weight auto-calculates (`4,000 kg = 40.0 Quintals`).
   - Enter digital moisture reading (e.g. `11.2%`), foreign matter percentage, and quality grade (Grade A / FAQ).
   - If moisture exceeds norms, specify weight deduction. The system calculates the net payout at official government MSP (e.g. ₹2,275/qtl).
   - Click **"Finalize & Issue Official Form-J"**. This issues the certified receipt and automatically queues the DBT payment record.
4. **DBT Payment Approval:**
   - Switch to the **"DBT Disbursement"** tab.
   - Review finalized procurement records. Click **"Disburse DBT"** to simulate official PFMS bank transfer.

---

### 3. State Administrator Workflow
1. **Sign In:**
   - Sign in as `9999900000` / `password123` (or click **"Dr. Manmohan Singh (State Admin)"**).
2. **State Oversight Dashboard:**
   - Review executive KPIs: Total Registered Farmers, Active Mandis, Volume Procured (Quintals), Total Value at MSP (₹), and Disbursed DBT Funds.
   - Inspect **Crop-wise Procurement Volume** charts.
   - Review the **7-Day AI Mandi Arrival & Capacity Strain Forecast** chart to identify upcoming peak bottlenecks.
3. **Security & Operational Audit Trail:**
   - View the immutable audit log table detailing every sensitive action: actor role, action event, target resource ID, IP address, and timestamp.

---

### 4. Live Mandi Queue Display Board
- Navigate to: **[http://localhost:5173/live-queue](http://localhost:5173/live-queue)**
- Designed for large LED monitors installed at Mandi entrance gates.
- Select any mandi (e.g. *Khanna Central Grain Mandi*).
- Displays a massive **NOW SERVING** token box, vehicle particulars, active certified weighbridge scale, and the real-time **Next in Queue** sequence.
- Updates dynamically via WebSocket without page refreshes.

---

## 🧠 AI & Intelligence Engine Breakdown

| AI Feature | Blueprint Section | Methodology | Fallback / Safety Mechanism |
| :--- | :--- | :--- | :--- |
| **Wait-Time Prediction** | Section 12.1 | Combines queue position, active certified weighbridges, baseline cycle duration (20 mins), and peak-hour arrival multipliers. | Provides clear uncertainty margin ($\pm 5\text{ mins}$) and never alters official slot schedules. |
| **Centre Recommendation** | Section 12.2 | Multi-criteria score: $0.35 \times \text{Dist} + 0.30 \times \text{Wait} + 0.20 \times \text{Unavail} + 0.15 \times \text{CapPressure}$. | Transparently explains scoring factors to the farmer. |
| **Demand Forecasting** | Section 12.4 | Heuristic time-series regression aggregating crop acreage registrations, booking rates, and weekend logistical adjustments. | Visualizes capacity strain percentage without modifying official mandi capacity. |
| **Multilingual Assistant** | Section 12.3 | Grounded in authenticated database records (tokens, payments) and statutory gazettes (CACP MSP, BIS moisture limits). | Strictly refuses to hallucinate; routes unanswerable queries to the Mandi In-Charge. |

---

## 📡 REST API Specification

Base prefix: `/api/v1`

### Authentication & Profile
- `POST /auth/register` - Register farmer/officer/admin
- `POST /auth/login` - Authenticate and retrieve JWT
- `GET /users/me` - Get current session profile & farmer details
- `PATCH /users/me` - Update allowed profile fields

### Crops & Registrations
- `GET /crops` - List active crops & MSP rates
- `POST /crop-registrations` - Submit harvest acreage registration
- `GET /crop-registrations` - List farmer crop registrations

### Mandis & Time Slots
- `GET /centres` - Search centres with live queue wait times
- `GET /centres/:id` - Detailed mandi specifications
- `GET /centres/:id/schedule` - Published capacity slots for crop/date
- `POST /officer/slots` - Create slot (Officer/Admin)
- `PATCH /officer/slots/:id` - Update slot capacity/status (Officer/Admin)

### Bookings & Live Queue
- `POST /bookings` - Concurrency-safe atomic capacity reservation (`Idempotency-Key` supported)
- `GET /bookings` - List own bookings (Farmer) or all bookings (Officer/Admin)
- `GET /bookings/:id` - Get booking record & token details
- `POST /bookings/:id/cancel` - Cancel booking and release slot capacity atomically
- `GET /centres/:id/queue` - Live mandi queue board payload
- `POST /officer/bookings/:id/check-in` - Gate check-in verification
- `POST /officer/bookings/:id/start-service` - Call token to weighbridge

### Procurement & DBT Payments
- `POST /officer/bookings/:id/finalize` - Record weighment, moisture check, issue J-Form, queue DBT payment
- `GET /procurement-records/:id` - Retrieve J-Form certificate
- `GET /payments` - List DBT payment ledger records
- `POST /officer/payments/:id/process` - Confirm DBT disbursement

### AI & Analytics
- `GET /ai/wait-estimate` - Waiting time prediction
- `GET /ai/recommend-centres` - Multi-criteria mandi recommendation
- `POST /ai/assistant` - Multilingual grounded assistant query
- `GET /admin/forecast` - 7-day demand and capacity load forecast
- `GET /admin/analytics` - State agricultural KPIs and charts
- `GET /admin/audit-logs` - Security and operational audit trail

---

## ❓ Troubleshooting & FAQ

### 1. `MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27017`
- **Cause:** MongoDB server is not running on your machine.
- **Solution:** 
  - On Windows: Open Services (`services.msc`), find **MongoDB Server**, and click **Start**. Alternatively run `net start MongoDB` in an administrative terminal.
  - Or update `backend/.env` with a cloud MongoDB Atlas connection URI (`mongodb+srv://...`).

### 2. Port `5000` or `5173` is already in use
- **Backend:** Change `PORT=5001` in `backend/.env` and update the proxy in `frontend/vite.config.js`.
- **Frontend:** Vite will automatically prompt to use another port (e.g. `5174`).

### 3. I want to reset the database to fresh sample data
- Run:
  ```bash
  cd backend
  npm run seed
  ```
  This clears all existing test entries and reseeds fresh demo accounts, tokens, and procurement certificates.

---

## 📄 License
This project was developed as a final-year software engineering capstone blueprint implementation. Open for educational and evaluation use.
