-- Optional inspiration photos attached to online bookings.
-- Paths are random. The public URL is stored on the booking notes for staff.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'booking-inspo',
  'booking-inspo',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "anyone upload booking inspo" on storage.objects;
create policy "anyone upload booking inspo"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'booking-inspo');

drop policy if exists "public read booking inspo" on storage.objects;
create policy "public read booking inspo"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'booking-inspo');
