CREATE POLICY "Admins create own audit logs"
  ON public.activity_logs
  FOR INSERT
  WITH CHECK (
    actor_user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.admin_profiles ap
      WHERE ap.id = actor_admin_id
        AND ap.user_id = auth.uid()
        AND ap.is_active = TRUE
    )
  );
