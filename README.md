# CivicFix — Community Complaint Submission & Tracking Portal

**Lenovo LEAP Capstone Project** · Aligned with **UN SDG 11: Sustainable Cities and Communities**

CivicFix is a full-stack civic-tech web application that enables citizens to report local neighborhood issues (potholes, streetlight outages, waste overflow, water leaks, park safety, and pollution), track resolution progress transparently, and discover category-specific municipal helplines and sustainability tips. Municipal administrators can monitor city-wide metrics on an interactive dashboard and update ticket statuses with official notes.

---

## Project Overview & SDG 11 Alignment

Urban communities thrive when residents and local governments have a clear, transparent channel to address everyday infrastructure problems. CivicFix directly supports **United Nations Sustainable Development Goal 11 (Make cities and human settlements inclusive, safe, resilient, and sustainable)**:

| SDG 11 Target | How CivicFix Contributes |
|---|---|
| **11.2 — Safe Transport & Mobility** | Tracking potholes, broken walkways, and faded zebra crossings helps keep roads safer for pedestrians, cyclists, and public transit commuters. |
| **11.5 — Resilience & Water Management** | Early reporting of main-line water leaks and clogged storm drains prevents treated water loss and seasonal urban waterlogging. |
| **11.6 — Environmental Impact & Air Quality** | Rapid waste-management alerts and dust/noise reporting reduce urban pollution and promote segregation/composting habits. |
| **11.7 — Safe, Inclusive Public Spaces** | Maintaining streetlights and neighborhood parks improves safety after dark for women, students, and senior citizens. |

---

## Key Features

1. **User Registration & Authentication**
   - Sign up and login pages with client-side and server-side validation.
   - Secure password hashing with `bcryptjs` and session handling via `jsonwebtoken` (JWT stored in both `httpOnly` cookie and `Authorization: Bearer` header).
   - **Role-Based Access Control (RBAC):**
     - **Citizen:** Submit complaints, track status timelines, filter "My Reports", and delete their own `Pending` reports.
     - **Admin:** View all city-wide complaints, update statuses (`Pending` → `In Progress` → `Resolved`) with official resolution notes, and delete tickets if needed.

2. **Complaint Submission Form**
   - Structured form with Title, Category, Location/Landmark, Priority (`Low`, `Medium`, `High`, `Critical`), and Detailed Description.
   - Auto-generates unique tracking reference IDs (e.g., `CF-2026-0009`).
   - Persists every submission and status change in SQLite (`complaints` + `complaint_history` tables).

3. **Data Dashboard**
   - Summary KPI cards: **Total Complaints**, **Pending**, **In Progress**, **Resolved**, and resolution rate percentage.
   - Two responsive retina-scaled HTML5 Canvas charts (**Complaints by Category** bar chart & **Status Breakdown** doughnut chart). *(No external chart CDN required—works offline!)*
   - Filterable table by **search keyword**, **category**, **status**, and **My Reports** toggle.
   - Detail modal with chronological status timeline, relevant helpline shortcut, and admin update controls.

4. **Resource Recommendation Section**
   - Live sidebar on the **Report Issue** page dynamically updates based on the selected complaint category.
   - Dedicated **Civic Resources** page with category tabs showing municipal helplines, reporting tips, and SDG 11 sustainability guidelines.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, CSS3 (custom responsive design system), Vanilla JavaScript (ES6+), HTML5 Canvas Charts |
| **Backend** | Node.js, Express.js (REST API) |
| **Authentication** | JWT (`jsonwebtoken`), Password Hashing (`bcryptjs`) |
| **Database** | SQLite via Node.js built-in `node:sqlite` (`DatabaseSync`, persisted to `data/civicfix.db`) |
| **Config** | `dotenv`, `cors` |

> **Why SQLite instead of MongoDB?**  
> SQLite runs locally **out of the box with zero external database server installation**, making grading and local testing effortless. The data layer lives cleanly inside `config/db.js` and `routes/complaints.js`, so migrating to MongoDB Atlas (with Mongoose) later only requires swapping the repository queries.

---

## Project Structure

```text
Capstone_Project/
├── config/
│   └── db.js               # SQLite connection, schema creation & reference ID generator
├── data/
│   ├── civicfix.db         # Auto-created and seeded on first start (gitignored)
│   └── resources.js        # Categories, helplines & SDG 11 sustainability tips
├── middleware/
│   └── auth.js             # JWT verification & role-based authorization middleware
├── public/
│   ├── css/styles.css      # Responsive civic-tech design system
│   ├── js/                 # Modular frontend scripts (api, charts, home, auth, submit, dashboard, resources)
│   ├── index.html          # Homepage with live City Pulse snapshot
│   ├── login.html          # Login page (with demo quick-fill buttons)
│   ├── register.html       # Citizen registration page
│   ├── submit.html         # Complaint submission + live resource recommendations
│   ├── dashboard.html      # Data dashboard, charts, filters & admin controls
│   └── resources.html      # Dedicated civic helplines & SDG 11 guide
├── routes/
│   ├── auth.js             # Register, login, logout, current user endpoints
│   ├── complaints.js       # CRUD, stats & admin status update endpoints
│   └── resources.js        # Civic helplines & metadata endpoints
├── scripts/
│   └── seed.js             # Seeds 3 demo users & 8 realistic sample complaints
├── .env.example            # Environment variable template
├── package.json
├── server.js               # Express entry point
└── README.md
```

