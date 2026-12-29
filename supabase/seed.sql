INSERT INTO public.leadership_positions (title, category, display_order, is_active)
VALUES
  ('President', 'executive', 1, TRUE),
  ('Vice President', 'executive', 2, TRUE),
  ('Secretary', 'executive', 3, TRUE),
  ('Assistant Secretary', 'executive', 4, TRUE),
  ('Financial Secretary', 'executive', 5, TRUE),
  ('Treasurer', 'executive', 6, TRUE),
  ('Public Relations Officer', 'executive', 7, TRUE),
  ('Assistant Public Relations Officer', 'executive', 8, TRUE),
  ('Provost', 'executive', 9, TRUE),
  ('Assistant Provost', 'executive', 10, TRUE),
  ('Welfare Manager', 'executive', 11, TRUE),
  ('Assistant Welfare Manager', 'executive', 12, TRUE),
  ('Organising Secretary', 'executive', 13, TRUE),
  ('Social Media Manager', 'executive', 14, TRUE),
  ('Regional Representative', 'regional', 15, TRUE),
  ('School Representative', 'school', 16, TRUE),
  ('Committee Volunteer', 'committee', 17, TRUE),
  ('Other', 'other', 18, TRUE)
ON CONFLICT (title) DO NOTHING;
