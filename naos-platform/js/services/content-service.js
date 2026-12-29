import { getSupabaseClient, invokeEdgeFunction } from '../supabase-client.js';

export async function fetchPublishedProjects() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.from('projects').select('*').eq('is_published', true).order('created_at', { ascending: false });
  return error ? null : data;
}

export async function fetchPublishedEvents() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.from('events').select('*').eq('is_published', true).order('event_date', { ascending: true });
  return error ? null : data;
}

export async function fetchPublishedPrograms() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.from('programs').select('*').eq('is_published', true).order('created_at', { ascending: false });
  return error ? null : data;
}

export async function fetchApprovedServices() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.from('services').select('*').eq('is_approved', true).order('display_order', { ascending: true });
  return error ? null : data;
}

export async function fetchPublishedNews() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.from('news_articles').select('*').eq('is_published', true).order('published_at', { ascending: false });
  return error ? null : data;
}

export async function fetchLeadershipDirectory() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const [leadersRes, posRes] = await Promise.all([
    sb.from('leaders').select('*').eq('is_published', true).order('display_order', { ascending: true }),
    sb.from('leadership_positions').select('*').eq('is_active', true).order('display_order', { ascending: true }),
  ]);
  return {
    leaders: leadersRes.error ? [] : leadersRes.data || [],
    positions: posRes.error ? [] : posRes.data || [],
  };
}

export async function fetchApprovedTestimonials() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb
    .from('testimonials')
    .select('id, author_name, is_anonymous_public, institution, department_or_level, photo_url, message, rating, created_at')
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })
    .limit(12);
  return error ? null : data;
}

export async function submitTestimonialForModeration(payload) {
  if (!Number.isInteger(payload.rating) || payload.rating < 1 || payload.rating > 5) {
    return { ok: false, error: 'Please choose a rating from 1 to 5.' };
  }
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, unconfigured: true };
  const { error } = await sb.from('testimonials').insert({
    author_name: payload.author_name,
    is_anonymous_public: Boolean(payload.is_anonymous_public),
    institution: payload.institution || null,
    department_or_level: payload.department_or_level || null,
    rating: payload.rating,
    message: payload.message,
    moderation_status: 'pending',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchVerifiedFundraisingSummary() {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('get_verified_fundraising_summary');
  if (error || !Array.isArray(data) || !data[0]) return null;
  return {
    verifiedTotalNgn: Number(data[0].verified_total_ngn || 0),
    verifiedDonorCount: Number(data[0].verified_donor_count || 0),
  };
}

export async function submitContactMessage(payload) {
  return invokeEdgeFunction('submit-contact', { method: 'POST', body: payload });
}

export async function submitApplication(payload) {
  return invokeEdgeFunction('submit-application', { method: 'POST', body: payload });
}

export async function subscribeNewsletter(payload) {
  return invokeEdgeFunction('subscribe-newsletter', { method: 'POST', body: payload });
}
