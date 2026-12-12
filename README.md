# CutMatch AI — Face-Shape & Personal Grooming Advisor

A full-stack Next.js (App Router, JavaScript, Tailwind CSS) web application that analyzes front-facing portraits to detect facial geometry, recommend tailored haircuts and beard/styling options, and produce actionable barber instructions in both **English** (exact clipper guards & taper specs) and **Roman Urdu**.

## Architecture & Stack

- **Framework**: Next.js 15 (App Router, JavaScript) + Tailwind CSS (Obsidian Dark Glassmorphism)
- **Database**: MongoDB with Mongoose (serverless cached connection via `global._mongoose`, `bufferCommands: false`)
- **Authentication**: JWT (`jose`, HS256) in `httpOnly` cookie (`cutmatch_token`) + `bcryptjs` password hashing (cost 10) + server-side Zod validation
- **Media Storage**: Cloudinary direct base64 upload (`secure_url`, zero local disk writes) + client-side HTML5 Canvas image compression (max 1280px width)
- **AI Engine**: Google Gemini Vision (`@google/generative-ai`, `gemini-2.5-flash`, JSON mode) with versioned prompt (`GROOMING_PROMPT_V1`) and strict Zod output enforcement (`GroomingOutputSchema`)

## Environment Setup

Copy `.env.example` to `.env.local` and populate all 7 variables:

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas / MongoDB connection string |
| `AUTH_SECRET` | Random secret string (min 16 characters) for JWT signing |
| `GEMINI_API_KEY` | Google AI Studio / Gemini API key |
| `GEMINI_MODEL` | Optional model override (defaults to `gemini-2.5-flash`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## API Endpoints

- `POST /api/auth/register` — Register a new user and issue `cutmatch_token` cookie
- `POST /api/auth/login` — Authenticate and issue `cutmatch_token` cookie
- `POST /api/auth/logout` — Clear authentication cookie
- `GET /api/profile`, `PUT /api/profile` — View and update grooming preferences
- `POST /api/scans` — Run the 7-step AI grooming pipeline (10 scans/day per-user rate limit)
- `GET /api/scans` — Paginated, searchable, filterable scan history strictly scoped to authenticated user
- `GET /api/scans/[id]`, `PATCH /api/scans/[id]`, `DELETE /api/scans/[id]` — Single scan view, feedback (`isTried`, `userRating`, `wasAccurate`), and deletion with strict ownership verification
- `GET /api/stats` — Total scans, daily quota usage, top face shape, tried looks count, average rating, and recent activity

## Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket (`.env*` is ignored by `.gitignore`, while `.env.example` is tracked).
2. Import the repository in Vercel.
3. Add all 7 environment variables from `.env.example` in Vercel Project Settings.
4. Deploy — the project builds cleanly with `next build` and uses serverless-safe database caching and Cloudinary uploads with zero local filesystem writes.
