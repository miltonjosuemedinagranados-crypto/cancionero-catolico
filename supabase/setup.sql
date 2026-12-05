-- Cancionero Católico · base de datos compartida con grupos e invitaciones por código.
-- Pegar completo en Supabase → SQL Editor → Run.

create table if not exists grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  codigo text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  creado_por uuid default auth.uid(),
  creado timestamptz default now()
);

create table if not exists miembros (
  grupo_id uuid references grupos(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'miembro' check (rol in ('admin','miembro')),
  primary key (grupo_id, user_id)
);

create table if not exists cantos (
  id text primary key,
  grupo_id uuid not null references grupos(id) on delete cascade,
  datos jsonb not null,
  actualizado timestamptz default now(),
  actualizado_por uuid default auth.uid()
);

create table if not exists esquemas (
  id text primary key,
  grupo_id uuid not null references grupos(id) on delete cascade,
  datos jsonb not null,
  actualizado timestamptz default now()
);

create or replace function es_miembro(g uuid) returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from miembros where grupo_id = g and user_id = auth.uid()) $$;

create or replace function es_admin(g uuid) returns boolean
language sql security definer stable set search_path = public as
$$ select exists (select 1 from miembros where grupo_id = g and user_id = auth.uid() and rol = 'admin') $$;

alter table grupos enable row level security;
alter table miembros enable row level security;
alter table cantos enable row level security;
alter table esquemas enable row level security;

create policy grupos_ver on grupos for select using (es_miembro(id));
create policy miembros_ver on miembros for select using (es_miembro(grupo_id));
create policy miembros_quitar on miembros for delete using (es_admin(grupo_id) or user_id = auth.uid());
create policy cantos_todo on cantos for all using (es_miembro(grupo_id)) with check (es_miembro(grupo_id));
create policy esquemas_todo on esquemas for all using (es_miembro(grupo_id)) with check (es_miembro(grupo_id));

-- Crear un grupo (quien lo crea queda como administrador)
create or replace function crear_grupo(p_nombre text, p_mi_nombre text) returns grupos
language plpgsql security definer set search_path = public as $$
declare g grupos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  insert into grupos(nombre) values (p_nombre) returning * into g;
  insert into miembros(grupo_id, user_id, nombre, rol) values (g.id, auth.uid(), p_mi_nombre, 'admin');
  return g;
end $$;

-- Unirse con el código de invitación
create or replace function unirse_a_grupo(p_codigo text, p_mi_nombre text) returns grupos
language plpgsql security definer set search_path = public as $$
declare g grupos;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select * into g from grupos where codigo = upper(trim(p_codigo));
  if not found then raise exception 'Código inválido'; end if;
  insert into miembros(grupo_id, user_id, nombre) values (g.id, auth.uid(), p_mi_nombre)
    on conflict do nothing;
  return g;
end $$;

-- Solo el administrador puede cambiar el código (para que un código viejo deje de servir)
create or replace function nuevo_codigo(p_grupo uuid) returns text
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if not es_admin(p_grupo) then raise exception 'Solo el administrador'; end if;
  n := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  update grupos set codigo = n where id = p_grupo;
  return n;
end $$;

-- Fotos de partituras (privadas; cada grupo en su carpeta)
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false) on conflict do nothing;
create policy fotos_todo on storage.objects for all
  using (bucket_id = 'fotos' and es_miembro(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'fotos' and es_miembro(((storage.foldername(name))[1])::uuid));
