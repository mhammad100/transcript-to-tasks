# Meeting Tasks

Turns a meeting transcript into a short summary and a task board, with the person responsible and the deadline when they were mentioned.

- Paste a transcript to create a project with a summary and tasks.
- Work on a board with **To do**, **In progress** and **Done** columns. Drag tasks with a mouse, touch or the keyboard.
- Add, edit and delete tasks and people, and filter the board by person.
- Use the app's OpenAI key if it has one. Otherwise add your own in **Settings** and see its estimated cost.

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

Open [http://localhost:3000](http://localhost:3000), paste a transcript and select **Find tasks**.

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests. No API key needed and no cost. |
| `npm run eval` | Accuracy checks against the real model. Needs the API key and uses a small amount of credit. |
| `npm run usage` | Shows the tokens used and the estimated cost per month. |
| `npm run db:migrate` | Applies any new migrations to the database. Safe to run again. |
| `npm run db:generate` | Creates a migration after a change to `src/db/schema.ts`. |
| `npm run lint` | Lints the code. |
| `npm run build` | Type-checks and builds for production. |

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `OPENAI_API_KEY` | No | Shared key for everyone using the app. When set, visitors are never asked for a key. Without it, each visitor adds their own in **Settings**. `npm run eval` needs it. |
| `DATABASE_URL` | Yes | Supabase transaction-mode pooler (port 6543), used by the app. |
| `DIRECT_URL` | For migrations | Supabase session-mode pooler (port 5432). |

Copy both database URLs from your Supabase project's **Connect** dialog and replace `[YOUR-PASSWORD]`. If the password contains special characters such as `@`, `#` or `/`, URL-encode them. `.env` is ignored by git.

## Technical decisions

- **OpenAI is called only from the server** (`src/app/api/meetings/route.ts`), so the shared key never reaches the browser.
- **Personal keys stay with the visitor.** A key added in Settings is checked with OpenAI, then kept for 30 days in an HTTP-only cookie that page scripts cannot read. The key itself is not stored in the database. Token use is linked to a one-way fingerprint of it, so visitors can see their own estimated cost. If the server has a key, it is always used and Settings is hidden.
- **One Zod schema, several uses.** It defines the output format the model must follow and checks what comes back. Input validation is also Zod and runs in both the browser and the server, so empty text never sends a request.
- **Accuracy does not rely on the prompt alone.** After the model answers, the server removes any assignee or deadline whose words are not in the transcript (`src/lib/extraction/ground.ts`).
- **Deadlines stay as spoken.** "Friday" is not converted to a date, because that would be a guess.
- **Drizzle with `pg`.** A thin, typed layer over SQL that works with Supabase's transaction pooler. Migrations are plain SQL files in `drizzle/`.
- **The database is server-only.** Row-level security is on for every table with no policies, which blocks Supabase's public API. Connections verify Supabase's certificate.
- **Saving a meeting is all or nothing,** so a failure never leaves half a board. The database is checked before OpenAI is called, so an outage costs no tokens.
- **Projects are created on the first successful transcript,** so failed attempts leave no empty projects.
- **Instant board updates.** Changes appear at once and are undone if saving fails. Task positions are fractional, so moving a task updates one row.
- **dnd-kit for drag and drop,** because it supports mouse, touch and keyboard.
- **Tests use a real Postgres** running in-process (PGlite) with the real migration files.
- **Low token use.** The prompt is short, each transcript takes one model call (plus one retry if a call fails), and reasoning effort is set to low.
- **Token use is recorded** for every reply from the model, including replies that could not be used, because those are billed too. Each record keeps the token counts, model, result and whose key paid, but no transcript text. Costs are calculated from the prices in `src/lib/extraction/prices.mjs`, so check them if you change the model.
- **Privacy.** Requests use `store: false`, and transcripts are never written to the logs.

## Limitations

- A transcript can be at most 200,000 characters, and it is not split automatically.
- The transcript check catches invented names and deadlines, but not a real name attached to the wrong task.
- People are matched by exact name, so "Anna" and "Anna K." are two people.
- If saving fails after the model has answered, retrying calls the model again.
- Recorded token use is an estimate of the bill. Requests that time out or are stopped may be billed without being recorded, and `npm run eval` is not recorded.
- Each project is created from one transcript. More meetings cannot be added to it yet.
- There are no accounts, so **everyone who can open the app can see, edit and delete every project.** Keep it private until projects are separated by visitor.
- There is no rate limiting. If you set a shared `OPENAI_API_KEY`, anyone who can open the app can spend its credit.

## With more time

- Keep each visitor's projects private, and add rate limits.
- Add more meetings to an existing project.
- Grow the accuracy checks with real, anonymised transcripts.
- Show the sentence each task came from, so it is easy to verify.
