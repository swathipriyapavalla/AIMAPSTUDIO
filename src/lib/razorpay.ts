import crypto from "node:crypto";
export function verifyRazorpayWebhook(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new Error("RAZORPAY_WEBHOOK_NOT_CONFIGURED");
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(signature || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function createRazorpayOrder(amount: number, currency = "INR", receipt: string) {
  const id = process.env.RAZORPAY_KEY_ID; const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!id || !secret) throw new Error("RAZORPAY_NOT_CONFIGURED");
  const auth = Buffer.from(`${id}:${secret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method:"POST", headers:{Authorization:`Basic ${auth}`,"Content-Type":"application/json"},
    body:JSON.stringify({amount,currency,receipt}), cache:"no-store"
  });
  if (!res.ok) throw new Error(`RAZORPAY_ERROR_${res.status}`);
  return await res.json();
}
