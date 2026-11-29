-- Usernames are already forced to lowercase by the check constraint, so citext adds nothing, and
-- moving the extension (0002) left the API's schema cache pointing at the old type
-- ("type public.citext does not exist" on profile updates). Plain text it is.
alter table public.profiles drop constraint profiles_username_check;
alter table public.profiles alter column username type text;
alter table public.profiles add constraint profiles_username_check check (username ~ '^[a-z0-9_]{3,20}$');
drop extension if exists citext;
notify pgrst, 'reload schema';
