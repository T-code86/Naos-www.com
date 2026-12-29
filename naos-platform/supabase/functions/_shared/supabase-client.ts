import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

export const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-paystack-signature",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

export function getServiceClient() {
  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function requireAdmin(req: Request, allowedRoles: string[]) {
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return { error: jsonResponse({ error: "Unauthorized" }, 401) };
  const token = authHeader.replace("Bearer ", "").trim();
  const supabase = getServiceClient();
  const { data: userRes, error } = await supabase.auth.getUser(token);
  if (error || !userRes?.user) return { error: jsonResponse({ error: "Invalid token" }, 401) };

  const { data: profile } = await supabase
    .from("admin_profiles")
    .select("*")
    .eq("user_id", userRes.user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) return { error: jsonResponse({ error: "Forbidden" }, 403) };
  if (profile.role !== "super_admin" && !allowedRoles.includes(profile.role)) {
    return { error: jsonResponse({ error: "Insufficient role" }, 403) };
  }
  return { supabase, user: userRes.user, profile };
}

export function makeReference(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
}
