-- Saving a booking failed with "gen_random_bytes(integer) does not exist"
-- and opening a manage link failed with "digest(text, unknown) does not exist".
-- The booking functions lock search_path to public, which hides pgcrypto,
-- and current Postgres only provides digest(bytea, text).

create extension if not exists pgcrypto with schema extensions;

create or replace function public.hash_manage_token(p_token text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
  select encode(digest(convert_to(p_token, 'utf8'), 'sha256'), 'hex');
$$;

alter function public.create_public_booking(
  uuid[],
  uuid,
  timestamptz,
  text,
  text,
  text,
  text,
  boolean,
  boolean,
  public.booking_source
) set search_path = public, extensions;
