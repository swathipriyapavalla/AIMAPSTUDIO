// Minimal external scheduler/worker trigger.
// Run every minute from a trusted scheduler. Protect the endpoint with INTERNAL_JOB_SECRET.
// A production queue worker should claim jobs atomically with SKIP LOCKED and retry safely.
const base = process.env.APP_URL;
const secret = process.env.INTERNAL_JOB_SECRET;
if (!base || !secret) throw new Error("APP_URL and INTERNAL_JOB_SECRET are required");
const response = await fetch(`${base}/api/internal/queue-tick`, {method:"POST",headers:{"x-internal-secret":secret}});
if (!response.ok) throw new Error(`Queue tick failed: ${response.status}`);
console.log(await response.text());
