# Production deployment guide

## 1. External services you must own/configure
- Supabase project (database, Auth, Storage)
- Image-to-image provider account and API token
- Razorpay account and payment/subscription products
- Node-compatible cloud application host (Docker support recommended)
- DNS access for `ai.web-grafix.in`

No source package can create these accounts or authorise spending on your behalf.

## 2. Supabase
1. Create a production Supabase project in a region suitable for your users.
2. Open SQL Editor and apply `supabase/migrations/0001_production_schema.sql`.
3. In Auth settings, set Site URL to `https://ai.web-grafix.in`.
4. Add redirect URL `https://ai.web-grafix.in/auth/callback`.
5. Confirm `interior-private` bucket is private.
6. Test RLS with two separate customer accounts. A customer must never read another customer's projects or images.
7. Copy project URL, anon key and service-role key into host environment variables. Service-role key must be server-only.

## 3. AI provider
The included adapter targets Replicate's prediction API shape. Select a specific image-to-image model in your Replicate account, confirm its input field names and output schema, and test it with real room photographs. Set `REPLICATE_MODEL_VERSION` and `REPLICATE_API_TOKEN`.
The generic example uses `image` and `prompt` inputs; model APIs differ. Adapt `src/lib/ai/replicate.ts` to the selected model before production.
Do not enable paid generation until cost per successful image and failure rate are measured.

## 4. Razorpay
1. Complete Razorpay account onboarding and enable the required payment products.
2. Create/test plan IDs for each paid plan if using Razorpay Subscriptions.
3. Configure webhook URL `https://ai.web-grafix.in/api/webhooks/razorpay`.
4. Subscribe to the required subscription/payment events.
5. Copy the webhook secret and API credentials to server environment.
6. Keep webhook in test mode until event-to-user/subscription mapping, idempotency, renewals, failed payments, cancellations and credit grants are tested.
The webhook endpoint in this scaffold verifies signatures and records events; complete reconciliation logic for your actual Razorpay event payloads before live billing.

## 5. Cloud host (Docker)
1. Push this project to a private Git repository or upload the ZIP to a Docker-capable host.
2. Create an application from the repository using the included Dockerfile.
3. Configure all variables from `.env.example` in the host's secret/environment manager.
4. Set `NEXT_PUBLIC_APP_URL=https://ai.web-grafix.in`.
5. Build and deploy the container; expose port 3000.
6. Configure health check `GET /api/health`.
7. Add custom domain `ai.web-grafix.in` and follow host DNS instructions.
8. Enable HTTPS and redirect HTTP to HTTPS.
9. Set application logs, uptime alerts, database backups and error monitoring.

## 6. DNS
At your DNS provider, create the record exactly as instructed by your cloud host (usually CNAME for a subdomain, but use the provider's actual target). Do not guess the target. Keep the existing `web-grafix.in` records unchanged.

## 7. Worker / queue
AI image generation is asynchronous. The included route handlers show the integration boundary, but a production queue must reliably claim pending jobs, call the AI provider, poll status and retry idempotently. Deploy a separate worker or managed queue. Do not rely on a visitor opening a page to process jobs.
Before launch, implement the queue worker and scheduler against your chosen host's supported background job service.

## 8. Production verification
- `npm ci`
- `npm run typecheck`
- `npm run build`
- Test signup, email verification, login and logout.
- Test private upload with invalid MIME, oversized file and another user's path.
- Test successful generation, provider failure, timeout and refund.
- Test duplicate payment webhook delivery.
- Test subscription renewal, cancellation, payment failure and plan downgrade.
- Test RLS with two accounts.
- Confirm secrets do not appear in browser bundles or logs.
- Confirm account deletion and image retention procedures.


## 9. Queue scheduler
Configure a trusted scheduled task every minute to POST to `https://ai.web-grafix.in/api/internal/queue-tick` with header `x-internal-secret: <INTERNAL_JOB_SECRET>` and an empty JSON body. The included `claim_generation_jobs` RPC uses row locking and SKIP LOCKED to avoid two schedulers claiming the same job. Monitor attempts and terminal failures. Use the cloud host's native scheduler/worker service rather than a public unauthenticated cron service.


## 10. Render Blueprint (user-testing deployment)
The repository includes `render.yaml` for a Render web service and a once-per-minute queue cron job. Push the project to a private GitHub repository, connect it to Render, and choose **New → Blueprint**. Render will read `render.yaml`. Use the same `INTERNAL_JOB_SECRET` value on both services. Set `APP_URL` on the cron service to the deployed web service URL (initially the `onrender.com` URL); set `NEXT_PUBLIC_APP_URL` on the web service to that same URL. After the first deploy, update both values if you attach `https://ai.web-grafix.in`.

The blueprint deliberately leaves credentials as dashboard prompts (`sync: false`). Enter Supabase and Replicate secrets in Render's Environment settings; do not commit `.env` files or send secrets in chat. The cron job incurs hosting charges according to the selected plan and run time. Review the current Render pricing before creating paid services.

For the first user test, leave Razorpay credentials and plan IDs empty and hide/avoid live checkout. Enable Razorpay only after test-mode plans and webhook mapping have been verified. Also verify the selected Replicate model's exact input/output schema before enabling image generation for testers.
