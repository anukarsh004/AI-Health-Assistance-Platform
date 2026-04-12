# MedAssist AI — Health Assistance Platform

Full-stack AI-Powered Health Assistance Platform with Supabase backend and PostgreSQL database. Deployable on Netlify.

## Features

- **Dashboard** — Real-time overview with patient stats and revenue
- **Patient Management** — Full CRUD with search (stored in PostgreSQL)
- **AI Consultation** — Speech-to-text + NLP-powered medical entity extraction
- **Billing & Invoices** — Invoice generation with payment tracking
- **AI Chatbot** — Symptom checker, appointment booking, health advice
- **Appointments** — Schedule, confirm, and manage appointments
- **Reports** — View consultation reports
- **Authentication** — Supabase Auth (email + password)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, Vanilla JavaScript |
| **Backend** | Supabase (PostgreSQL + REST API + Auth) |
| **Database** | PostgreSQL (Supabase hosted) |
| **NLP Engine** | Custom JavaScript medical text processing |
| **Speech** | Web Speech API |
| **Hosting** | Netlify (static) |

## Setup

### 1. Create Supabase Project (Free)
1. Go to [supabase.com](https://supabase.com) → Sign up → **New Project**
2. Choose a name and set a database password
3. Wait for the project to be created

### 2. Create Database Tables
1. In Supabase Dashboard → **SQL Editor**
2. Paste the contents of `supabase-schema.sql`
3. Click **Run** — this creates all tables, policies, and triggers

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
├── css/style.css           # Design system (dark theme)
├── js/
│   ├── supabase-config.js  # Supabase credentials
│   ├── db.js               # Database layer (Supabase)
│   ├── nlp-engine.js       # Medical NLP processing
│   ├── chatbot.js          # AI chatbot logic
│   ├── pages.js            # Page renderers
│   └── app.js              # Router, auth, controllers
├── supabase-schema.sql     # Database schema (run in Supabase)
├── netlify.toml            # Netlify config
└── _redirects              # SPA routing
```
