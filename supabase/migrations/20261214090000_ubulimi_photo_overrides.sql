create table public.ub_photo_overrides (
 slot integer primary key check(slot in (0,1,2,3,4,6,7,8)),
 url text check(url is null or (length(url)<=2048 and url ~ '^https://'))
);
alter table public.ub_photo_overrides enable row level security;
revoke all on public.ub_photo_overrides from anon, authenticated;
grant select on public.ub_photo_overrides to anon, authenticated;
grant insert, update on public.ub_photo_overrides to authenticated;
create policy read_photos on public.ub_photo_overrides for select to anon,authenticated using (true);
create policy add_photo on public.ub_photo_overrides for insert to authenticated with check ((select public.ub_forecast_admin()));
create policy update_photo on public.ub_photo_overrides for update to authenticated using ((select public.ub_forecast_admin())) with check ((select public.ub_forecast_admin()));
