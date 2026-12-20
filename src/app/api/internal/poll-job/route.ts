import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getReplicatePrediction } from "@/lib/ai/replicate";
import { saveRemoteImage } from "@/lib/storage";
import { settleCredit } from "@/lib/credits";
export async function POST(req:Request){
 const secret=process.env.INTERNAL_JOB_SECRET;if(!secret||req.headers.get("x-internal-secret")!==secret)return NextResponse.json({error:"Forbidden"},{status:403});
 const {generationId}=await req.json();const {data:g}=await getSupabaseAdmin().from("generations").select("*").eq("id",generationId).single();if(!g?.provider_job_id)return NextResponse.json({error:"Job not started"},{status:400});
 const result=await getReplicatePrediction(g.provider_job_id);
 if(["starting","processing"].includes(result.status))return NextResponse.json({status:result.status});
 if(result.status==="succeeded"){
  const url=Array.isArray(result.output)?result.output[0]:result.output;if(typeof url!=="string")throw new Error("Unexpected provider output");
  const path=`${g.user_id}/output/${g.id}.png`;await saveRemoteImage(url,path);
  await getSupabaseAdmin().from("generations").update({status:"succeeded",output_storage_path:path,credits_charged:g.credits_reserved,completed_at:new Date().toISOString()}).eq("id",g.id);
  await settleCredit(g.id,true);return NextResponse.json({status:"succeeded"});
 }
 if(["failed","canceled"].includes(result.status)){await getSupabaseAdmin().from("generations").update({status:"failed",error_code:"AI_GENERATION_FAILED",completed_at:new Date().toISOString()}).eq("id",g.id);await settleCredit(g.id,false);return NextResponse.json({status:"failed"});}
 return NextResponse.json({status:result.status});
}
