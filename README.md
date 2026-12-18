# AnyLLM

Self-hosted AI gateway and developer console built with **TypeScript**, **React**, **Hono**, **Neon PostgreSQL**, **Drizzle ORM**, and **Better Auth**.

- **Live Deployment:** https://any-llm-silk.vercel.app
- **Active Model Route:** `google/gemini-3.5-flash-lite` (via Google AI Studio; structured around a provider adapter layer to support additional models)

---

## Key Features

- **Unified Chat & Streaming API (`POST /v1/chat/completions`):** Routes chat and real-time Server-Sent Events (SSE) streaming completions to configured upstream models without exposing server API keys to the browser.
- **PostgreSQL Authentication & Google OAuth:** Email/password and Google OAuth sign-in backed by **Better Auth**, **Drizzle ORM**, and **Neon PostgreSQL** (`user`, `session`, `account`, `verification`).
- **API Key Management (`POST /v1/api-keys`):** Generates scoped gateway keys (`sk-anyllm-...`) stored as **SHA-256 hashes** in PostgreSQL (`api_key`), displayed once at creation time.
- **Token Quota & BYOK:** Enforces a server-side 2,000-token free quota (`HTTP 402` when exceeded) and supports `Authorization: Bearer BYOK:<provider_key>` headers to bypass quota using a personal key.
- **Developer Console:** Includes a live Playground with SSE streaming, sortable Model Catalog (`/models`), API Docs (`/docs`), API Keys manager, Dark/Light/System themes, and keyboard shortcuts (`/` search, `g h/p/m/d/o/k/s`, `?` help).

---

## Architecture

1. **Request Routing:** Clients or the Playground call `/v1/chat/completions`. Middleware checks session cookies, hashed PostgreSQL API keys, default access keys, or `BYOK:` headers, then dispatches through the provider adapter configured in `config/config.yaml` / environment overrides (`src/utils/config.ts`).
2. **Persistence:** User accounts, OAuth links, sessions, and hashed API keys persist in Neon PostgreSQL (`src/models/auth.ts`, `src/models/keys.ts`).
3. **Serverless Deployment:** `api/index.ts` wraps the Hono app with `@hono/node-server/vercel`, while `vercel.json` serves the Vite React build from `dist/client` and routes `/v1/*`, `/api/*` to the serverless handler.

---

## Run Locally

```bash
pnpm install
cp .env.example .env
```

Set your environment variables in `.env`:

```env
GEMINI_API_KEY=your_google_ai_studio_key
DATABASE_URL=postgresql://...
BETTER_AUTH_SECRET=your_random_32_char_secret
BETTER_AUTH_URL=http://127.0.0.1:3000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
```

Apply Drizzle migrations to PostgreSQL:

```bash
pnpm db:migrate
```

Start development servers (or build and run production):

```bash
# Development
pnpm dev:server
pnpm dev:client

# Production
pnpm build
pnpm start
```

Verify live inference:

```bash
curl http://127.0.0.1:3000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-anyllm-local" \
  -d '{
    "model": "google/gemini-3.5-flash-lite",
    "messages": [{"role": "user", "content": "Reply with one short sentence."}]
  }'
```

---

## Deployment (Vercel + Google OAuth)

1. Import the repository into **Vercel** (output directory `dist/client`, build command `pnpm build` configured in `vercel.json`).
2. Set `GEMINI_API_KEY`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (`https://your-domain.vercel.app`), `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET` in Vercel Environment Variables.
3. In **Google Cloud Console -> OAuth 2.0 Client (Web application)**, add the redirect URI:
   ```text
   https://your-domain.vercel.app/v1/auth/better/callback/google
   ```

## License

MIT
