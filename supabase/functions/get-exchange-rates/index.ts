import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const supabase = getServiceClient();
  const currency = new URL(req.url).searchParams.get("currency")?.trim().toUpperCase();
  if (!currency || currency === "NGN") {
    return jsonResponse({ currency_code: "NGN", rate_to_ngn: 1, provider: "NGN_BASE", fetched_at: new Date().toISOString(), available: true });
  }
  const { data } = await supabase.from("exchange_rates").select("*").eq("currency_code", currency).eq("is_enabled_for_donation", true).maybeSingle();
  if (!data || Number(data.rate_to_ngn) <= 0) {
    return jsonResponse({ currency_code: currency, available: false, error: "Exchange rate unavailable." });
  }
  return jsonResponse({
    currency_code: currency,
    rate_to_ngn: Number(data.rate_to_ngn),
    provider: data.provider,
    fetched_at: data.fetched_at,
    available: true,
  });
});
