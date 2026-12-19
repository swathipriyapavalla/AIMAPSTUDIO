# WEB GRAFIX AI Interior Studio — Production Starter

A cloud-deployable Next.js/Supabase starter for a photo-based AI interior design SaaS.

## Included
- Responsive public site and customer workspace UI
- Signup/login screens and protected app route group
- Dashboard, new design flow, project list/detail and result view
- Supabase server client and admin client
- PostgreSQL migration with RLS, storage bucket, plans, credit ledger, job and webhook tables
- Replicate prediction adapter (model-specific schema must be validated)
- Razorpay webhook signature verification and order helper
- Dockerfile, docker-compose and deployment guide

## Quick start
1. `cp .env.example .env.local`
2. Fill Supabase values.
3. Apply `supabase/migrations/0001_production_schema.sql`.
4. `npm install`
5. `npm run dev`

Read `docs/DEPLOYMENT.md` and `docs/PRODUCTION_GAPS.md` before production.

**Important:** Not all production integrations are finished. In particular, complete the model-specific AI adapter, durable job worker, Razorpay subscription reconciliation, credit renewal logic, post-upload image verification, rate limiting and automated tests before live billing.


## Multi-Agent Studio (Milestone 1)
See `docs/MILESTONE_1_AGENT_PLATFORM.md` for the OpenAI Agents SDK runtime, five interior-design specialist agents, Supabase migration 0002, n8n webhook example, API contract, local testing and Render deployment steps. Open `/agents` after signing in to run the workflow against an existing project photo.
