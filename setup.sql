-- Solo para un proyecto nuevo. Sustituye el texto por el UID de Vane.
begin;
create table public.prendas (
id text primary key check(id ~ '^[a-zA-Z0-9-]{1,64}$'),
name text not null, brand text not null, size text not null, price numeric(10,2) not null check(price>0),
cat text not null check(cat in ('Bebé','Niño','Niña')),
state text not null check(state in ('Disponible','Apartada','Vendida','Por confirmar')),
photo text not null check(photo=id||'.jpg' or (photo like 'data:image/jpeg;base64,%' and length(photo)<1500000)),
created_at timestamptz default now() not null
);
alter table public.prendas enable row level security;
revoke all on public.prendas from anon,authenticated;
grant select on public.prendas to anon,authenticated;
grant insert,update on public.prendas to authenticated;
create policy catalogo on public.prendas for select to anon,authenticated using(true);
create policy vane on public.prendas for all to authenticated using ((select auth.uid())='UID_DE_VANE'::uuid) with check ((select auth.uid())='UID_DE_VANE'::uuid);
insert into public.prendas(id,name,brand,size,price,cat,state,photo) values
('1886200716178206','Zapatos con moño','Rachel Shoes','7',199,'Niña','Por confirmar','1886200716178206.jpg'),
('1886199912844953','Camisa de pana','Levi’s','10-12 (M)',199,'Niño','Por confirmar','1886199912844953.jpg'),
('1886199639511647','Túnica de conejito','Gymboree','5-6 (S)',199,'Niña','Por confirmar','1886199639511647.jpg'),
('1886198856178392','Chamarra con capucha','OshKosh','7',249,'Niño','Por confirmar','1886198856178392.jpg'),
('1886199056178372','Traje de baño','Gap Kids','6-7',249,'Niño','Por confirmar','1886199056178372.jpg'),
('1886200302844914','Playera de manga larga','Polo Ralph Lauren','10-12 (M)',149,'Niño','Por confirmar','1886200302844914.jpg');
commit;
