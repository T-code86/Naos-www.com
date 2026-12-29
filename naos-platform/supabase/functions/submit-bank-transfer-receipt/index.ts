import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse, makeReference } from "../_shared/supabase-client.ts";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const fd = await req.formData();
  const donorName = String(fd.get("donor_name") || "").trim();
  const donorEmail = String(fd.get("donor_email") || "").trim();
  const donorCountry = String(fd.get("donor_country") || "").trim();
  const currency = String(fd.get("currency") || "NGN").trim().toUpperCase();
  const amount = Number(fd.get("amount"));
  const file = fd.get("receipt");
  if (!donorName || !donorEmail || !donorCountry || !(file instanceof File)) return jsonResponse({ error: "Missing fields or receipt." }, 400);
  const ext = ALLOWED[file.type];
  if (!ext || file.size > 5 * 1024 * 1024) return jsonResponse({ error: "Invalid file type or >5MB." }, 400);

  const supabase = getServiceClient();
  let rateToNgn = 1;
  let provider = "NGN_BASE";
  let fetchedAt = new Date().toISOString();
  if (currency !== "NGN") {
    const { data: rateRow } = await supabase.from("exchange_rates").select("*").eq("currency_code", currency).eq("is_enabled_for_donation", true).maybeSingle();
    if (!rateRow || Number(rateRow.rate_to_ngn) <= 0) return jsonResponse({ error: "Rate unavailable." }, 400);
    rateToNgn = Number(rateRow.rate_to_ngn);
    provider = String(rateRow.provider);
    fetchedAt = String(rateRow.fetched_at);
  }
  const ref = String(fd.get("payment_reference") || "").trim() || makeReference("NAOS-TRF");
  const { data: donation, error } = await supabase.from("donations").insert({
    donor_name: donorName,
    donor_email: donorEmail,
    donor_country: donorCountry,
    anonymous: String(fd.get("anonymous") || "false") === "true",
    original_amount: amount,
    original_currency: currency,
    ngn_equivalent: Number((amount * rateToNgn).toFixed(2)),
    exchange_rate: rateToNgn,
    exchange_rate_provider: provider,
    exchange_rate_timestamp: fetchedAt,
    payment_method: "bank_transfer",
    payment_reference: ref,
    payment_status: "pending",
  }).select("*").single();
  if (error || !donation) return jsonResponse({ error: "Failed to save donation." }, 500);

  const path = `receipts/${donation.id}/${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from("donation-receipts").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
  if (upErr) return jsonResponse({ error: "Receipt upload failed." }, 500);

  await supabase.from("donation_receipts").insert({
    donation_id: donation.id,
    storage_path: path,
    file_name: file.name,
    file_type: file.type,
    verification_status: "pending",
  });

  return jsonResponse({ reference: ref, status: "pending" });
});