---

## Setup & Run Instructions

### Prerequisites
- **Node.js v22.5+ or v24+** (includes built-in `node:sqlite` — no C++ compiler or database service needed)
- **npm** (bundled with Node.js)

### 1. Install Dependencies
```bash
npm install
```
*(Note on Windows PowerShell if script execution is restricted: use `npm.cmd install`.)*

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and update `JWT_SECRET` with a strong random value:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Environment variables used:
| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Port the Express server listens on |
| `NODE_ENV` | `development` | Set to `production` when deploying over HTTPS |
| `JWT_SECRET` | *(required in prod)* | Secret key used to sign/verify JWT tokens |
| `DB_PATH` | `./data/civicfix.db` | Local path for the SQLite database file |

### 3. Seed Sample Data *(Optional — runs automatically on first boot)*
```bash
npm run seed
```
This idempotently seeds **8 realistic sample complaints** across all 6 categories and all 3 statuses (3 Pending, 2 In Progress, 3 Resolved) so the dashboard looks populated immediately.

### 4. Start the Application
```bash
npm start
```
Then open **[http://localhost:3000](http://localhost:3000)** in your browser.

For development with auto-reload:
```bash
npm run dev
```

---

## Demo Accounts (Seeded for Testing & Screenshots)

| Role | Email | Password | Capabilities |
|---|---|---|---|
| **Citizen** | `citizen@civicfix.local` | `Citizen@123` | Submit complaints, filter "My Reports", delete own Pending complaints |
| **Admin** | `admin@civicfix.local` | `Admin@123` | View all reports, change status, add official resolution notes, delete any report |

*(You can also click **Use Citizen Demo** or **Use Admin Demo** on the Login page to auto-fill credentials.)*

> Public registration (`/register`) always assigns the `citizen` role to prevent unauthorized privilege escalation.

---

## API Endpoints

### Health & Metadata
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database health check |
| `GET` | `/api/resources` | Public | List categories, priorities, statuses, and all civic resources |
| `GET` | `/api/resources/:category` | Public | Fetch helplines & SDG 11 tips for a specific category |

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new citizen account & issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate citizen/admin & issue JWT |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Required | Return currently authenticated user profile |

### Complaints
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/complaints/stats` | Optional | Dashboard totals, resolution rate & category/status/priority counts (`?mine=true` supported) |
| `GET` | `/api/complaints` | Optional | List complaints with filters: `?category=`, `?status=`, `?priority=`, `?search=`, `?mine=true`, `?limit=` |
| `GET` | `/api/complaints/:id` | Public | Single complaint detail with chronological status history |
| `POST` | `/api/complaints` | Required | Submit a new civic complaint (initial status: `Pending`) |
| `PATCH` | `/api/complaints/:id/status` | **Admin only** | Update complaint status & optional official admin note |
| `DELETE` | `/api/complaints/:id` | Owner (`Pending`) or Admin | Delete a complaint record |

---

## Recommended Pages for Capstone Screenshots

1. **Homepage (`/`)** — Hero banner, SDG 11 badge, Live City Pulse card, focus categories, and recent community feed.
2. **Login & Registration (`/login`, `/register`)** — Modern split-panel auth screens with validation and quick demo buttons.
3. **Complaint Submission (`/submit`)** — Clean form paired with the live **Smart Resource Recommendation** sidebar.
4. **Data Dashboard (`/dashboard`)** — KPI summary cards, Category Bar Chart, Status Doughnut Chart, filterable table, and Admin detail modal with status timeline.
5. **Civic Resources (`/resources`)** — Interactive category tabs with municipal helplines and sustainability guides.

---

## Future Scope

- **Geolocation & Interactive Map Pinning:** Let citizens drop GPS pins on a Leaflet/OpenStreetMap view and visualize complaint hotspots as a heatmap.
- **Photo & Video Evidence Uploads:** Allow before/after image attachments so municipal teams verify issues faster and citizens confirm fixes.
- **AI Auto-Categorization & Duplicate Detection:** Automatically classify issue descriptions into categories/priorities and flag duplicate reports within the same radius.
- **Real-Time Notifications:** Email, SMS, or WhatsApp alerts when a complaint moves from `Pending` → `In Progress` → `Resolved`.
- **Mobile App / PWA:** Installable Progressive Web App with offline draft saving and push notifications for field crews.
- **MongoDB / PostgreSQL Cloud Migration:** Move storage to a managed cloud database for multi-city scale and SLA escalation analytics.

---

## License

Built for the **Lenovo LEAP Web Development Capstone Project**. Licensed under the MIT License.

