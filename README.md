# Business Agent AI

An AI-powered business operating system: one workspace for business strategy, market research and coordinated AI departments.

## First milestone
- Business command center
- Business profile and onboarding
- AI Co-Founder workspace
- Market Research workspace
- SPAREXUS as the sample business
- Supabase Auth + PostgreSQL foundation
- Human approval boundary for consequential actions

## Stack
React + Vite · TypeScript · Supabase Auth/Postgres/Edge Functions · Gemini API (server-side) · Cloudflare Pages

## Local setup
1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and fill in your Supabase project URL and anon key.
3. Run `npm install`, then `npm run dev`.
4. Apply `supabase/migrations/001_initial_schema.sql` to your Supabase project.
5. Deploy the `ai-assistant` Edge Function and set `GEMINI_API_KEY` as a Supabase secret.

Never put service-role keys or Gemini API keys in frontend environment variables.

## Deployment
Connect this repository to Cloudflare Pages:
- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Deploy the Supabase Edge Function separately. Until credentials are configured, the UI runs in preview mode with clearly labelled sample data.
