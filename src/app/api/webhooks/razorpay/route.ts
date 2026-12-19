import { NextResponse } from "next/server";
import { verifyRazorpayWebhook } from "@/lib/razorpay";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type RazorpayEntity = {
  id?: string;
  subscription_id?: string;
  notes?: Record<string, string | undefined>;
  current_start?: number;
  current_end?: number;
  amount?: number;
  currency?: string;
  status?: string;
};

type RazorpayEvent = {
  id?: string;
  event?: string;
  payload?: {
    subscription?: { entity?: RazorpayEntity };
    payment?: { entity?: RazorpayEntity };
  };
};

export async function POST(req:Request){
 const raw=await req.text();const signature=req.headers.get("x-razorpay-signature")||"";
 try{if(!verifyRazorpayWebhook(raw,signature))return NextResponse.json({error:"Invalid signature"},{status:400});}
 catch{return NextResponse.json({error:"Webhook is not configured"},{status:503});}
 let event: RazorpayEvent;

try {
  event = JSON.parse(raw) as RazorpayEvent;
} catch {
  return NextResponse.json(
    { error: "Invalid JSON" },
    { status: 400 }
  );
}
const eventId = event.id;
const eventType = event.event;

if (
  typeof eventId !== "string" ||
  typeof eventType !== "string" ||
  !eventId ||
  !eventType
) {
  return NextResponse.json(
    { error: "Missing event identifiers" },
    { status: 400 }
  );
}
 const {error:recordError}=await getSupabaseAdmin().from("webhook_events").insert({
  provider:"razorpay",provider_event_id:eventId,event_type:eventType,payload:event
 });
 if(recordError?.code==="23505")return NextResponse.json({received:true,duplicate:true});
 if(recordError)return NextResponse.json({error:"Could not record event"},{status:500});

 const subEntity=event?.payload?.subscription?.entity;
 const paymentEntity=event?.payload?.payment?.entity;
 const subId=subEntity?.id || paymentEntity?.subscription_id;
 const notes=subEntity?.notes || {};
 const userId=notes.user_id;
 const planCode=notes.plan_code;
 const activeEvents=["subscription.activated","subscription.charged"];
 const failedEvents=["subscription.halted","subscription.cancelled","subscription.completed"];
 if(subId){
  const {data:localSub}=await getSupabaseAdmin().from("subscriptions").select("id,user_id,plan_id").eq("provider_subscription_id",subId).maybeSingle();
  const status=activeEvents.includes(eventType)?"active":
    eventType==="subscription.pending"?"past_due":
    failedEvents.includes(eventType)?"cancelled":undefined;
  if(status&&localSub){
   await getSupabaseAdmin().from("subscriptions").update({
    status,
    current_period_start:subEntity?.current_start?new Date(subEntity.current_start*1000).toISOString():undefined,
    current_period_end:subEntity?.current_end?new Date(subEntity.current_end*1000).toISOString():undefined
   }).eq("id",localSub.id);
  }
  const effectiveUser=localSub?.user_id||userId;
  if(activeEvents.includes(eventType)&&effectiveUser&&planCode){
   const {data:plan}=await getSupabaseAdmin().from("plans").select("id,monthly_credits").eq("code",planCode).single();
   if(plan){
    await getSupabaseAdmin().from("credit_transactions").upsert({
     user_id:effectiveUser,transaction_type:"grant",amount:plan.monthly_credits,
     idempotency_key:`razorpay-credit-${eventId}`,description:`Subscription credit grant: ${planCode}`
    },{onConflict:"idempotency_key",ignoreDuplicates:true});
   }
  }
 }
 if(paymentEntity?.id){
  const localSub=subId?await getSupabaseAdmin().from("subscriptions").select("id,user_id").eq("provider_subscription_id",subId).maybeSingle():null;
  const uid=localSub?.data?.user_id||userId;
  if(uid){
   await getSupabaseAdmin().from("payments").upsert({
    user_id:uid,subscription_id:localSub?.data?.id||null,provider:"razorpay",
    provider_payment_id:paymentEntity.id,amount_minor:paymentEntity.amount||0,
    currency:paymentEntity.currency||"INR",status:paymentEntity.status||eventType,
    verified_at:new Date().toISOString()
   },{onConflict:"provider_payment_id",ignoreDuplicates:true});
  }
 }
 await getSupabaseAdmin().from("webhook_events").update({processed_at:new Date().toISOString()})
  .eq("provider","razorpay").eq("provider_event_id",eventId);
 return NextResponse.json({received:true});
}
