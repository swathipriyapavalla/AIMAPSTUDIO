import { getSupabaseAdmin } from "@/lib/supabase/admin";
export async function reserveCredit(userId: string, generationId: string, cost: number) {
  const { data, error } = await getSupabaseAdmin().rpc("reserve_generation_credit", {
    p_user_id: userId, p_generation_id: generationId, p_amount: cost
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("INSUFFICIENT_CREDITS");
}
export async function settleCredit(generationId: string, success: boolean) {
  const { error } = await getSupabaseAdmin().rpc("settle_generation_credit", {
    p_generation_id: generationId, p_success: success
  });
  if (error) throw new Error(error.message);
}
