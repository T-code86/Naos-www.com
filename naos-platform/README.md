# NAOS Platform — Pre-Deployment Folder Package

This folder contains all phases built so far (`Phases 1–8`) for local inspection and review before final deployment (`Phase 9`).

## Quick Local View
1. Open a terminal in `naos-platform/` and start a local static server:
   - Python: `python -m http.server 8080`
   - Node: `npx serve .`
2. Open `http://localhost:8080/index.html` in your browser to browse all public pages, language switching (`en`, `fr`, `es`, `ar`, `ig`), the donation page (`donate.html`), and the admin portal (`admin/index.html`).

## Events & Updates
`events.html` combines the published events, programmes, and news sections. The former `programs.html` and `news.html` routes redirect to their sections in the combined page.

## Supabase Project Schedule
Apply `supabase/migrations/002_add_project_start_time.sql` to the existing Supabase database before saving project start times from the admin portal. Project start dates and times are optional; times are entered and displayed in West Africa Time (WAT).

Apply `supabase/migrations/003_membership_submission_documents.sql` before deploying the updated `submit-application` Edge Function. It adds membership verification fields and a private document bucket; the updated function accepts student ID or admission letter uploads (PDF, JPEG, or PNG, up to 5 MB).

Before publishing bank-transfer donations, set the verified `donationBank.bankName`, `donationBank.accountName`, and `donationBank.accountNumber` values in `js/site-config.js`. These details are public on the donation page.

Apply `supabase/migrations/004_message_privacy_consent.sql` before deploying the updated `submit-contact` Edge Function. Contact submissions now require and record privacy consent.

Apply `supabase/migrations/005_admin_audit_log_insert_policy.sql` so active administrators can record their own dashboard actions in the audit log.

## Folder Overview
- `index.html`, `about.html`, `services.html`, `projects.html`, `project-details.html`, `events.html`, `event-details.html`, `programs.html`, `program-details.html`, `news.html`, `article.html`, `leadership.html`, `join.html`, `contact.html`, `donate.html`, `donation-success.html`, `donation-pending.html`, `donation-failed.html`
- `css/` — Design tokens, global layout, components, animations, and responsive rules
- `js/` — Layout, i18n, Supabase browser client, content services, page controllers, and donation engine
- `locales/` — Translation JSON files (`en.json`, `fr.json`, `es.json`, `ar.json`, `ig.json`)
- `assets/images/placeholders/` — Placeholder media files for local preview
- `admin/` — Admin portal (`admin/index.html`), authentication/role checks, and dashboard logic
- `supabase/` — PostgreSQL schema migration, RLS & storage policies, seed data, and Edge Functions
