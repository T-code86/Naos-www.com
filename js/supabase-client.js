import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

let cachedClient = null;

export function getSupabaseConfig() {
  const cfg = window.NAOS_CONFIG || {};
  const url = String(cfg.SUPABASE_URL || '').trim();
  const anonKey = String(cfg.SUPABASE_ANON_KEY || '').trim();
  const functionsBaseUrl =
    String(cfg.SUPABASE_FUNCTIONS_URL || '').trim() ||
    (url ? `${url.replace(/\/+$/, '')}/functions/v1` : '');

  const isConfigured =
    Boolean(url && anonKey) &&
    !url.includes('YOUR_PROJECT_ID') &&
    !anonKey.includes('YOUR_SUPABASE_ANON_KEY');

  return { url, anonKey, functionsBaseUrl, isConfigured };
}

export function getSupabaseClient() {
  if (cachedClient) return cachedClient;
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;

  cachedClient = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return cachedClient;
}

export async function invokeEdgeFunction(functionName, { method = 'POST', body = null, query = '' } = {}) {
  const { functionsBaseUrl, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured || !functionsBaseUrl) {
    return { ok: false, unconfigured: true, error: 'Supabase is not yet configured in js/site-config.js.' };
  }

  const endpoint = `${functionsBaseUrl.replace(/\/+$/, '')}/${functionName}${query ? `?${query}` : ''}`;
  const headers = { apikey: anonKey, Authorization: `Bearer ${anonKey}` };
  const options = { method, headers };

  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== null && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(endpoint, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || `Request failed (${res.status}).`, data };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error calling Edge Function.' };
  }
}
