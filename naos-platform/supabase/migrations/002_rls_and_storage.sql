CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_profiles ap WHERE ap.user_id = auth.uid() AND ap.is_active = TRUE);
$$;

CREATE OR REPLACE FUNCTION public.has_admin_role(required_roles TEXT[])
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_profiles ap
    WHERE ap.user_id = auth.uid() AND ap.is_active = TRUE
      AND (ap.role = 'super_admin' OR ap.role = ANY(required_roles))
  );
$$;

CREATE OR REPLACE FUNCTION public.get_verified_fundraising_summary()
RETURNS TABLE (verified_total_ngn NUMERIC(14, 2), verified_donor_count BIGINT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(SUM(d.ngn_equivalent), 0)::NUMERIC(14, 2), COUNT(*)::BIGINT
  FROM public.donations d WHERE d.payment_status = 'verified';
$$;

GRANT EXECUTE ON FUNCTION public.get_verified_fundraising_summary() TO anon, authenticated;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_profiles','admin_permissions','leadership_positions','leaders','regional_representatives',
    'school_representatives','projects','project_images','events','event_registrations','programs',
    'program_applications','services','news_articles','messages','members','volunteer_applications',
    'donation_campaigns','exchange_rates','donations','donation_receipts','payment_transactions',
    'testimonials','newsletter_subscribers','site_settings','translations','activity_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
  END LOOP;
END;
$$;

CREATE POLICY "Public read published projects" ON public.projects FOR SELECT USING (is_published = TRUE OR public.is_active_admin());
CREATE POLICY "Public read published events" ON public.events FOR SELECT USING (is_published = TRUE OR public.is_active_admin());
CREATE POLICY "Public read published programs" ON public.programs FOR SELECT USING (is_published = TRUE OR public.is_active_admin());
CREATE POLICY "Public read approved services" ON public.services FOR SELECT USING (is_approved = TRUE OR public.is_active_admin());
CREATE POLICY "Public read published news" ON public.news_articles FOR SELECT USING (is_published = TRUE OR public.is_active_admin());
CREATE POLICY "Public read published leaders" ON public.leaders FOR SELECT USING (is_published = TRUE OR public.is_active_admin());
CREATE POLICY "Public read active positions" ON public.leadership_positions FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "Public read active campaigns" ON public.donation_campaigns FOR SELECT USING (is_active = TRUE OR public.is_active_admin());
CREATE POLICY "Public read enabled rates" ON public.exchange_rates FOR SELECT USING (is_enabled_for_donation = TRUE OR public.has_admin_role(ARRAY['finance_admin']));
CREATE POLICY "Public read approved testimonials" ON public.testimonials FOR SELECT USING (moderation_status = 'approved' OR public.is_active_admin());
CREATE POLICY "Public insert pending testimonial" ON public.testimonials FOR INSERT WITH CHECK (moderation_status = 'pending');

CREATE POLICY "Admins manage content" ON public.projects FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage events" ON public.events FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage programs" ON public.programs FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage news" ON public.news_articles FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage leaders" ON public.leaders FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage members" ON public.members FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins manage messages" ON public.messages FOR ALL USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));
CREATE POLICY "Admins moderate testimonials" ON public.testimonials FOR UPDATE USING (public.has_admin_role(ARRAY['content_admin','editor'])) WITH CHECK (public.has_admin_role(ARRAY['content_admin','editor']));

CREATE POLICY "Finance read donations" ON public.donations FOR SELECT USING (public.has_admin_role(ARRAY['finance_admin']));
CREATE POLICY "Finance read receipts" ON public.donation_receipts FOR SELECT USING (public.has_admin_role(ARRAY['finance_admin']));
CREATE POLICY "Finance manage fx" ON public.exchange_rates FOR ALL USING (public.has_admin_role(ARRAY['finance_admin'])) WITH CHECK (public.has_admin_role(ARRAY['finance_admin']));
CREATE POLICY "Admins read logs" ON public.activity_logs FOR SELECT USING (public.is_active_admin());
CREATE POLICY "Admins read own profile" ON public.admin_profiles FOR SELECT USING (user_id = auth.uid() OR public.has_admin_role(ARRAY['super_admin']));

INSERT INTO storage.buckets (id, name, public)
VALUES ('naos-media', 'naos-media', TRUE), ('donation-receipts', 'donation-receipts', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Finance read private receipts"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'donation-receipts' AND public.has_admin_role(ARRAY['finance_admin']));
