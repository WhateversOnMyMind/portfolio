-- Run in the Supabase SQL Editor and download the single result row as JSON.
-- The result includes drafts. Keep the file private and outside the repo.
SELECT
  (SELECT coalesce(json_agg(p ORDER BY p.id), '[]'::json)
   FROM (SELECT id, title, body, date, flairs, status, created, updated
         FROM public.projects) AS p) AS projects,
  (SELECT coalesce(json_agg(g ORDER BY g.id), '[]'::json)
   FROM (SELECT id, url, caption, created FROM public.gallery) AS g) AS gallery;
