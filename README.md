# Skillvantage — Exchange skills. Gain an advantage.

## Demo Video


https://github.com/user-attachments/assets/e25e3022-46f0-4692-9f91-1e3d6e3ace21


**[Watch the demo video (MP4, 27 MB)](https://github.com/Ahsaan-Ullah/skillvantage/blob/main/demo/skillvantage-demo.mp4)**: the file is in this repo at [`demo/skillvantage-demo.mp4`](demo/skillvantage-demo.mp4).

Smaller web version (9 MB, 720p): [`demo/skillvantage-demo-web.mp4`](demo/skillvantage-demo-web.mp4) · Backup link: [Google Drive](https://drive.google.com/file/d/1BV3Dj9zjri_NBYiBLEZgrGFKtRz07Kjn/view?usp=sharing)

**Skillvantage is a free, non-monetary marketplace where university students trade skills time-for-time: you teach what you know and learn what you don't, matched automatically and guided by AI.**

![Skillvantage home page](docs/screenshots/home.png)

## Problem

Students want to pick up practical skills (Python, design, video, languages) but tutoring costs money, and the classmate who could teach them is hard to find. Many of those classmates want to learn something in return. Skillvantage connects these students, finds the pairs where **both** sides benefit, and helps them actually complete the exchange. No payments exist anywhere in the product.

## Features — mandatory requirements

| Requirement | What we built | Where |
|---|---|---|
| **Student Profile** | Sign up with name and email, or log in by picking a student. A 3-step onboarding wizard covers name and department, then "I can teach" (with level), then "I want to learn". It has popular-skill chips and type-ahead. The profile page lets students edit info and add or remove offered skills (with level) and desired skills. | `/login`, `/onboarding`, `/profile` · `routes/students.js` |
| **Skill Marketplace** | A grid of every offered skill with the student teaching it, their level, what they want in return, a "Free swap" badge and a one-click **Request swap** button. | `/marketplace`, home page |
| **Search and Filter** | Search by skill or student name, with a category sidebar and level filter, all kept in the URL. Global navbar search shows instant skill and student suggestions with keyboard navigation. | `/marketplace?q=&category=&level=` · `GlobalSearch.jsx` |
| **Skill Matching** | `utils/matching.js` scores every student against the current user. **Mutual** means A teaches what B wants *and* B teaches what A wants: 100 base, +10 per extra overlap. **One-way** matches score lower (capped at 70). Results list the exact skills that swap. Ayesha and Hamza are a 100% mutual match. | `GET /api/matches/:userId` · `/matches` |
| **Exchange Requests** | Send a request with the skill you teach, the skill you learn and an optional message (or **AI write message**). The receiver accepts or rejects it, either side marks it completed. All rules are validated on both backend and frontend. | `ExchangeModal.jsx` · `routes/exchanges.js` |
| **Exchange Dashboard** | Counts plus a Kanban board (Pending incoming/outgoing, Accepted, Completed, Declined). Each card has a status stepper (Requested → Accepted → In progress → Completed) with the next action highlighted. A navbar bell shows a pending-request badge with inline Accept/Reject. | `/dashboard` · `NotificationBell.jsx` |
| **User Interface** | Responsive React + Tailwind UI in the Skillvantage brand. Mobile hamburger menu and bottom nav, toasts for every success and error, skeleton loaders, and empty states that always offer the next step. lucide icons only, no emojis. | all pages |

## AI features (OpenRouter)

All AI calls run **on the backend only**: the API key never reaches the browser. `backend/utils/ai.js` sends a `POST https://openrouter.ai/api/v1/chat/completions` request with `Authorization: Bearer OPENROUTER_API_KEY` and the model from `OPENROUTER_MODEL`. Each call has a 20–30 s timeout, reads JSON out of the model's reply, and strips any emojis. If the key is missing or a call fails, every feature falls back to a non-AI answer and the UI marks it **AI off**.

| Feature | Endpoint | What it does | Fallback |
|---|---|---|---|
| **SkillBot chat** | `POST /api/ai/chat {userId, message, history?}` | Floating assistant that understands **English and Roman Urdu**. The model gets the user's profile, precomputed matches and a compact list of all students and skills, then returns `{reply, suggestedStudentIds, intent}`. Suggested students appear as cards with a match ring and a **Request swap** button. | Suggestions from the matching engine |
| **AI swap plan** | `POST /api/ai/plan/:exchangeId {actorId}` | Generated when an exchange is accepted: a 4-week plan with one session **in each direction** every week, plus tips. Shown on the exchange card with a **Regenerate** button. | Template 4-week plan |
| **AI profile helper** | `POST /api/ai/suggest-skills {userId, about}` | "Tell us about yourself" → suggested skills to teach (with level) and to learn, each mapped to our categories. Add one with a click, or use **Add all**. | Message asking the user to add skills manually |
| **AI request message** | `POST /api/ai/message {fromId, toId, offeredSkill, requestedSkill}` | Writes a short, friendly swap request inside the request modal. | Template message |

## Tech stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, lucide-react icons, Recharts (skill graph), react-markdown (chat), DiceBear avatars
- **Backend:** Node.js, Express 5, JSON-file storage, cors, dotenv
- **AI:** OpenRouter Chat Completions (default model `anthropic/claude-haiku-5.5`)
- **Testing:** API end-to-end script (`npm run e2e`) plus browser checks during development

## Folder structure

```
.
├── backend/
│   ├── db/            store.js (JSON file store), seedData.js (12 students, 3 exchanges), seed.js
│   ├── routes/        students.js, matches.js, exchanges.js, ai.js
│   ├── utils/         matching.js, ai.js (OpenRouter client), validate.js, constants.js, id.js
│   ├── scripts/       e2e.mjs (Ayesha ⇄ Hamza end-to-end test)
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── public/        favicon.svg
│   └── src/
│       ├── pages/       Home, Marketplace, Matches, Dashboard, Profile, Onboarding, Login
│       ├── components/  Logo, Layout (navbar/footer), SkillBot, ExchangeModal, NotificationBell,
│       │                GlobalSearch, Cards, SkillGraph, Toast, ui
│       ├── lib/         skills.js, useStudents.js, useExchangeActions.js
│       └── api.js, auth.jsx, validate.js, constants.js, index.css
└── docs/screenshots/
```

## Setup

Requires Node.js 20+.

### One-click start (Windows)

Double-click **`onefile.bat`** in the project root. It checks Node.js, installs dependencies on first run, creates `backend/.env` from the example if missing, starts the backend (port 5000) and frontend (port 5173) in their own windows, waits until both respond and opens http://localhost:5173. Run `onefile.bat reset` to also restore the fresh demo data. Close the two server windows to stop.

### Manual setup

**Backend** (http://localhost:5000)

```bash
cd backend
npm install
cp .env.example .env      # Windows: copy .env.example .env
# edit .env and set OPENROUTER_API_KEY and OPENROUTER_MODEL (e.g. anthropic/claude-haiku-5.5)
npm start
```

Data lives in `backend/db/data.json`, which is created from the seed on first start. `npm run seed` resets it.

**Frontend** (http://localhost:5173, proxies `/api` to the backend)

```bash
cd frontend
npm install
npm run dev
```

Optional: with the backend running on fresh seed data, `cd backend && npm run e2e` runs the API end-to-end test.

## Demo accounts

On the login page, use **Quick demo login**:

| Account | Teaches | Wants to learn |
|---|---|---|
| **Ayesha Khan** (NUST) | Graphic Designing, Canva | Python Programming |
| **Hamza Ali** (FAST-NUCES Lahore) | Python Programming, Git & GitHub | Graphic Designing |

They are a **100% mutual match**. Suggested walkthrough:

1. Log in as Ayesha. The home page banner shows Hamza as your best match.
2. Click **Request swap**, then **AI write message**, then **Confirm request**.
3. Log in as Hamza. The bell shows 1 request. **Accept** it there, and the AI swap plan is generated.
4. On the dashboard, follow the stepper and click **Mark completed**.

Ten more seeded Pakistani university students and three sample exchanges (pending, accepted, completed) are also included.

## Screenshots

| | |
|---|---|
| **Home: best match and hero** ![Home](docs/screenshots/home.png) | **Skill marketplace with filters** ![Marketplace](docs/screenshots/marketplace.png) |
| **Matches with match %** ![Matches](docs/screenshots/matches.png) | **One-click swap with AI message** ![Swap request](docs/screenshots/swap-request.png) |
| **Exchange dashboard: stepper and AI plan** ![Dashboard](docs/screenshots/dashboard.png) | **SkillBot AI chat** ![SkillBot](docs/screenshots/skillbot.png) |
| **Login with demo accounts** ![Login](docs/screenshots/login.png) | **Mobile** ![Mobile](docs/screenshots/mobile-home.png) |

## API reference

| Method | Path | Notes |
|---|---|---|
| GET | `/api/students`, `/api/students/:id` | |
| POST | `/api/students` | `{name, email, ...}` — unique email |
| PUT | `/api/students/:id` | partial update, including skill lists |
| GET | `/api/matches/:userId` | sorted matches with `matchType`, `score`, `youTeach`, `youLearn` |
| GET | `/api/exchanges?userId=` | |
| GET | `/api/exchanges/dashboard/:userId` | `{counts, incoming, outgoing, accepted, completed, rejected}` |
| POST | `/api/exchanges` | `{fromId, toId, offeredSkill, requestedSkill, message}` |
| PATCH | `/api/exchanges/:id/status` | `{status, actorId}` — recipient accepts or rejects (pending only); either side completes (accepted only) |
| POST | `/api/ai/chat`, `/api/ai/plan/:id`, `/api/ai/suggest-skills`, `/api/ai/message` | see AI features |
