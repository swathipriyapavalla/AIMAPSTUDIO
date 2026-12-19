import { NextResponse } from "next/server";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ALLOWED_MIME, MAX_UPLOAD_BYTES } from "@/lib/validation";
import { z } from "zod";
export async function POST(req:Request){try{const user=await requireUser();const body=z.object({filename:z.string().min(1).max(180),contentType:z.enum(["image/jpeg","image/png","image/webp"]),size:z.number().int().positive().max(MAX_UPLOAD_BYTES)}).parse(await req.json());if(!ALLOWED_MIME.includes(body.contentType))return NextResponse.json({error:"Unsupported image type"},{status:415});const ext=body.contentType==="image/png"?"png":body.contentType==="image/webp"?"webp":"jpg";const path=`${user.id}/source/${crypto.randomUUID()}.${ext}`;const {data,error}=await getSupabaseAdmin().storage.from("interior-private").createSignedUploadUrl(path,{upsert:false});if(error)throw error;return NextResponse.json({path,signedUrl:data.signedUrl,token:data.token});}catch(e){return authError(e);}}
