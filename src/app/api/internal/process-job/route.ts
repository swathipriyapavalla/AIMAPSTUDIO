import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { signedSourceUrl, saveRemoteImage } from "@/lib/storage";
import { startReplicatePrediction, getReplicatePrediction, buildInteriorPrompt } from "@/lib/ai/replicate";
import { settleCredit } from "@/lib/credits";
export async function POST(req:Request){
 const secret=process.env.INTERNAL_JOB_SECRET; if(!secret||req.headers.get("x-internal-secret")!==secret)return NextResponse.json({error:"Forbidden"},{status:403});
 const {generationId}=await req.json();if(!generationId)return NextResponse.json({error:"generationId required"},{status:400});
 const {data:g,error}=await getSupabaseAdmin().from("generations").select("*").eq("id",generationId).single();if(error||!g)return NextResponse.json({error:"Job not found"},{status:404});
 try{
  await getSupabaseAdmin().from("generations").update({status:"processing"}).eq("id",g.id);
  const imageUrl=await signedSourceUrl(g.source_storage_path);
  const prompt=buildInteriorPrompt(g.room_type,g.design_style,g.prompt||"");
  const prediction=await startReplicatePrediction({imageUrl,prompt});
  await getSupabaseAdmin().from("generations").update({provider:"replicate",provider_job_id:prediction.id,status:"processing"}).eq("id",g.id);
  return NextResponse.json({accepted:true,providerJobId:prediction.id});
 }catch(e){await getSupabaseAdmin().from("generations").update({status:"failed",error_code:"PROVIDER_START_FAILED"}).eq("id",g.id);await settleCredit(g.id,false);return NextResponse.json({error:e instanceof Error?e.message:"Failed"},{status:502});}
}
