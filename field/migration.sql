create table public.ub_field_photos(
    name text primary key, author text not null, source_url text not null, licence text not null,
    image bytea not null, mime text not null default 'image/webp'
);
alter table public.ub_field_photos enable row level security;
revoke all on public.ub_field_photos from anon,authenticated;
create table public.ub_model_controls(
    id int primary key check(id=1), policy boolean not null default true,
    regional boolean not null default true, rain boolean not null default true,
    requested_at timestamptz
);
insert into public.ub_model_controls(id) values(1);
create table public.ub_demand(
    market text not null check(char_length(market) between 2 and 60),
    product text not null check(char_length(product) between 2 and 80),
    month date not null check(extract(day from month)=1 and month < date_trunc('month',current_date)),
    kg numeric not null check(kg>=0 and kg<=1000000000),
    primary key(market,product,month)
);
create or replace function public.ub_forecast_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.users where id=auth.uid() and role='admin' and is_active is true);
$$;
revoke all on function public.ub_forecast_admin() from public,anon;
grant execute on function public.ub_forecast_admin() to authenticated;
alter table public.ub_model_controls enable row level security;
alter table public.ub_demand enable row level security;
revoke all on public.ub_model_controls, public.ub_demand from anon,authenticated;
grant select on public.ub_model_controls,public.ub_demand to anon,authenticated;
grant update on public.ub_model_controls to authenticated;
grant insert,update,delete on public.ub_demand to authenticated;
create policy read_settings on public.ub_model_controls for select to anon,authenticated using (true);
create policy edit_settings on public.ub_model_controls for update to authenticated using ((select public.ub_forecast_admin())) with check ((select public.ub_forecast_admin()));
create policy read_totals on public.ub_demand for select to anon,authenticated using (true);
create policy edit_totals on public.ub_demand for all to authenticated using ((select public.ub_forecast_admin())) with check ((select public.ub_forecast_admin()));
