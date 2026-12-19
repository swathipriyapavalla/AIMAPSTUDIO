import { NextResponse } from "next/server";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { signedImageUrl } from "@/lib/storage";
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){try{const user=await requireUser();const {id}=await params;const {data:g,error}=await getSupabaseAdmin().from("generations").select("*").eq("id",id).eq("user_id",user.id).single();if(error||!g)return NextResponse.json({error:"Not found"},{status:404});return NextResponse.json({id:g.id,status:g.status,style:g.design_style,outputUrl:g.output_storage_path?await signedImageUrl(g.output_storage_path):null,error:g.error_code});}catch(e){return authError(e);}}
