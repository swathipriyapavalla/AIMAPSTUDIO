import { NextResponse } from "next/server";
import { requireUser, authError } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(); const { id } = await params;
    const { data: run, error } = await getSupabaseAdmin().from("agent_runs").select("id,status,workflow_code,input,output,error_code,created_at,started_at,completed_at,agent_tasks(agent_code,sequence_no,status,output,error_code,started_at,completed_at)").eq("id", id).eq("user_id", user.id).single();
    if (error || !run) return NextResponse.json({ error: "Agent run not found" }, { status: 404 });
    return NextResponse.json(run);
  } catch (error) { return authError(error); }
}
