import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse, makeReference } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const body = await req.json();
  const donorName = String(body.donor_name || "").trim();
  const donorEmail = String(body.donor_email || "").trim();
  const donorCountry = String(body.donor_country || "").trim();
  const currency = String(body.currency || "NGN").trim().toUpperCase();
  const amount = Number(body.amount);
  if (!donorName || !donorEmail || !donorCountry || !body.consent_given || !Number.isFinite(amount) || amount <= 0) {
    return jsonResponse({ error: "Invalid donation payload." }, 400);
  }
  const supabase = getServiceClient();
  let rateToNgn = 1;
  let provider = "NGN_BASE";
  let fetchedAt = new Date().toISOString();
  if (currency !== "NGN") {
    const { data: rateRow } = await supabase.from("exchange_rates").select("*").eq("currency_code", currency).eq("is_enabled_for_donation", true).maybeSingle();
    if (!rateRow || Number(rateRow.rate_to_ngn) <= 0) return jsonResponse({ error: "Currency rate unavailable." }, 400);
    rateToNgn = Number(rateRow.rate_to_ngn);
    provider = String(rateRow.provider);
    fetchedAt = String(rateRow.fetched_at);
  }
  const ref = makeReference("NAOS-PAY");
  const { data: donation, error } = await supabase.from("donations").insert({
    donor_name: donorName,
    donor_email: donorEmail,
    donor_country: donorCountry,
    anonymous: Boolean(body.anonymous),
    original_amount: amount,
    original_currency: currency,
    ngn_equivalent: Number((amount * rateToNgn).toFixed(2)),
    exchange_rate: rateToNgn,
    exchange_rate_provider: provider,
    exchange_rate_timestamp: fetchedAt,
    payment_method: "card",
    payment_reference: ref,
    payment_status: "pending",
  }).select("*").single();
  if (error || !donation) return jsonResponse({ error: "Failed to create donation." }, 500);

  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  const siteUrl = Deno.env.get("PUBLIC_SITE_URL") || new URL(req.url).origin;
  if (!secret) return jsonResponse({ donation_id: donation.id, reference: ref, gateway_configured: false });

  const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: donorEmail,
      amount: Math.round(amount * 100),
      currency,
      reference: ref,
      callback_url: `${siteUrl}/donation-success.html?ref=${encodeURIComponent(ref)}`,
    }),
  });
  const psJson = await psRes.json();
  if (!psRes.ok || !psJson?.status) return jsonResponse({ error: "Gateway error." }, 502);
  return jsonResponse({ donation_id: donation.id, reference: ref, authorization_url: psJson.data.authorization_url });
});
