import { getSupabaseClient, getSupabaseConfig } from '../../js/supabase-client.js';

export function canAccessFinance(role) {
  return role === 'super_admin' || role === 'finance_admin';
}
export function canAccessContent(role) {
  return role === 'super_admin' || role === 'content_admin' || role === 'editor';
}

export async function signInAdmin(email, password) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Supabase not configured in js/site-config.js.' };
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data?.session) return { ok: false, error: error?.message || 'Sign-in failed.' };

  const profile = await loadCurrentAdminProfile(data.user.id);
  if (!profile) {
    await sb.auth.signOut();
    return { ok: false, error: 'No active NAOS administrator profile found for this user.' };
  }
  return { ok: true, session: data.session, profile };
}

export async function signOutAdmin() {
  const sb = getSupabaseClient();
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function loadCurrentAdminProfile(explicitUserId = null) {
  const sb = getSupabaseClient();
  if (!sb) return null;
  let userId = explicitUserId;
  if (!userId) {
    const { data, error } = await sb.auth.getSession();
    if (error) throw new Error(error.message);
    userId = data?.session?.user?.id || null;
  }
  if (!userId) return null;
  const { data: profile, error } = await sb.from('admin_profiles').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile || !profile.is_active) return null;
  return profile;
}

export async function invokeAdminEdgeFunction(functionName, payload) {
  const sb = getSupabaseClient();
  const { functionsBaseUrl, anonKey, isConfigured } = getSupabaseConfig();
  if (!sb || !isConfigured || !functionsBaseUrl) return { ok: false, error: 'Supabase not configured.' };
  const { data: sess } = await sb.auth.getSession();
  const token = sess?.session?.access_token;
  if (!token) return { ok: false, error: 'Admin session token missing.' };

  const res = await fetch(`${functionsBaseUrl.replace(/\/+$/, '')}/${functionName}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: anonKey, Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok ? { ok: true, data } : { ok: false, error: data.error || 'Action failed.', data };
}

export async function recordAdminAuditLog(profile, action, entityType, entityId = null, details = {}) {
  const sb = getSupabaseClient();
  if (!sb || !profile) return { ok: false, error: 'Admin session unavailable.' };
  const { error } = await sb.from('activity_logs').insert({
    actor_user_id: profile.user_id,
    actor_admin_id: profile.id,
    action,
    entity_type: entityType,
    entity_id: entityId ? String(entityId) : null,
    details,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}
