import { NextResponse } from "next/server";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { generationSchema } from "@/lib/validation";
import { reserveCredit } from "@/lib/credits";
export async function POST(req:Request){try{const user=await requireUser();const input=generationSchema.parse(await req.json());if(!input.sourcePath.startsWith(`${user.id}/source/`))return NextResponse.json({error:"Invalid source ownership"},{status:403});
 let projectId=input.projectId;
 if(projectId) {
  const {data:owned,error:ownerError}=await getSupabaseAdmin().from("projects").select("id").eq("id",projectId).eq("user_id",user.id).single();
  if(ownerError||!owned)return NextResponse.json({error:"Project not found"},{status:404});
 } else {
  const {data:project,error:pe}=await getSupabaseAdmin().from("projects").insert({user_id:user.id,title:`${input.roomType.replaceAll("_"," ")} concept`,room_type:input.roomType}).select().single();
  if(pe)throw pe; projectId=project.id;
 }
 const {data:g,error}=await getSupabaseAdmin().from("generations").insert({user_id:user.id,project_id:projectId,status:"queued",room_type:input.roomType,design_style:input.style,prompt:input.prompt,source_storage_path:input.sourcePath,credits_reserved:Number(process.env.AI_CREDIT_COST||1)}).select().single();if(error)throw error;
 await reserveCredit(user.id,g.id,Number(process.env.AI_CREDIT_COST||1));
 const base=process.env.NEXT_PUBLIC_APP_URL||new URL(req.url).origin;
 const {error:jobError}=await getSupabaseAdmin().from("generation_jobs").insert({generation_id:g.id,run_after: new Date().toISOString()});
 if(jobError){await getSupabaseAdmin().from("generations").update({status:"failed",error_code:"QUEUE_ERROR"}).eq("id",g.id);throw jobError;}
 return NextResponse.json({id:g.id,status:"queued",statusUrl:`${base}/api/generations/${g.id}`},{status:202});
 }catch(e){return authError(e);}}
