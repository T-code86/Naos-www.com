import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { getServiceClient, jsonResponse } from "../_shared/supabase-client.ts";

serve(async (req: Request) => {
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("PAYSTACK_SECRET_KEY") || "";
  const sig = req.headers.get("x-paystack-signature") || "";
  const raw = await req.text();
  if (!secret || !sig) return jsonResponse({ error: "Unauthorized webhook" }, 401);

  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const buf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== sig.toLowerCase()) return jsonResponse({ error: "Invalid signature" }, 401);

  const evt = JSON.parse(raw);
  const ref = String(evt?.data?.reference || "").trim();
  const supabase = getServiceClient();
  if (evt.event === "charge.success" && ref) {
    await supabase.from("donations").update({ payment_status: "verified", verified_at: new Date().toISOString() }).eq("payment_reference", ref);
  }
  return jsonResponse({ received: true });
});
