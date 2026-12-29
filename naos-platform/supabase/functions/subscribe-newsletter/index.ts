import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const body = await req.json();
  if (!body.email || !body.consent_given) return jsonResponse({ error: "Email and consent required." }, 400);
  const supabase = getServiceClient();
  await supabase.from("newsletter_subscribers").upsert({
    email: String(body.email).trim().toLowerCase(),
    consent_given: true,
    is_subscribed: true,
  }, { onConflict: "email" });
  return jsonResponse({ ok: true });
});
