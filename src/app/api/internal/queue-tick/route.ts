import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { signedSourceUrl, saveRemoteImage } from "@/lib/storage";
import { startReplicatePrediction, getReplicatePrediction, buildInteriorPrompt } from "@/lib/ai/replicate";
import { settleCredit } from "@/lib/credits";

export async function POST(req:Request) {
  const secret=process.env.INTERNAL_JOB_SECRET;
  if(!secret || req.headers.get("x-internal-secret")!==secret) return NextResponse.json({error:"Forbidden"},{status:403});
  const {data:jobs,error}=await getSupabaseAdmin().rpc("claim_generation_jobs",{p_limit:5});
  if(error) return NextResponse.json({error:"Could not claim jobs"},{status:500});
  const outcomes=[];
  for(const job of jobs||[]) {
    const {data:g}=await getSupabaseAdmin().from("generations").select("*").eq("id",job.generation_id).single();
    if(!g) { outcomes.push({id:job.generation_id,status:"missing"}); continue; }
    try {
      if(!g.provider_job_id) {
        await getSupabaseAdmin().from("generations").update({status:"processing"}).eq("id",g.id);
        const imageUrl=await signedSourceUrl(g.source_storage_path);
        const prediction=await startReplicatePrediction({imageUrl,prompt:buildInteriorPrompt(g.room_type,g.design_style,g.prompt||"")});
        await getSupabaseAdmin().from("generations").update({provider:"replicate",provider_job_id:prediction.id,status:"processing"}).eq("id",g.id);
        await getSupabaseAdmin().from("generation_jobs").update({run_after:new Date(Date.now()+15000).toISOString(),locked_at:null}).eq("id",job.job_id);
        outcomes.push({id:g.id,status:"submitted"});
        continue;
      }
      const prediction=await getReplicatePrediction(g.provider_job_id);
      if(["starting","processing"].includes(prediction.status)) {
        await getSupabaseAdmin().from("generation_jobs").update({run_after:new Date(Date.now()+15000).toISOString(),locked_at:null}).eq("id",job.job_id);
        outcomes.push({id:g.id,status:prediction.status}); continue;
      }
      if(prediction.status==="succeeded") {
        const output=Array.isArray(prediction.output)?prediction.output[0]:prediction.output;
        if(typeof output!=="string") throw new Error("Unexpected AI output format");
        const path=`${g.user_id}/output/${g.id}.png`;
        await saveRemoteImage(output,path);
        await getSupabaseAdmin().from("generations").update({status:"succeeded",output_storage_path:path,credits_charged:g.credits_reserved,completed_at:new Date().toISOString()}).eq("id",g.id);
        await settleCredit(g.id,true);
        await getSupabaseAdmin().from("generation_jobs").update({completed_at:new Date().toISOString(),locked_at:null}).eq("id",job.job_id);
        outcomes.push({id:g.id,status:"succeeded"}); continue;
      }
      if(["failed","canceled"].includes(prediction.status)) {
        await getSupabaseAdmin().from("generations").update({status:"failed",error_code:"AI_GENERATION_FAILED",completed_at:new Date().toISOString()}).eq("id",g.id);
        await settleCredit(g.id,false);
        await getSupabaseAdmin().from("generation_jobs").update({completed_at:new Date().toISOString(),locked_at:null,last_error:"Provider generation failed"}).eq("id",job.job_id);
        outcomes.push({id:g.id,status:"failed"}); continue;
      }
      await getSupabaseAdmin().from("generation_jobs").update({run_after:new Date(Date.now()+30000).toISOString(),locked_at:null}).eq("id",job.job_id);
      outcomes.push({id:g.id,status:prediction.status});
    } catch(err) {
      const attempts=(await getSupabaseAdmin().from("generation_jobs").select("attempts").eq("id",job.job_id).single()).data?.attempts||1;
      const terminal=attempts>=4;
      if(terminal) {
        await getSupabaseAdmin().from("generations").update({status:"failed",error_code:"WORKER_FAILED",completed_at:new Date().toISOString()}).eq("id",g.id);
        await settleCredit(g.id,false);
        await getSupabaseAdmin().from("generation_jobs").update({completed_at:new Date().toISOString(),locked_at:null,last_error:String(err)}).eq("id",job.job_id);
      } else {
        await getSupabaseAdmin().from("generation_jobs").update({run_after:new Date(Date.now()+Math.min(attempts*30000,180000)).toISOString(),locked_at:null,last_error:String(err)}).eq("id",job.job_id);
      }
      outcomes.push({id:g.id,status:terminal?"failed":"retry_scheduled"});
    }
  }
  return NextResponse.json({processed:outcomes.length,outcomes});
}
