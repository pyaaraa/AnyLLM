# AnyLLM

A small TypeScript project that exposes one OpenAI-compatible chat route and a React playground. The supported live route is `openai/gpt-4o-mini` and requires the project owner to configure an OpenAI API key on the server.

This repository does not provide credits, paid plans, shared model access, health monitoring, or a public provider fallback service.

## Run locally

```bash
pnpm install
cp .env.example .env
```

Add your OpenAI key to `.env`:

```env
OPENAI_API_KEY=sk-...
```

Then run these commands in separate terminals:

```bash
pnpm dev:server
pnpm dev:client
```

Open `http://127.0.0.1:5173`. The gateway runs at `http://127.0.0.1:3000`.

## Verify live inference

With `OPENAI_API_KEY` set, this command should return a real response:

```bash
curl http://127.0.0.1:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-anyllm-local" \
  -d '{
    "model": "openai/gpt-4o-mini",
    "messages": [{"role": "user", "content": "Reply with one short sentence."}]
  }'
```

`/api/status` and `/v1/models` work without an OpenAI key. A chat request without a valid key returns an upstream error; it does not return a simulated response.

## PostgreSQL and email/Google sign-in

The app uses Better Auth with Drizzle and PostgreSQL when these environment values are present:

```env
DATABASE_URL=your_postgres_connection_string
BETTER_AUTH_SECRET=a-long-random-secret
BETTER_AUTH_URL=http://127.0.0.1:3000
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

Create a PostgreSQL database (for example, a free Neon project), put its connection string in `DATABASE_URL`, then apply the existing Drizzle migration:

```bash
pnpm db:migrate
```

For Google OAuth, create a **Web application** OAuth client in Google Cloud Console and add this redirect URI locally:

```text
http://127.0.0.1:3000/v1/auth/better/callback/google
```

For deployment, replace the host with the exact HTTPS deployment URL:

```text
https://your-domain.example/v1/auth/better/callback/google
```

The redirect URI must exactly match the Google Console value. Both email/password and Google sign-in use the same Better Auth PostgreSQL user/session tables.

## Deployment notes

Run `pnpm build` before deploying. Set all `.env` values in the host's secret/environment-variable settings, never in Git. A deployed app should use a server-side OpenAI key only for a private demo; do not expose a shared key in a public browser app.
