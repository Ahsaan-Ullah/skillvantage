# Skillvantage

**Exchange skills. Gain an advantage.**

A non-monetary skill-exchange marketplace for university students: teach what you know, learn what you don't. No payments anywhere — every exchange is time-for-time.

## Run

```bash
# backend (http://localhost:5000)
cd backend
cp .env.example .env      # optional: add OPENROUTER_API_KEY for AI learning plans
npm install
npm run seed              # reset db/data.json to seed data (also auto-seeds on first start)
npm start

# frontend (http://localhost:5173, proxies /api to :5000)
cd frontend
npm install
npm run dev
```

End-to-end API test (needs a freshly seeded backend running): `cd backend && npm run e2e`.

## Design

Brand: **Skillvantage** logo (`frontend/src/components/Logo.jsx`, favicon in `frontend/public/favicon.svg`). Palette: primary `#0056D2`, primary-dark `#003E9C`, accent `#FF7A59` (match %, highlights), tint `#E8F0FF`, ink `#0B1B3F`, muted `#5B6478`, border `#E6E9F0`, page `#F8FAFC`. Solid primary buttons; a subtle primary→primary-dark gradient only on the hero and the chat launcher. Poppins headings + Inter body, lucide-react icons only (stroke 1.75; 18px inline, 20–22px in 40px tint tiles), DiceBear avatars, Recharts skill graph. Toasts, skeleton loaders and next-step empty states on every page; mobile hamburger + bottom nav. No emojis.

Routes: `/` home (public), `/marketplace` (public, filters via `?q=&category=&level=`), `/login` (`?mode=signup`), and `/matches`, `/dashboard`, `/profile` (log-in required).

## Ease of use

- **3-step onboarding** after sign-up (`/onboarding`): about you → "I can teach" → "I want to learn", with popular-skill chips and type-ahead; ends on your matches.
- **Quick demo login**: "Continue as Ayesha" / "Continue as Hamza" on the login page.
- **One-click swap**: "Request swap" pre-fills the skills that match; message optional with **AI write message** (`POST /api/ai/message`); confirm in a small modal.
- **Inline actions**: Accept / Reject on incoming cards and in the navbar **bell** (red badge = pending requests, refreshes live).
- **Status stepper** on every exchange card (Requested → Accepted → In progress → Completed) with the next action highlighted.
- **Best-match banner** on the home page after login, **instant global search** (skills + students) in the navbar, and empty states that always offer the next step.

## Features

1. **Login / sign up** — pick one of the 12 seeded students or sign up with name + email. Current user lives in `localStorage`. Profile page edits info and offered (with level) / desired skills.
2. **Marketplace** — grid of every offered skill with the students teaching it.
3. **Search & filter** — by skill or student name, category, and level.
4. **Matching** (`backend/utils/matching.js`) — `GET /api/matches/:userId`.
   - *Mutual*: you offer something they want **and** they offer something you want → 100 base, +10 per extra overlap (displayed score capped at 100, ranking uses the raw score).
   - *One-way*: only one direction overlaps → 40 base (+5 if you're the learner), +10 per extra overlap, capped at 70.
   - Each result includes `youTeach` / `youLearn` — the exact skills that swap.
5. **Exchange requests** — choose a skill you teach + one you learn + message; recipient accepts/rejects; either side marks an accepted exchange completed. On accept, a 4-week learning plan is generated (OpenRouter if configured, otherwise a template).
6. **Dashboard** — counts and lists for incoming/outgoing pending, accepted, completed (and declined).

### AI features (OpenRouter, backend only)

`backend/utils/ai.js` calls OpenRouter with `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` from `.env` (20–30 s timeout). The key never reaches the browser. Every AI element shows a ✨ **AI** badge; when the AI fails, each feature falls back gracefully and the badge reads **AI off**.

- **SkillBot** — floating chat (bottom-right), English + Roman Urdu, quick-question chips, suggested students as mini cards with **Send request**. `POST /api/ai/chat {userId, message, history?}` → `{reply, suggestedStudentIds, suggestedStudents, intent, ai}`. Fallback: matching-engine suggestions.
- **AI Swap Plan** — generated automatically when an exchange is accepted; 4 weeks with a session in each direction every week; **Regenerate** button on the card. `POST /api/ai/plan/:exchangeId {actorId}` → saved in `exchange.aiPlan`. Fallback: template plan.
- **Profile helper** — "Tell us about yourself" → **Suggest skills with AI** → one-click add (or Add all). `POST /api/ai/suggest-skills {userId, about}`. Fallback: message to add skills manually.

Demo scenario: log in as **Ayesha Khan** (offers Graphic Designing, wants Python) → Matches shows **Hamza Ali** as a 100% mutual match.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/api/students`, `/api/students/:id` | |
| POST | `/api/students` | `{name, email, ...}` — unique email |
| PUT | `/api/students/:id` | partial update, incl. skill lists |
| GET | `/api/matches/:userId` | sorted matches |
| GET | `/api/exchanges?userId=` | |
| GET | `/api/exchanges/dashboard/:userId` | `{counts, incoming, outgoing, accepted, completed, rejected}` |
| POST | `/api/exchanges` | `{fromId, toId, offeredSkill, requestedSkill, message}` |
| PATCH | `/api/exchanges/:id/status` | `{status, actorId}` — accept/reject by recipient (pending only); complete by either (accepted only) |

Data is stored in `backend/db/data.json` (git-ignored, created from `db/seedData.js`).
