# Production completion gates — do not skip

This package is a substantial implementation scaffold, not a certified production release. The following account- and provider-specific work must be completed and tested:

1. **AI model adapter:** Replicate models have different input schemas and outputs. Choose a model and adapt/test exact fields. Current adapter assumes image + prompt.
2. **Queue worker:** Implement a durable queue consumer with atomic job claiming, retries, timeouts, polling and dead-letter handling. The example internal routes are primitives, not a complete worker.
3. **Razorpay reconciliation:** Webhook verifies and records events but does not yet map every event to local subscription, user, payment and credit state. Complete event mapping before live mode.
4. **Credit semantics:** Review reserve/settle accounting and plan reset/grant logic with tests. Renewal grants use webhook event IDs for idempotency; confirm event types and notes payloads against your Razorpay account.
5. **Upload integrity:** Signed upload route validates declared MIME/size; add post-upload server-side magic-byte/image decoding checks and remove EXIF metadata.
6. **Admin route protection:** Apply admin middleware/layout and audit logs to every admin route.
7. **Auth:** Use Supabase SSR cookie session consistently. Review browser auth client/session configuration and CSRF protections.
8. **Rate limits:** Add per-user/IP quotas for upload, generation, polling and authentication.
9. **Testing:** Add unit, integration, RLS, webhook signature, credit concurrency and end-to-end tests.
10. **Legal:** Review terms, privacy, refunds, AI output limitations, copyright, applicable Indian data protection/GST and international obligations.

Do not take live customer payments or promise unlimited generations until these gates pass.
