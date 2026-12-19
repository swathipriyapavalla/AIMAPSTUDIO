import { NextResponse } from "next/server";
import { requireAdmin, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
export async function GET(){try{await requireAdmin();const {data,error}=await getSupabaseAdmin().from("profiles").select("id,full_name,company_name,role,created_at").order("created_at",{ascending:false}).limit(100);if(error)throw error;return NextResponse.json({users:data});}catch(e){return authError(e);}}
