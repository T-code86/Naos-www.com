import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, getServiceClient, jsonResponse } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return jsonResponse({ error: "Invalid request body." }, 400);
  }
  if (body.website_trap) return jsonResponse({ ok: true });
  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const messageBody = typeof body.message_body === "string" ? body.message_body.trim() : "";
  if (!fullName || !email || !messageBody) return jsonResponse({ error: "Missing fields." }, 400);
  if (body.privacy_consent !== true) return jsonResponse({ error: "Privacy consent is required." }, 400);
  const optionalText = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : null;
  const supabase = getServiceClient();
  const { error } = await supabase.from("messages").insert({
    full_name: fullName,
    email,
    phone: optionalText(body.phone),
    country: optionalText(body.country),
    state_region: optionalText(body.state_region),
    ogbaru_village: optionalText(body.ogbaru_village),
    enquiry_category: optionalText(body.enquiry_category),
    subject: optionalText(body.subject),
    message_body: messageBody,
    privacy_consent: true,
    privacy_consent_at: new Date().toISOString(),
    status: "unread",
  });
  return error ? jsonResponse({ error: "Failed." }, 500) : jsonResponse({ ok: true });
});
