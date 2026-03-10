# Personal Task Manager (Supabase + Prisma + Google Calendar)

A full-stack personal productivity app built with Next.js App Router and TypeScript.
Tasks are stored in Supabase PostgreSQL (via Prisma ORM) and synchronized with Google Calendar events.

## Project Overview

- Sign in with Google using NextAuth.js
- Create, edit, complete, and delete tasks from the dashboard
- Persist tasks in Supabase PostgreSQL
- Sync each task with Google Calendar using `googleEventId`

## Tech Stack

- Framework: Next.js (App Router)
- Language: TypeScript
- Auth: NextAuth.js + Prisma Adapter + Google OAuth
- Database: Supabase PostgreSQL
- ORM: Prisma
- Styling: Tailwind CSS
- Calendar API: Google Calendar REST API
- Deployment: Vercel

## Architecture (Explanation)

```text
Browser (Dashboard UI)
  -> Next.js App Router (pages + API routes)
    -> /api/tasks (CRUD)
      -> Prisma Client
        -> Supabase PostgreSQL (Task + Auth tables)
      -> Google Calendar REST API (create/update/delete event)
```

- Database is the source of truth for task listing.
- Google Calendar is synchronized during task mutations:
  - create: Google event -> save DB with `googleEventId`
  - update: update DB -> update Google event using `googleEventId`
  - delete: delete DB -> delete Google event using `googleEventId`

## Database Schema

`prisma/schema.prisma` includes:

- `Task`
- NextAuth models: `User`, `Account`, `Session`, `VerificationToken`

Task model:

```prisma
model Task {
  id            String   @id @default(cuid())
  title         String
  description   String?
  deadline      DateTime
  isCompleted   Boolean  @default(false)
  category      String?
  googleEventId String?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

## Google Calendar Sync Workflow

1. Create task (`POST /api/tasks`)
   - Create Google Calendar event
   - Save task in DB with returned `googleEventId`
2. Read tasks (`GET /api/tasks`)
   - Fetch from DB only
3. Update task (`PATCH /api/tasks/[id]`)
   - Update DB record
   - Update Google event by `googleEventId`
4. Delete task (`DELETE /api/tasks/[id]`)
   - Delete DB record
   - Delete Google event by `googleEventId`

## API Endpoints

- `POST /api/tasks`
- `GET /api/tasks`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id`
- `GET|POST /api/auth/[...nextauth]`

## Folder Structure

```text
app/
  api/
    auth/[...nextauth]/route.ts
    tasks/route.ts
    tasks/[id]/route.ts
  dashboard/page.tsx
  login/page.tsx
  layout.tsx
  page.tsx

components/
  DashboardClient.tsx
  Navbar.tsx
  TaskCard.tsx
  TaskForm.tsx
  LoginButton.tsx

lib/
  auth.ts
  prisma.ts
  task.ts
  date.ts
  validation.ts

services/
  googleCalendar.ts
  taskApi.ts

prisma/
  schema.prisma

types/
  task.ts
  googleCalendar.ts
  next-auth.d.ts
```

## Environment Variables

Use `.env.local`:

```bash
DATABASE_URL=
DIRECT_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
```

Reference template: `.env.example`

## Supabase Setup

1. Create a Supabase project.
2. Open `Project Settings -> Database`.
3. Copy both URLs:
   - `DATABASE_URL` (pooler/transaction URL recommended for app runtime)
   - `DIRECT_URL` (direct DB URL for Prisma migrations)
4. Ensure SSL is enabled in URLs (`sslmode=require`).
5. URL-encode special password characters.
   - Example: `#` must be encoded as `%23`.

Typical pattern:

```bash
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres?pgbouncer=true&connection_limit=1&sslmode=require
DIRECT_URL=postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres?sslmode=require
```

## Google Cloud + Calendar API Setup

1. Create/select a Google Cloud project.
2. Enable `Google Calendar API` in `APIs & Services -> Library`.
3. Configure OAuth consent screen.
4. Create OAuth Client ID (Web application).
5. Add redirect URI:
   - `http://localhost:3000/api/auth/callback/google`
6. Put client ID/secret into env variables.

Required OAuth scope:

`https://www.googleapis.com/auth/calendar.events`

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Generate Prisma client:

```bash
npm run prisma:generate
# or
npx prisma generate
```

3. Run migrations:

```bash
npm run prisma:migrate
# or
npx prisma migrate dev
```

4. Start app:

```bash
npm run dev
```

Open:

- `http://localhost:3000/login`
- `http://localhost:3000/dashboard`

Note: Next.js serves frontend and backend (API routes) in one process.

## Local PostgreSQL (If You See `adapter_error_getSessionAndUser`)

If `DATABASE_URL` points to `localhost:5432`, you must have PostgreSQL running locally.

Quick Docker setup:

```bash
docker run -d --name task-manager-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=postgres \
  -p 5432:5432 \
  postgres:16-alpine
```

Then run:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

## Prisma: What Is Still Required

If you have already edited `.env.local` with Supabase credentials, complete this checklist:

1. Validate migration connectivity:

```bash
npm run prisma:status
```

2. Apply existing migrations to Supabase:

```bash
npm run prisma:migrate
```

3. Regenerate Prisma client:

```bash
npm run prisma:generate
```

4. Start app and verify:

```bash
npm run dev
```

If you still see `Can't reach database server`, your `DIRECT_URL` host is not reachable from your network/DNS. In that case, copy the exact connection strings again from Supabase Database settings and re-test.
If your ISP/network has IPv6 issues with `db.<project-ref>.supabase.co`, use the Supabase pooler URL for `DATABASE_URL` and keep `DIRECT_URL` exactly as shown in your Supabase dashboard.

## Production Build (Local Check)

```bash
npm run build
npm run start
```

## Deployment (Vercel)

1. Push code to GitHub/GitLab/Bitbucket.
2. Import project into Vercel.
3. Add environment variables in Vercel settings:
   - `DATABASE_URL`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (your production URL)
4. Add production OAuth callback URI in Google Cloud:
   - `https://your-domain.com/api/auth/callback/google`
5. Run Prisma migrations against production DB (CI/CD or manual command).

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
- `npm run prisma:generate`
- `npm run prisma:migrate`
- `npm run prisma:deploy`
- `npm run prisma:status`
