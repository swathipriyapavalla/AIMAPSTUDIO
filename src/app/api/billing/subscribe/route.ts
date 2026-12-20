import { NextResponse } from "next/server";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { z } from "zod";

const schema=z.object({planCode:z.enum(["starter","professional","studio"])});
export async function POST(req:Request){
 try{
  const user=await requireUser();const {planCode}=schema.parse(await req.json());
  const planId=process.env[`RAZORPAY_PLAN_${planCode.toUpperCase()}`];
  const key=process.env.RAZORPAY_KEY_ID,secret=process.env.RAZORPAY_KEY_SECRET;
  if(!planId||!key||!secret) return NextResponse.json({error:"Billing is not configured for this plan."},{status:503});
  const auth=Buffer.from(`${key}:${secret}`).toString("base64");
  const response=await fetch("https://api.razorpay.com/v1/subscriptions",{
   method:"POST",headers:{Authorization:`Basic ${auth}`,"Content-Type":"application/json"},
   body:JSON.stringify({plan_id:planId,total_count:12,quantity:1,customer_notify:1,notes:{user_id:user.id,plan_code:planCode}}),
   cache:"no-store"
  });
  const payload=await response.json();
  if(!response.ok) return NextResponse.json({error:"Could not create subscription",details:payload?.error?.description||"Payment provider error"},{status:502});
  const {data:plan}=await getSupabaseAdmin().from("plans").select("id").eq("code",planCode).single();
  if(!plan) return NextResponse.json({error:"Local plan is missing"},{status:500});
  const {error}=await getSupabaseAdmin().from("subscriptions").insert({
   user_id:user.id,plan_id:plan.id,provider:"razorpay",
   provider_subscription_id:payload.id,status:"trialing"
  });
  if(error) return NextResponse.json({error:"Subscription created remotely but local record failed. Contact support with subscription ID.",subscriptionId:payload.id},{status:500});
  return NextResponse.json({subscriptionId:payload.id,checkoutUrl:payload.short_url});
 }catch(e){return authError(e);}
}
