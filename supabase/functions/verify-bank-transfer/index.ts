import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, jsonResponse, requireAdmin } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const auth = await requireAdmin(req, ["finance_admin"]);
  if ("error" in auth) return auth.error;
  const { supabase, user, profile } = auth;
  const body = await req.json();
  const receiptId = String(body.receipt_id || "").trim();
  const decision = String(body.decision || "").trim();
  if (!receiptId || !["verified", "rejected"].includes(decision)) return jsonResponse({ error: "Invalid input." }, 400);

  const { data: receipt } = await supabase.from("donation_receipts").select("*").eq("id", receiptId).maybeSingle();
  if (!receipt) return jsonResponse({ error: "Receipt not found." }, 404);

  const now = new Date().toISOString();
  await supabase.from("donation_receipts").update({ verification_status: decision, reviewed_by: profile.id, reviewed_at: now }).eq("id", receipt.id);
  await supabase.from("donations").update({ payment_status: decision === "verified" ? "verified" : "rejected", verified_at: decision === "verified" ? now : null }).eq("id", receipt.donation_id);
  await supabase.from("activity_logs").insert({
    actor_user_id: user.id,
    actor_admin_id: profile.id,
    action: `bank_transfer_${decision}`,
    entity_type: "donation_receipt",
    entity_id: receipt.id,
    details: { donation_id: receipt.donation_id },
  });
  return jsonResponse({ receipt_id: receipt.id, status: decision });
});
