import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = new URL(req.url);
  let ref = url.searchParams.get("reference")?.trim();
  if (!ref && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    ref = String(b.reference || "").trim();
  }
  if (!ref) return jsonResponse({ error: "Missing reference." }, 400);
  const supabase = getServiceClient();
  const { data: donation } = await supabase.from("donations").select("*").eq("payment_reference", ref).maybeSingle();
  if (!donation) return jsonResponse({ error: "Donation not found." }, 404);

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return jsonResponse({ reference: ref, status: donation.payment_status, verified: donation.payment_status === "verified" });

  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(ref)}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const data = await res.json();
  const ok = res.ok && data?.status && data?.data?.status === "success"
    && Math.abs(Number(data.data.amount || 0) / 100 - Number(donation.original_amount)) < 0.01
    && String(data.data.currency || "").toUpperCase() === String(donation.original_currency).toUpperCase();

  if (ok) {
    const now = new Date().toISOString();
    await supabase.from("donations").update({ payment_status: "verified", verified_at: donation.verified_at || now }).eq("id", donation.id);
    return jsonResponse({ reference: ref, status: "verified", verified: true });
  }
  return jsonResponse({ reference: ref, status: "failed", verified: false });
});
