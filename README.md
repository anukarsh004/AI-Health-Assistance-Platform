# MedAssist AI — Health Assistance Platform

Full-stack AI-Powered Health Assistance Platform with Supabase backend and PostgreSQL database. Deployable on Netlify.

## Features

- **Dashboard** — Real-time overview with patient stats, revenue, and weekly activity chart
- **Patient Management** — Full CRUD with search (stored in PostgreSQL)
- **AI Consultation** — Speech-to-text + NLP-powered medical entity extraction
- **Billing & Invoices** — Invoice generation with payment tracking & printable tax invoices
- **AI Chatbot** — Symptom checker, appointment booking, health advice
- **Appointments** — Schedule, confirm, and manage appointments
- **Reports & Analytics** — Interactive charts (consultation trends, diagnosis breakdown, status distribution) + data tables
- **PDF Generation** — Professional prescriptions & tax invoices (print-ready)
- **Multi-Language** — English / Hindi (i18n) support across all pages
- **Doctor Profile** — Customizable doctor profile and clinic settings (persisted to Supabase)
- **Authentication** — Supabase Auth (email + password) with Row Level Security

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Backend** | Supabase (PostgreSQL + REST API + Auth) |
| **Database** | PostgreSQL (Supabase hosted) |
| **Charts** | Chart.js 4.x |
| **NLP Engine** | Custom JavaScript medical text processing |
| **Speech** | Web Speech API |
| **Fonts** | Inter, Outfit, Noto Sans Devanagari |
| **Icons** | Font Awesome 6.x |
| **Hosting** | Netlify (static) |

## Setup

### 1. Create Supabase Project (Free)
1. Go to [supabase.com](https://supabase.com) → Sign up → **New Project**
2. Choose a name and set a database password
3. Wait for the project to be created

### 2. Create Database Tables
1. In Supabase Dashboard → **SQL Editor**
2. Paste the contents of `supabase-schema.sql`
3. Click **Run** — this creates all tables, RLS policies, indexes, and triggers

### 3. Configure the App
1. Go to Supabase → **Settings → API**
2. Copy your **Project URL** and **anon public key**
3. Open `js/supabase-config.js` and replace:
   ```js
   const SUPABASE_URL = 'your-project-url';
   const SUPABASE_ANON_KEY = 'your-anon-key';
   ```

### 4. Deploy on Netlify
1. Push to GitHub: `git add -A && git commit -m "Full stack app" && git push`
2. Go to [netlify.com](https://netlify.com) → **New Site** → Import from Git
3. Select your repo → Deploy (no build command needed)

### 5. Enable Auth (Important!)
In Supabase Dashboard → **Authentication → Settings**:
- Set **Site URL** to your Netlify URL (e.g., `https://your-app.netlify.app`)
- Under **Email Auth**, ensure "Enable Email Signup" is ON

## Project Structure

```
├── index.html              # Main SPA shell
├── css/style.css           # Design system (premium dark theme)
├── js/
│   ├── supabase-config.js  # Supabase credentials
│   ├── i18n.js             # Internationalization (English/Hindi)
│   ├── db.js               # Database layer (Supabase CRUD)
│   ├── nlp-engine.js       # Medical NLP text processing
│   ├── chatbot.js          # AI chatbot (symptom checker + booking)
│   ├── pdf-generator.js    # Prescription & invoice PDF generation
│   ├── pages.js            # Page renderers (UI templates)
│   └── app.js              # Router, auth, charts, controllers
├── supabase-schema.sql     # Database schema + RLS policies
├── netlify.toml            # Netlify config
└── _redirects              # SPA routing
```

## Security & Architecture

- **Row Level Security (RLS)** — Every table is protected; authenticated doctors only see their own securely isolated data.
- **XSS Prevention** — All dynamic content is aggressively sanitized via a custom `escapeHtml()` function that encodes all quotes (`"` and `'`) to prevent attribute injection payloads.
- **Speech UI** — The Web Speech API implements interactive pulse animations to reassure users, with fallback handlers for non-supported browsers.
- **Input Validation** — Client-side HTML form constraints + Database-level constraints are applied consistently.
- **Error Sanitization** — Internal DB errors are sanitized locally to prevent technical system details from leaking to the UI.

---
*Built as a fully robust, production-grade template for independent medical practices.*
