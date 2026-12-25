# Meeting Task Extractor

Turns a meeting transcript into a short summary and a list of tasks, with the person responsible and the deadline when they were mentioned.

> **Status: in progress.** You can create projects from a transcript and see the summary and tasks. The kanban board, task editing, and adding more meetings to a project are not built yet.

## Install and run

You need Node.js 22.12 or newer (22.x or 24.x).

```bash
npm install
```

```bash
cp .env.example .env
```

Fill in `.env` (see [Environment variables](#environment-variables)), then create the database tables:

```bash
npm run db:migrate
```

Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), paste a transcript and select **Extract tasks**.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests. No API key needed and no cost. |
| `npm run eval` | Accuracy checks against the real model. Needs the API key and uses a small amount of credit. |
| `npm run db:migrate` | Applies any new migrations to the database. Safe to run again. |
| `npm run db:generate` | Creates a migration after a change to `src/db/schema.ts`. |
| `npm run lint` | Lints the code. |
| `npm run build` | Type-checks and builds for production. |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | Used only on the server to call OpenAI. |
| `DATABASE_URL` | Yes | Supabase transaction-mode pooler (port 6543), used by the app. |
| `DIRECT_URL` | For migrations | Supabase session-mode pooler (port 5432). |

Copy both database URLs from your Supabase project's **Connect** dialog and replace `[YOUR-PASSWORD]`. If the password contains special characters such as `@`, `#` or `/`, URL-encode them. `.env` is ignored by git.

## Technical decisions

- **OpenAI is called only from the server** (`src/app/api/meetings/route.ts`), so the key never reaches the browser.
- **One Zod schema, several uses.** It defines the output format the model must follow and checks what comes back. Input validation is also Zod and runs in both the browser and the server, so empty text never sends a request.
- **Accuracy does not rely on the prompt alone.** After the model answers, the server removes any assignee or deadline whose words are not in the transcript (`src/lib/extraction/ground.ts`).
- **Deadlines stay as spoken.** "Friday" is not converted to a date, because that would be a guess.
- **Drizzle with `pg`.** A thin, typed layer over SQL that works with Supabase's transaction pooler. Migrations are plain SQL files in `drizzle/`.
- **The database is server-only.** Row-level security is on for every table with no policies, which blocks Supabase's public API. Connections verify Supabase's certificate.
- **Saving a meeting is all or nothing,** so a failure never leaves half a board. The database is checked before OpenAI is called, so an outage costs no tokens.
- **Projects are created on the first successful transcript,** so failed attempts leave no empty projects.
- **Tests use a real Postgres** running in-process (PGlite) with the real migration files.
- **Low token use.** The prompt is short, each transcript takes one model call (plus one retry if a call fails), and reasoning effort is set to low.
- **Privacy.** Requests use `store: false`, and transcripts are never written to the logs.

## Limitations

- A transcript can be at most 200,000 characters, and it is not split automatically.
- The transcript check catches invented names and deadlines, but not a real name attached to the wrong task.
- People are matched by exact name, so "Anna" and "Anna K." are two people.
- If saving fails after the model has answered, retrying calls the model again.
- There is no login or rate limiting. **Do not deploy this publicly**, because anyone could see every project and spend your OpenAI credit.

## With more time

- Add login and per-user rate limits.
- Grow the accuracy checks with real, anonymised transcripts.
- Show the sentence each task came from, so it is easy to verify.
