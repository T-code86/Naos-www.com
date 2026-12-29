ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS start_time TIME;
