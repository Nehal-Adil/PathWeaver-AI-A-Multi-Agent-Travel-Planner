<div align="center">

# ✈️ PathWeaver AI

### _A Multi-Agent AI Travel Planner & Curated Itinerary Builder_

[![License](https://shields.io)](LICENSE)
[![Python](https://shields.io)](https://python.org)
[![FastAPI](https://shields.io)](https://tiangolo.com)
[![React](https://shields.io)](https://react.dev)
[![PostgreSQL](https://shields.io)](https://postgresql.org)
[![Tailwind CSS](https://shields.io)](https://tailwindcss.com)

**Plan smarter, travel effortlessly.** PathWeaver AI coordinates specialized autonomous AI agents—handling flights, hotels, and local experiences—to weave together personalized, end-to-end travel itineraries you can save to your account and export as a clean PDF.

[Features](#-features) • [Architecture](#-how-it-works) • [Tech Stack](#-tech-stack) • [Project Structure](#-project-structure) • [Getting Started](#-getting-started)

</div>

![PathWeaver AI Preview](frontend/src/assets/img2.png)

![PathWeaver AI Preview](frontend/src/assets/img1.png)

![PathWeaver AI Preview](frontend/src/assets/img3.png)

---

## ✨ Features

- **🤖 Multi-Agent Collaborative Planning:** Specialized AI agents (Flight Agent, Hotel Agent, Itinerary Coordinator) work together to research routes, accommodations, and daily schedules tailored to your preferences and budget.
- **📄 One-Click PDF Itinerary Export:** Generates a structured, curated travel plan in downloadable PDF format so you can access your bookings, schedules, and recommendations offline on the go.
- **💾 Persistent Trip History:** Automatically saves your generated itineraries and conversation history to PostgreSQL once signed in, letting you revisit or refine trips anytime.
- **🔐 Secure Authentication:** Supports both **Google OAuth 2.0** one-click sign-in and email/password registration with `HttpOnly` session cookies and Zod schema validation.
- **🎨 Editorial UI & Interactive Showcase:** Built with a warm, high-contrast editorial aesthetic (`Lora` & `DM Sans`), responsive Tailwind CSS v4 styling, and accessible Radix UI primitives.

---

## 🧠 How It Works

```text
User Prompt ("5 days in Kyoto under $1,500")
       │
       ▼
┌──────────────────────────────────────────┐
│        FastAPI Orchestrator              │
└──────┬───────────────────────────┬───────┘
       │                           │
       ▼                           ▼
┌──────────────┐           ┌──────────────┐
│ Flight Agent │           │ Hotel Agent  │
└──────┬───────┘           └───────┬──────┘
       │                           │
       └─────────────┬─────────────┘
                     ▼
        ┌─────────────────────────┐
        │   Itinerary Synthesizer │
        └────────────┬────────────┘
                     │
         ┌───────────┴───────────┐
         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│ PostgreSQL Save │     │   PDF Export    │
└─────────────────┘     └─────────────────┘
```

---

## 🛠️ Tech Stack

### Frontend

- **Framework:** React 18 + TypeScript + Vite
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn/ui, Lucide Icons
- **Forms & Validation:** React Hook Form + Zod
- **Routing & Auth:** React Router v6, `@react-oauth/google`

### Backend & Infrastructure

- **API Framework:** FastAPI (Python) managed with `uv`
- **Database & Persistence:** PostgreSQL (user accounts, session management, saved trips)
- **Security:** Argon2 / Bcrypt password hashing, Google ID token verification, `HttpOnly` cookies
- **Deployment:** Docker & Docker Compose ready

---

## 📂 Project Structure

```text
PathWeaver-AI-A-Multi-Agent-Travel-Planner/
├── frontend/                   # React + TypeScript + Vite client
│   └── src/
│       ├── components/         # Reusable UI primitives, Navbar, Layout & ProtectedRoute
│       ├── context/            # AuthContext for session & Google OAuth state
│       ├── pages/              # LandingPage, AuthPage, and ChatPage
│       └── App.tsx             # Client-side routing configuration
├── src/                        # FastAPI backend & AI agent orchestration
│   ├── app.py                  # FastAPI application entry point & middleware
│   ├── backend.py              # Multi-agent workflow & PDF itinerary generation
│   └── auth.py                 # PostgreSQL user auth, Google OAuth & session cookies
├── docker-compose.yml          # Containerized Postgres & app services
├── pyproject.toml              # Python dependencies (managed via uv)
├── .env.sample                 # Environment variable template
└── LICENSE                     # Apache-2.0 License
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.11+** and [`uv`](https://astral.sh)
- **Node.js 18+** and `npm`
- **PostgreSQL** (or Docker via `docker-compose.yml`)
- **Google OAuth Client ID** & **LLM API Key(s)**

### 1. Clone the Repository

```bash
git clone https://github.com
cd PathWeaver-AI-A-Multi-Agent-Travel-Planner
```

### 2. Configure Environment Variables

Copy `.env.sample` to `.env` in the root directory and fill in your credentials:

```bash
cp .env.sample .env
```

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/pathweaver

# Authentication & Security
GOOGLE_CLIENT_ID=://googleusercontent.com
SECRET_KEY=your-super-secret-session-key

# LLM / Travel API Keys
OPENAI_API_KEY=your-llm-api-key
```

_(Also create `frontend/.env` with `VITE_GOOGLE_CLIENT_ID=://googleusercontent.com`.)_

### 3. Start the Backend (FastAPI)

```bash
uv sync
uv run uvicorn src.app:app --reload --port 8000
```

### 4. Start the Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api` requests to your FastAPI server at `http://127.0.0.1:8000`.

---

## 🐳 Docker Setup (Optional)

To spin up the database and services using Docker Compose:

```bash
docker-compose up --build
```

---

## 📄 License

This project is licensed under the **Apache License 2.0** — see the [LICENSE](LICENSE) file for details.
