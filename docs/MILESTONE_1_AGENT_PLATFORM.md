# WEB GRAFIX Multi-Agent Platform — Milestone 1

## Included
- OpenAI Agents SDK for TypeScript (`@openai/agents` 0.23.x) with Zod v4 structured outputs. Node.js 22 or later is required by the current SDK package.
- Five executable specialists in the first Interior Studio workflow: Room Analyst, Design Planner, Prompt Engineer, Quality Reviewer and Design Advisor. The sixth planned role, Image Generator, remains the existing image-provider/queue integration; the agent workflow prepares and can write the prompt into an owned generation record.
- Central deterministic orchestrator that runs specialists in sequence, persists per-agent task state and blocks generation when the specification review fails.
- Authenticated API endpoints: `POST /api/agent-runs` and `GET /api/agent-runs/:id`.
- Supabase migration `0002_multi_agent_platform.sql` with owner-read RLS and server-only writes.
- AI Agent Studio page at `/agents`.
- Optional n8n completion/failure webhook and importable starter workflow at `docs/n8n/agent-run-notification-workflow.json`.
- Unit tests for structured output contracts.

## Apply the database migration
Run `supabase/migrations/0002_multi_agent_platform.sql` in the Supabase SQL Editor after migration 0001. Verify that `agent_runs` and `agent_tasks` exist and RLS is enabled. The service-role key must remain server-side.

## Configure environment
Add to local `.env.local` and Render web service:

```env
OPENAI_API_KEY=your_server_side_api_key
OPENAI_AGENT_MODEL=gpt-4.1-mini
N8N_AGENT_WEBHOOK_URL=https://YOUR-N8N-HOST/webhook/web-grafix-agent-run
N8N_AGENT_WEBHOOK_SECRET=generate-a-long-random-secret
```

Do not expose any of these as `NEXT_PUBLIC_*`. Keep Supabase service role key server-only. `N8N_AGENT_WEBHOOK_SECRET` is sent as a Bearer token; configure an authentication check in the n8n workflow or place a trusted gateway in front of it. The included sample workflow is a starting point and does not itself enforce that secret.

## Run locally

```bash
npm install
npm run typecheck
npm run test
npm run build
npm run dev
```

Sign in, open `/agents`, select an existing project, and enter the source image storage path. It must be under the authenticated user's `{userId}/source/` prefix in the `interior-private` bucket. Submit a brief of at least 10 characters. The Room Analyst receives a short-lived signed image URL; other agents receive only the relevant structured text outputs.

## API contract

`POST /api/agent-runs` (authenticated JSON):

```json
{
  "projectId": "<owned-project-uuid>",
  "sourcePath": "<auth-user-uuid>/source/room-photo.jpg",
  "roomType": "living_room",
  "style": "Modern contemporary",
  "brief": "Preserve the room layout and redesign with warm neutral finishes."
}
```

Optional `generationId` must belong to the current user; if supplied, the reviewed positive prompt is written to that generation. Without it, the API returns the structured prompt for the UI / next image-generation step. `GET /api/agent-runs/{id}` returns only the caller's run and tasks.

## n8n integration
Import `docs/n8n/agent-run-notification-workflow.json` into n8n, activate it, and copy the production webhook URL into `N8N_AGENT_WEBHOOK_URL`. Add a Webhook authentication step/credential matching the Bearer secret before adding email, Slack, CRM or analytics actions. The app sends only event IDs and metadata, not user photos or signed image URLs.

## Important runtime notes
- This first milestone runs the five text/vision specialists in one authenticated Node.js request, with `maxDuration=300`. For larger scale, move the orchestration call into a persistent background worker and return `202` immediately; do not assume a web request is a durable job queue.
- The Quality Reviewer evaluates the design specification and prompt before image generation. It does not inspect the final generated image. Final-image visual QA is a later milestone.
- The Image Generator remains the existing Replicate-backed generation worker. This agent milestone prepares the positive prompt; the chosen image model's input schema must be verified before end-to-end image generation is enabled.
- Agent runs call the OpenAI API and incur model usage charges. Add per-user rate limits and quotas before opening public registration.
- If a run fails, the run is marked failed and the failed task retains a safe error code. Review server logs for operational diagnosis; never return API keys or provider secrets to users.

## Test and release checklist
- [ ] Apply migration 0002.
- [ ] Set OPENAI_API_KEY and verify it has model access.
- [ ] `npm run typecheck`, `npm run test`, `npm run build` all pass.
- [ ] Test a valid owned project and image path.
- [ ] Test cross-user project ID and source path are rejected.
- [ ] Test missing API key returns a safe failure.
- [ ] Test n8n webhook is optional and its outage does not fail a completed run.
- [ ] Confirm the `agent_runs` and `agent_tasks` rows are visible only to their owner.
- [ ] Set request rate limits, model budget limits and retention policy before inviting external testers.
