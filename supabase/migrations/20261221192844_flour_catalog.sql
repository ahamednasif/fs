create table public.fs_admin (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.fs_admin enable row level security;
revoke all on public.fs_admin from public, anon, authenticated;
grant select on public.fs_admin to authenticated;
create policy self_only on public.fs_admin for select to authenticated using (id=(select auth.uid()));

create table public.fs_catalog (
  audience text primary key check (audience in ('admin','shop')),
  revision integer not null default 0,
  items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=300)
);
alter table public.fs_catalog enable row level security;
revoke all on public.fs_catalog from public, anon, authenticated;
grant select on public.fs_catalog to anon,authenticated;
grant update(items,revision) on public.fs_catalog to authenticated;
create policy visible on public.fs_catalog for select to anon,authenticated using (audience='shop');
create policy editor_read on public.fs_catalog for select to authenticated using (exists(select 1 from public.fs_admin));
create policy editor_write on public.fs_catalog for update to authenticated
using (exists(select 1 from public.fs_admin)) with check (exists(select 1 from public.fs_admin));

insert into public.fs_catalog(audience,items) values ('admin',$seed$[{"type":"cake","name":"Gold roses","image":"/menu/white-cake-with-gold-roses.jpg","detail":"Wedding","price":"","status":"Published","featured":false},{"type":"cake","name":"Lilac & ivory","image":"/menu/purple-draped-tiered-cake.jpg","detail":"Wedding","price":"","status":"Published","featured":false},{"type":"cake","name":"Red rosettes","image":"/menu/red-rose-cake.jpg","detail":"Celebration","price":"","status":"Published","featured":false},{"type":"cake","name":"Pink garden","image":"/menu/pink-floral-tiered-cake.jpg","detail":"Celebration","price":"","status":"Published","featured":false},{"type":"cake","name":"Animal friends","image":"/menu/animal-theme-cake.jpg","detail":"Celebration","price":"","status":"Published","featured":false},{"type":"cake","name":"Blue dessert table","image":"/menu/blue-dessert-table.jpg","detail":"Dessert table","price":"","status":"Published","featured":false},{"type":"dessert","name":"French Apple Pie in a Can","image":"/menu/french-apple-pie-in-a-can.jpg","detail":"","price":"","status":"Enquiry","featured":false},{"type":"dessert","name":"Lebanese Golden Mahalabia","image":"/menu/lebanese-golden-mahalabia-in-can.jpg","detail":"","price":"","status":"Enquiry","featured":false},{"type":"dessert","name":"Finnish Lemon Blueberry Cloud","image":"/menu/finnish-lemon-blueberry-cloud-in-can.jpg","detail":"","price":"","status":"Enquiry","featured":false},{"type":"dessert","name":"Filipino Mango Float","image":"/menu/filipino-mango-float-in-can.jpg","detail":"","price":"","status":"Enquiry","featured":false},{"type":"class","name":"Two-tier wedding cake workshop","image":"/menu/cake-decorating.jpg","detail":"Learn to support, stack and finish two cake tiers.","price":"","status":"Enquiry","featured":false},{"year":"2024","name":"NVQ Level 4 Cake Decorator","detail":"National Certificate, Sri Lanka","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/nvq.jpg","caption":"National Certificate in Cake Decorating, NVQ Level 4, 2024"},{"year":"2023","name":"Sri Lanka Talent Awards","detail":"Talent Hub recognised Flour Shower in the Rising Stars – Women Entrepreneurs category.","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/rising-stars.jpg","caption":"Rising Stars – Women Entrepreneurs certificate for Flour Shower"},{"year":"2021","name":"Diploma in Confectionary Art with Merit","detail":"Nest Academy Sri Lanka and Dec-O-Cake","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/diploma.jpg","caption":"Diploma in Confectionary Art with Merit, Nest Academy and Dec-O-Cake, 2021"},{"year":"2020","name":"Level 3 Certificate in Sugarcraft","detail":"City & Guilds, through Nest Academy","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/sugarcraft.jpg","caption":"City & Guilds Level 3 Certificate in Sugarcraft, 2020"},{"year":"2020","name":"Sri Lanka Cake Awards","detail":"Shahma received a plaque of recognition for her cupcake entry at the Galadari Hotel in Colombo.","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/plaque.jpg","caption":"Cupcake category plaque presentation, Sri Lanka Cake Awards 2020"},{"year":"","name":"Chocolate techniques and sugar art","detail":"At The Culinary Academy by Chef DK, Shahma also trained in chocolate techniques, pulled sugar and blown sugar.","type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/chocolate.jpg","caption":"Chocolate Techniques and Sugar Art certificate from The Culinary Academy by Chef DK"},{"year":"","name":"Homepreneur Awards","detail":"The Homepreneur Awards recognised Shahma as an NRI winner.","type":"achievement","price":"","featured":false,"status":"Published","image":"","caption":""},{"year":"","name":"Certificate presentation","detail":"","galleryOnly":true,"type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/ceremony.jpg","caption":"Certificate presentation at the Finest Bakes Institute ceremony, 2020"},{"year":"","name":"Cupcake participation certificate","detail":"","galleryOnly":true,"type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/cupcake.jpg","caption":"Certificate of participation in the Cupcake Award, 2020"},{"year":"","name":"Cake and talent awards medals","detail":"","galleryOnly":true,"type":"achievement","price":"","featured":false,"status":"Published","image":"/achievements/medals.jpg","caption":"Sri Lanka Cake Award and Exhibition 2020 and Sri Lanka Talent Awards 2023 medals"}]$seed$);
insert into public.fs_catalog(audience,items) select 'shop',items from public.fs_catalog where audience='admin';

create function public.fs_save(expected integer, entries jsonb) returns integer
language plpgsql security invoker set search_path='' as $$
begin
  if exists(select 1 from jsonb_array_elements(entries) i group by lower(trim(i->>'name')) having count(*)>1)
    then raise exception 'Each entry needs a unique name.'; end if;
  update public.fs_catalog set items=entries,revision=expected+1
    where audience='admin' and revision=expected;
  if not found then raise exception 'Access denied or catalogue changed. Reload before editing.'; end if;
  update public.fs_catalog set items=coalesce((select jsonb_agg(i order by n)
    from jsonb_array_elements(entries) with ordinality as a(i,n)
    where i->>'status' in ('Published','Enquiry','Available','Sold out')),'[]'::jsonb),revision=expected+1
    where audience='shop';
  if not found then raise exception 'Shop unavailable'; end if;
  return expected+1;
end $$;
revoke all on function public.fs_save(integer,jsonb) from public,anon;
grant execute on function public.fs_save(integer,jsonb) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('flour-images','flour-images',false,5242880,array['image/webp']);
create policy fs_upload on storage.objects for insert to authenticated
with check (bucket_id='flour-images' and exists(select 1 from public.fs_admin));
create policy fs_preview on storage.objects for select to authenticated
using (bucket_id='flour-images' and exists(select 1 from public.fs_admin));
create policy fs_published on storage.objects for select to anon,authenticated
using (bucket_id='flour-images' and exists(
  select 1 from public.fs_catalog c where c.audience='shop'
  and c.items @> jsonb_build_array(jsonb_build_object('image','storage:'||storage.objects.name))
));
