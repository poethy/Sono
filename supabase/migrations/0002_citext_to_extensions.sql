-- Keep extensions out of the exposed public schema (Supabase lint 0014).
alter extension citext set schema extensions;

-- Intentionally public SECURITY DEFINER functions (flagged by lints 0028/0029):
--   count_download(uuid): lets anyone, signed in or not, bump a sticker's download counter.
--   is_admin(): only tells the caller about their own admin status.
