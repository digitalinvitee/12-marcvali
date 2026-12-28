-- ============================================================================
--  12 მარცვალი / 12 Grapes: the whole database in one file.
--
--  How to use: Supabase → SQL Editor → New query → paste everything → Run.
--  It can be run again at any time: it never deletes a customer, a wish, an order or a code.
--
--  Who may do what
--    visitor (anon)      create an order, ask for the state of an order whose secret id is known
--    customer            read and write the own year, and only while the access of that year is active
--    owner (admin)       orders, codes and access through the admin_* functions; never a wish
--  Every rule is enforced here. The website cannot loosen any of them.
-- ============================================================================

begin;

create extension if not exists pgcrypto with schema extensions;

-- Things the API must never show live in a schema the API does not know.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;   -- only to run private.has_access inside the policies

-- ---------------------------------------------------------------- tables ----

create table if not exists public.products (
  edition   smallint primary key check (edition between 2027 and 2100),
  name      text not null,
  price     numeric(8,2) not null check (price > 0),
  currency  text not null default 'GEL',
  on_sale   boolean not null default true
);
insert into public.products (edition, name, price) values (2027, '12 Grapes 2027', 27) on conflict do nothing;

create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null default '' check (length(display_name) <= 80),
  language      text not null default 'ka' check (language in ('ka', 'en')),
  preferences   jsonb not null default '{}' check (jsonb_typeof(preferences) = 'object' and length(preferences::text) <= 4000),
  rev           integer not null default 1,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  reference     text not null unique check (reference ~ '^GRAPE-[0-9]{6}$'),
  edition       smallint not null references public.products (edition),
  amount        numeric(8,2) not null check (amount > 0),
  currency      text not null,
  email         text check (length(email) <= 254),          -- emptied when the customer deletes the account
  user_id       uuid references auth.users (id) on delete set null,
  is_gift       boolean not null default false,
  status        text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled', 'refunded')),
  fulfilment    text check (fulfilment in ('account', 'code')),
  said_paid_at  timestamptz,                                -- the customer pressed "I have paid"; opens nothing
  confirmed_at  timestamptz,
  confirmed_by  uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check ((status in ('confirmed', 'refunded')) = (confirmed_at is not null))
);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
create index if not exists orders_email_idx  on public.orders (lower(email));
create index if not exists orders_user_idx   on public.orders (user_id);

-- Only the SHA-256 of a code is stored. The code itself is seen once, by the owner, at the moment it is made.
create table if not exists public.activation_codes (
  id           uuid primary key default gen_random_uuid(),
  number       bigint generated always as identity unique,  -- what the owner calls a code by, instead of the code itself
  code_hash    bytea not null unique check (octet_length(code_hash) = 32),
  edition      smallint not null references public.products (edition),
  status       text not null default 'available' check (status in ('available', 'redeemed', 'revoked')),
  batch_id     uuid,
  order_id     uuid references public.orders (id) on delete set null,
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  redeemed_by  uuid references auth.users (id) on delete set null,
  redeemed_at  timestamptz,
  check ((status = 'redeemed') = (redeemed_at is not null))
);
create index if not exists activation_codes_status_idx on public.activation_codes (edition, status);
create index if not exists activation_codes_order_idx  on public.activation_codes (order_id);
create index if not exists activation_codes_user_idx   on public.activation_codes (redeemed_by);

create table if not exists public.entitlements (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  edition     smallint not null references public.products (edition),
  status      text not null default 'active' check (status in ('active', 'revoked')),
  source      text not null check (source in ('code', 'order', 'admin')),
  code_id     uuid references public.activation_codes (id) on delete set null,
  order_id    uuid references public.orders (id) on delete set null,
  granted_at  timestamptz not null default now(),
  revoked_at  timestamptz,
  updated_at  timestamptz not null default now(),
  unique (user_id, edition)
);
create index if not exists entitlements_order_idx on public.entitlements (order_id);

create table if not exists public.wishes (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  edition        smallint not null references public.products (edition),
  position       smallint not null check (position between 1 and 12),   -- the grape and the month
  text           text not null check (length(btrim(text)) > 0 and length(text) <= 20000),
  first_step     text not null default '' check (length(first_step) <= 5000),
  status         text not null default 'none' check (status in ('none', 'progress', 'done')),
  status_before  text not null default 'none' check (status_before in ('none', 'progress')),
  steps          jsonb not null default '[]' check (jsonb_typeof(steps) = 'array' and length(steps::text) <= 100000),
  notes          text not null default '' check (length(notes) <= 20000),
  sealed_text    text not null default '' check (length(sealed_text) <= 20000),
  reflection     text not null default '' check (length(reflection) <= 20000),
  saved_at       timestamptz,
  fulfilled_at   timestamptz,
  fulfilled_on   date,
  rev            integer not null default 1,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, edition, position)
);

create table if not exists public.journal_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  edition        smallint not null references public.products (edition),
  client_id      text not null check (client_id ~ '^e[0-9A-Za-z_]{1,60}$'),   -- given by the phone, so that a repeated save never makes a second entry
  entry_date     date not null,
  text           text not null check (length(btrim(text)) > 0 and length(text) <= 40000),
  prompt         text not null default '' check (length(prompt) <= 40),
  wish_position  smallint check (wish_position between 1 and 12),
  written_at     timestamptz,
  rev            integer not null default 1,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, edition, client_id)
);

create table if not exists public.user_progress (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  edition           smallint not null references public.products (edition),
  current_position  smallint check (current_position between 1 and 12),        -- the grape whose turn it is; empty when all twelve are kept
  sealed_at         timestamptz,
  focus_position    smallint check (focus_position between 1 and 12),
  focus_month       text not null default '' check (length(focus_month) <= 7),
  monthly_pages     jsonb not null default '{}' check (jsonb_typeof(monthly_pages) = 'object' and length(monthly_pages::text) <= 400000),
  drafts            jsonb not null default '{}' check (jsonb_typeof(drafts) = 'object' and length(drafts::text) <= 1000000),
  rev               integer not null default 1,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, edition)
);

create table if not exists private.admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now()
);
-- what was tried, for the limits only; addresses are kept as a salted hash and thrown away after a day
create table if not exists private.attempts (
  id       bigint generated always as identity primary key,
  kind     text not null,
  user_id  uuid references auth.users (id) on delete cascade,
  address  text not null default '',
  ok       boolean not null,
  at       timestamptz not null default now()
);
create index if not exists attempts_user_idx    on private.attempts (kind, user_id, at);
create index if not exists attempts_address_idx on private.attempts (kind, address, at);
create table if not exists private.audit (
  id      bigint generated always as identity primary key,
  admin   uuid,
  action  text not null,
  detail  jsonb not null default '{}',
  at      timestamptz not null default now()
);
create table if not exists private.salt (only_one boolean primary key default true check (only_one), value bytea not null);
insert into private.salt (value) values (extensions.gen_random_bytes(32)) on conflict do nothing;

-- --------------------------------------------------------------- helpers ----

-- every change of a personal record raises its number; a phone with an older number cannot overwrite a newer record
create or replace function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  if tg_table_name in ('wishes', 'journal_entries', 'user_progress', 'profiles') then
    new.id := old.id;
    new.rev := old.rev + 1;
  end if;
  if tg_table_name in ('wishes', 'journal_entries', 'user_progress') then
    new.user_id := old.user_id;
    new.edition := old.edition;
  end if;
  return new;
end $$;
create or replace function private.stamp() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'wishes', 'journal_entries', 'user_progress'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
  end loop;
  foreach t in array array['orders', 'entitlements'] loop
    execute format('drop trigger if exists stamp on public.%I', t);
    execute format('create trigger stamp before update on public.%I for each row execute function private.stamp()', t);
  end loop;
end $$;

create or replace function private.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, language)
  values (new.id, case when new.raw_user_meta_data ->> 'language' = 'en' then 'en' else 'ka' end) on conflict do nothing;
  return new;
end $$;
drop trigger if exists marcvali_new_user on auth.users;
create trigger marcvali_new_user after insert on auth.users for each row execute function private.new_user();
insert into public.profiles (id) select id from auth.users on conflict do nothing;

-- Nobody signs in with a password here. Supabase itself cannot switch passwords off, and that would leave a door open: a stranger could register somebody
-- else's address with a password of their own and wait until its owner confirms it with the code from the email. So it is closed twice:
-- a password is never kept, and (private.me) only a session that was opened with a code from the email counts as a person.
create or replace function private.no_password() returns trigger language plpgsql set search_path = '' as $$
begin new.encrypted_password := ''; return new; end $$;
drop trigger if exists marcvali_no_password on auth.users;
create trigger marcvali_no_password before insert or update of encrypted_password on auth.users for each row execute function private.no_password();
update auth.users set encrypted_password = '' where coalesce(encrypted_password, '') <> '';

create or replace function private.me() returns uuid language sql stable set search_path = '' as $$
  select case when bool_or(m in ('otp', 'magiclink')) and not bool_or(m = 'password') then auth.uid() end
  from (select coalesce(a ->> 'method', a #>> '{}') as m from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) a) x;
$$;

-- the one question every policy asks
create or replace function private.has_access(p_edition smallint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.entitlements where user_id = (select private.me()) and edition = p_edition and status = 'active');
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = (select private.me()));
$$;
create or replace function private.only_admin() returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;

create or replace function private.address() returns text language plpgsql stable security definer set search_path = '' as $$
declare h json; ip text;
begin
  h := nullif(current_setting('request.headers', true), '')::json;
  -- the first is written by the network of Supabase itself and cannot be invented by a visitor
  ip := coalesce(h ->> 'cf-connecting-ip', btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), '');
  if ip = '' then return ''; end if;
  return encode(sha256((select value from private.salt) || convert_to(ip, 'UTF8')), 'hex');
end $$;

create or replace function private.mail_of(p_user uuid) returns text language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = p_user and email_confirmed_at is not null;
$$;

-- 80 random bits written with 32 signs that cannot be mistaken for each other (no I, L, O, U)
create or replace function private.new_code() returns text language plpgsql volatile set search_path = '' as $$
declare signs constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; bits bit(80); out text := 'GRAPE'; i int;
begin
  bits := ('x' || encode(extensions.gen_random_bytes(10), 'hex'))::bit(80);
  for i in 0..15 loop
    if i % 4 = 0 then out := out || '-'; end if;
    out := out || substr(signs, substring(bits from 1 + i * 5 for 5)::bit(5)::int + 1, 1);
  end loop;
  return out;
end $$;

-- forgives spaces, small letters, missing dashes and O/0, I/L/1; null when it cannot be a code
create or replace function private.clean_code(p_code text) returns text language plpgsql immutable set search_path = '' as $$
declare s text := upper(regexp_replace(left(coalesce(p_code, ''), 200), '[^0-9A-Za-z]', '', 'g'));
begin
  if length(s) = 21 and left(s, 5) = 'GRAPE' then s := substr(s, 6); end if;
  s := translate(s, 'OIL', '011');
  if s !~ '^[0-9A-HJKMNP-TV-Z]{16}$' then return null; end if;
  return s;
end $$;
create or replace function private.hash_code(p_code text) returns bytea language sql immutable set search_path = '' as $$
  select sha256(convert_to('12-grapes:' || private.clean_code(p_code), 'UTF8'));
$$;

create or replace function private.make_code(p_edition smallint, p_order uuid, p_batch uuid, out code text, out number bigint)
language plpgsql volatile set search_path = '' as $$
begin
  code := private.new_code();   -- two equal ones are practically impossible; if it happens, the unique index stops everything
  insert into public.activation_codes (code_hash, edition, order_id, batch_id, created_by)
  values (private.hash_code(code), p_edition, p_order, p_batch, private.me()) returning activation_codes.number into number;
end $$;

create or replace function private.grant_access(p_user uuid, p_edition smallint, p_source text, p_code uuid, p_order uuid) returns void
language sql volatile set search_path = '' as $$
  insert into public.entitlements (user_id, edition, source, code_id, order_id) values (p_user, p_edition, p_source, p_code, p_order)
  on conflict (user_id, edition) do update
    set status = 'active', source = excluded.source, code_id = excluded.code_id, order_id = excluded.order_id, granted_at = now(), revoked_at = null;
$$;

create or replace function private.note(p_action text, p_detail jsonb) returns void language sql volatile set search_path = '' as $$
  insert into private.audit (admin, action, detail) values (private.me(), p_action, p_detail);
$$;

-- --------------------------------------------------- who may see what (RLS) ----

alter table public.products         enable row level security;
alter table public.profiles         enable row level security;
alter table public.orders           enable row level security;
alter table public.activation_codes enable row level security;
alter table public.entitlements     enable row level security;
alter table public.wishes           enable row level security;
alter table public.journal_entries  enable row level security;
alter table public.user_progress    enable row level security;
alter table private.admins   enable row level security;
alter table private.attempts enable row level security;
alter table private.audit    enable row level security;
alter table private.salt     enable row level security;

-- Supabase opens new tables to everybody by default; here everything is closed first and only what is needed is opened.
revoke all on public.products, public.profiles, public.orders, public.activation_codes, public.entitlements,
  public.wishes, public.journal_entries, public.user_progress from anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

grant select on public.products to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, language, preferences) on public.profiles to authenticated;
grant select (id, reference, edition, amount, currency, is_gift, status, fulfilment, said_paid_at, confirmed_at, created_at, user_id) on public.orders to authenticated;
grant select (user_id, edition, status, granted_at) on public.entitlements to authenticated;
grant select, insert, update, delete on public.wishes, public.journal_entries, public.user_progress to authenticated;
-- activation_codes: no permission at all, for nobody outside the functions below

drop policy if exists "products are public" on public.products;
create policy "products are public" on public.products for select to anon, authenticated using (true);
drop policy if exists "own profile: read" on public.profiles;
create policy "own profile: read" on public.profiles for select to authenticated using (id = (select private.me()));
drop policy if exists "own profile: change" on public.profiles;
create policy "own profile: change" on public.profiles for update to authenticated using (id = (select private.me())) with check (id = (select private.me()));
drop policy if exists "own orders: read" on public.orders;
create policy "own orders: read" on public.orders for select to authenticated using (user_id = (select private.me()));
drop policy if exists "own access: read" on public.entitlements;
create policy "own access: read" on public.entitlements for select to authenticated using (user_id = (select private.me()));

do $$
declare t text;
begin
  foreach t in array array['wishes', 'journal_entries', 'user_progress'] loop
    execute format('drop policy if exists "own year, with access" on public.%I', t);
    execute format('create policy "own year, with access" on public.%I for all to authenticated
      using (user_id = (select private.me()) and private.has_access(edition))
      with check (user_id = (select private.me()) and private.has_access(edition))', t);
  end loop;
end $$;

-- ------------------------------------------------------------ the customer ----

-- What this account may open. Also picks up a payment the owner has confirmed for this (verified) address.
create or replace function public.my_access(p_edition smallint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := private.me(); mail text; o public.orders; state text;
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  mail := private.mail_of(me);
  if mail is not null then
    update public.orders set user_id = me where user_id is null and lower(email) = mail;
    select * into o from public.orders where user_id = me and edition = p_edition and status = 'confirmed' and fulfilment = 'account' and not is_gift
      and not exists (select 1 from public.entitlements e where e.order_id = orders.id)
      order by confirmed_at limit 1 for update;
    if found and not exists (select 1 from public.entitlements where user_id = me and edition = p_edition and status = 'active') then
      perform private.grant_access(me, p_edition, 'order', null, o.id);
    end if;
  end if;
  select status into state from public.entitlements where user_id = me and edition = p_edition;
  select * into o from public.orders where user_id = me and edition = p_edition and status in ('pending', 'confirmed') order by (status = 'pending') desc, created_at desc limit 1;
  return jsonb_build_object('access', coalesce(state, 'none'), 'admin', private.is_admin(),
    'order', case when o.id is null then null else jsonb_build_object('id', o.id, 'reference', o.reference, 'amount', o.amount, 'currency', o.currency, 'gift', o.is_gift, 'status', o.status, 'fulfilment', o.fulfilment, 'saidPaid', o.said_paid_at is not null) end);
end $$;

-- Access and the whole year in one answer. Reads with the rights of the customer, so the policies above decide.
create or replace function public.open_year(p_edition smallint) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare a jsonb := public.my_access(p_edition); me uuid := private.me();
begin
  a := a || jsonb_build_object('profile', (select to_jsonb(p) from public.profiles p where p.id = me));
  if a ->> 'access' = 'active' then
    a := a || jsonb_build_object(
      'progress', (select to_jsonb(p) from public.user_progress p where p.user_id = me and p.edition = p_edition),
      'wishes', coalesce((select jsonb_agg(to_jsonb(w) order by w.position) from public.wishes w where w.user_id = me and w.edition = p_edition), '[]'),
      'entries', coalesce((select jsonb_agg(to_jsonb(j)) from public.journal_entries j where j.user_id = me and j.edition = p_edition), '[]'));
  end if;
  return a;
end $$;

-- Saves several records at once, all or nothing. A change names the number of the record it was made from:
-- when somebody (another phone) was faster, nothing is overwritten and the newer record comes back instead.
--   [{ "kind": "wish" | "entry" | "progress" | "profile", "key": "...", "rev": 0 for new, "data": {...} or null to delete }]
create or replace function public.save_year(p_edition smallint, p_changes jsonb) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
declare
  me uuid := private.me(); c jsonb; d jsonb; k text; r int; got int; cur jsonb; gone boolean; out jsonb := '[]';
  w public.wishes; j public.journal_entries; p public.user_progress; f public.profiles;
begin
  if me is null or not private.has_access(p_edition) then raise exception 'no access to this year' using errcode = '42501'; end if;
  if jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) > 200 then raise exception 'too many changes' using errcode = '22023'; end if;
  for c in select value from jsonb_array_elements(p_changes) loop
    k := c ->> 'key'; r := coalesce((c ->> 'rev')::int, 0); d := c -> 'data'; got := null; cur := null;
    gone := d is null or jsonb_typeof(d) = 'null';
    case c ->> 'kind'
    when 'wish' then
      w := jsonb_populate_record(null::public.wishes, case when gone then '{}' else d end);
      if gone then
        delete from public.wishes x where x.user_id = me and x.edition = p_edition and x.position = k::smallint and x.rev = r returning x.rev into got;
      elsif r = 0 then
        insert into public.wishes as x (user_id, edition, position, text, first_step, status, status_before, steps, notes, sealed_text, reflection, saved_at, fulfilled_at, fulfilled_on)
        values (me, p_edition, k::smallint, w.text, coalesce(w.first_step, ''), coalesce(w.status, 'none'), coalesce(w.status_before, 'none'), coalesce(w.steps, '[]'), coalesce(w.notes, ''), coalesce(w.sealed_text, ''), coalesce(w.reflection, ''), w.saved_at, w.fulfilled_at, w.fulfilled_on)
        on conflict (user_id, edition, position) do nothing returning x.rev into got;
      else
        update public.wishes x set text = w.text, first_step = coalesce(w.first_step, ''), status = coalesce(w.status, 'none'), status_before = coalesce(w.status_before, 'none'), steps = coalesce(w.steps, '[]'), notes = coalesce(w.notes, ''),
          sealed_text = coalesce(w.sealed_text, ''), reflection = coalesce(w.reflection, ''), saved_at = w.saved_at, fulfilled_at = w.fulfilled_at, fulfilled_on = w.fulfilled_on
        where x.user_id = me and x.edition = p_edition and x.position = k::smallint and x.rev = r returning x.rev into got;
      end if;
      if got is null then select to_jsonb(x) into cur from public.wishes x where x.user_id = me and x.edition = p_edition and x.position = k::smallint; end if;
    when 'entry' then
      j := jsonb_populate_record(null::public.journal_entries, case when gone then '{}' else d end);
      if gone then
        delete from public.journal_entries x where x.user_id = me and x.edition = p_edition and x.client_id = k and x.rev = r returning x.rev into got;
      elsif r = 0 then
        insert into public.journal_entries as x (user_id, edition, client_id, entry_date, text, prompt, wish_position, written_at)
        values (me, p_edition, k, j.entry_date, j.text, coalesce(j.prompt, ''), j.wish_position, j.written_at)
        on conflict (user_id, edition, client_id) do nothing returning x.rev into got;
      else
        update public.journal_entries x set entry_date = j.entry_date, text = j.text, prompt = coalesce(j.prompt, ''), wish_position = j.wish_position, written_at = j.written_at
        where x.user_id = me and x.edition = p_edition and x.client_id = k and x.rev = r returning x.rev into got;
      end if;
      if got is null then select to_jsonb(x) into cur from public.journal_entries x where x.user_id = me and x.edition = p_edition and x.client_id = k; end if;
    when 'progress' then
      p := jsonb_populate_record(null::public.user_progress, case when gone then '{}' else d end);
      if r = 0 then
        insert into public.user_progress as x (user_id, edition, current_position, sealed_at, focus_position, focus_month, monthly_pages, drafts)
        values (me, p_edition, p.current_position, p.sealed_at, p.focus_position, coalesce(p.focus_month, ''), coalesce(p.monthly_pages, '{}'), coalesce(p.drafts, '{}'))
        on conflict (user_id, edition) do nothing returning x.rev into got;
      else
        update public.user_progress x set current_position = p.current_position, sealed_at = p.sealed_at, focus_position = p.focus_position, focus_month = coalesce(p.focus_month, ''),
          monthly_pages = coalesce(p.monthly_pages, '{}'), drafts = coalesce(p.drafts, '{}')
        where x.user_id = me and x.edition = p_edition and x.rev = r returning x.rev into got;
      end if;
      if got is null then select to_jsonb(x) into cur from public.user_progress x where x.user_id = me and x.edition = p_edition; end if;
    when 'profile' then
      f := jsonb_populate_record(null::public.profiles, case when gone then '{}' else d end);
      update public.profiles x set display_name = coalesce(f.display_name, ''), language = coalesce(f.language, 'ka'), preferences = coalesce(f.preferences, '{}')
      where x.id = me and x.rev = r returning x.rev into got;
      if got is null then select to_jsonb(x) into cur from public.profiles x where x.id = me; end if;
    else raise exception 'unknown kind' using errcode = '22023';
    end case;
    out := out || jsonb_build_array(jsonb_build_object('kind', c ->> 'kind', 'key', k, 'ok', got is not null, 'rev', got, 'current', cur));
  end loop;
  return out;
end $$;

-- One code, one account, forever. The single UPDATE takes the code only while it is still available,
-- so of two people at the same moment exactly one gets it.
create or replace function public.redeem_code(p_code text, p_edition smallint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := private.me(); ip text; soon int; today int; near int; h bytea; c public.activation_codes;
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('redeem ' || me::text, 0));   -- attempts of one account wait for each other, so the limit cannot be outrun
  if exists (select 1 from public.entitlements where user_id = me and edition = p_edition and status = 'active') then return jsonb_build_object('status', 'already'); end if;
  if btrim(p_code) ~* '^grape[^0-9a-z]*[0-9]{6}$' then return jsonb_build_object('status', 'reference'); end if;
  ip := private.address();
  delete from private.attempts where at < now() - interval '1 day';
  select count(*) filter (where at > now() - interval '15 minutes'), count(*) into soon, today from private.attempts where kind = 'code' and user_id = me and not ok;
  select count(*) into near from private.attempts where kind = 'code' and address = ip and ip <> '' and not ok and at > now() - interval '1 hour';
  if soon >= 5 or today >= 20 or near >= 60 then return jsonb_build_object('status', 'wait'); end if;
  if private.clean_code(p_code) is null then return jsonb_build_object('status', 'format'); end if;
  h := private.hash_code(p_code);
  update public.activation_codes set status = 'redeemed', redeemed_by = me, redeemed_at = now()
    where code_hash = h and edition = p_edition and status = 'available' returning * into c;
  insert into private.attempts (kind, user_id, address, ok) values ('code', me, ip, c.id is not null);
  if c.id is not null then
    perform private.grant_access(me, p_edition, 'code', c.id, c.order_id);
    return jsonb_build_object('status', 'ok');
  end if;
  if exists (select 1 from public.activation_codes where code_hash = h and status = 'redeemed') then return jsonb_build_object('status', 'used'); end if;
  return jsonb_build_object('status', 'invalid');
end $$;

-- An order is only a number for the bank transfer. It opens nothing.
create or replace function public.create_order(p_edition smallint, p_email text default null, p_gift boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := private.me(); mail text; ip text := private.address(); item public.products; o public.orders; i int;
begin
  mail := case when me is null then lower(btrim(coalesce(p_email, ''))) else private.mail_of(me) end;
  if mail is null or length(mail) > 254 or mail !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then return jsonb_build_object('status', 'email'); end if;
  select * into item from public.products where edition = p_edition and on_sale;
  if not found then return jsonb_build_object('status', 'closed'); end if;
  if me is not null then   -- a signed in customer who comes back finds the same number again
    select * into o from public.orders where user_id = me and edition = p_edition and is_gift = coalesce(p_gift, false) and status = 'pending' order by created_at desc limit 1;
  end if;
  if o.id is null then
    perform pg_advisory_xact_lock(hashtextextended('order ' || ip, 0));
    delete from private.attempts where at < now() - interval '1 day';
    if (select count(*) from private.attempts where kind = 'order' and address = ip and ip <> '' and at > now() - interval '1 hour') >= 20
      or (select count(*) from public.orders where lower(email) = mail and created_at > now() - interval '1 day') >= 10 then return jsonb_build_object('status', 'wait'); end if;
    for i in 1..30 loop
      insert into public.orders (reference, edition, amount, currency, email, user_id, is_gift)
      values ('GRAPE-' || lpad((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint % 1000000)::text, 6, '0'), p_edition, item.price, item.currency, mail, me, coalesce(p_gift, false))
      on conflict (reference) do nothing returning * into o;
      exit when o.id is not null;
    end loop;
    if o.id is null then raise exception 'no free reference'; end if;
    insert into private.attempts (kind, user_id, address, ok) values ('order', me, ip, true);
  end if;
  return jsonb_build_object('status', 'ok', 'id', o.id, 'reference', o.reference, 'amount', o.amount, 'currency', o.currency, 'gift', o.is_gift, 'email', mail);
end $$;

-- For somebody who ordered without signing in; the id is a secret of 122 random bits that only this visitor was told.
create or replace function public.order_state(p_order uuid, p_said_paid boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders;
begin
  if p_said_paid then update public.orders set said_paid_at = now() where id = p_order and status = 'pending' and said_paid_at is null; end if;
  select * into o from public.orders where id = p_order;
  if not found then return jsonb_build_object('status', 'unknown'); end if;
  return jsonb_build_object('status', o.status, 'fulfilment', o.fulfilment, 'saidPaid', o.said_paid_at is not null);
end $$;

-- Everything personal goes at once and for good. The order stays for the books, without the address.
create or replace function public.delete_my_account() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare me uuid := private.me(); mail text;
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  mail := private.mail_of(me);
  update public.orders set email = null where user_id = me or (mail is not null and lower(email) = mail);
  delete from auth.users where id = me;
end $$;

-- --------------------------------------------------------------- the owner ----
-- Every function asks first whether the caller is an admin. None of them can read a wish, a note or a journal.

create or replace function public.admin_overview(p_edition smallint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.only_admin();
  return jsonb_build_object(
    'users',     (select count(*) from auth.users where email_confirmed_at is not null),
    'active',    (select count(*) from public.entitlements where edition = p_edition and status = 'active'),
    'pending',   (select count(*) from public.orders where edition = p_edition and status = 'pending'),
    'saidPaid',  (select count(*) from public.orders where edition = p_edition and status = 'pending' and said_paid_at is not null),
    'confirmed', (select count(*) from public.orders where edition = p_edition and status = 'confirmed'),
    'revenue',   (select coalesce(sum(amount), 0) from public.orders where edition = p_edition and status = 'confirmed'),
    'available', (select count(*) from public.activation_codes where edition = p_edition and status = 'available'),
    'redeemed',  (select count(*) from public.activation_codes where edition = p_edition and status = 'redeemed'));
end $$;

create or replace function public.admin_orders(p_edition smallint, p_view text default 'pending', p_search text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := lower(btrim(coalesce(p_search, '')));
begin
  perform private.only_admin();
  return coalesce((select jsonb_agg(x.o) from (
    select jsonb_build_object('id', o.id, 'reference', o.reference, 'email', o.email, 'amount', o.amount, 'currency', o.currency, 'gift', o.is_gift, 'status', o.status, 'fulfilment', o.fulfilment,
      'saidPaidAt', o.said_paid_at, 'confirmedAt', o.confirmed_at, 'createdAt', o.created_at,
      'opened', exists (select 1 from public.entitlements e where e.order_id = o.id and e.status = 'active'),
      'code', (select jsonb_build_object('number', c.number, 'status', c.status) from public.activation_codes c where c.order_id = o.id order by c.number desc limit 1)) as o
    from public.orders o
    where o.edition = p_edition and case when s <> '' then strpos(lower(coalesce(o.email, '')), s) > 0 or strpos(lower(o.reference), s) > 0 else p_view = 'all' or o.status = p_view end
    order by (o.status = 'pending' and o.said_paid_at is not null) desc, o.created_at desc limit 60) x), '[]');
end $$;

create or replace function public.admin_customers(p_edition smallint, p_search text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s text := lower(btrim(coalesce(p_search, '')));
begin
  perform private.only_admin();
  return coalesce((select jsonb_agg(x.u) from (
    select jsonb_build_object('id', u.id, 'email', u.email, 'createdAt', u.created_at, 'access', coalesce(e.status, 'none'), 'source', e.source, 'grantedAt', e.granted_at,
      'reference', (select o.reference from public.orders o where o.id = e.order_id), 'code', (select c.number from public.activation_codes c where c.id = e.code_id)) as u
    from auth.users u left join public.entitlements e on e.user_id = u.id and e.edition = p_edition
    where u.email_confirmed_at is not null and (s = '' or strpos(lower(u.email), s) > 0 or exists (select 1 from public.orders o where o.user_id = u.id and strpos(lower(o.reference), s) > 0))
    order by u.created_at desc limit 60) x), '[]');
end $$;

-- 'account': opens the access of the person with this address, now or when they first sign in.
-- 'code': gives back one new code to send by hand; it is shown only this once.
create or replace function public.admin_confirm_order(p_order uuid, p_give text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders; give text; who uuid; made record;
begin
  perform private.only_admin();
  if p_give not in ('account', 'code') then raise exception 'account or code' using errcode = '22023'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found or o.status <> 'pending' then return jsonb_build_object('status', coalesce(o.status, 'unknown')); end if;
  give := case when o.is_gift then 'code' else p_give end;
  who := coalesce(o.user_id, (select id from auth.users where lower(email) = lower(o.email) and email_confirmed_at is not null));
  if give = 'account' and exists (select 1 from public.entitlements where user_id = who and edition = o.edition and status = 'active') then
    return jsonb_build_object('status', 'active');   -- already open: this payment has to become a code, or be given back
  end if;
  update public.orders set status = 'confirmed', confirmed_at = now(), confirmed_by = private.me(), fulfilment = give, user_id = who where id = o.id;
  perform private.note('confirm order', jsonb_build_object('reference', o.reference, 'amount', o.amount, 'give', give));
  if give = 'code' then
    select * into made from private.make_code(o.edition, o.id, null);
    return jsonb_build_object('status', 'ok', 'code', made.code, 'number', made.number);
  end if;
  if who is not null then perform private.grant_access(who, o.edition, 'order', null, o.id); end if;
  return jsonb_build_object('status', 'ok', 'opened', who is not null);
end $$;

-- A lost code, or an address with a mistake in it: the old code dies, a new one is made for the same payment.
create or replace function public.admin_new_code(p_order uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders; made record;
begin
  perform private.only_admin();
  select * into o from public.orders where id = p_order for update;
  if not found or o.status <> 'confirmed' then return jsonb_build_object('status', coalesce(o.status, 'unknown')); end if;
  -- the codes of this order are locked first, so that one being redeemed right now is seen as redeemed
  perform 1 from public.activation_codes where order_id = o.id for update;
  if exists (select 1 from public.entitlements where order_id = o.id) or exists (select 1 from public.activation_codes where order_id = o.id and status = 'redeemed') then return jsonb_build_object('status', 'used'); end if;
  update public.activation_codes set status = 'revoked' where order_id = o.id and status = 'available';
  update public.orders set fulfilment = 'code' where id = o.id;
  select * into made from private.make_code(o.edition, o.id, null);
  perform private.note('new code for order', jsonb_build_object('reference', o.reference, 'number', made.number));
  return jsonb_build_object('status', 'ok', 'code', made.code, 'number', made.number);
end $$;

-- An unpaid order is cancelled. A paid one is marked as given back, and what it opened is closed.
create or replace function public.admin_close_order(p_order uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare o public.orders; next text;
begin
  perform private.only_admin();
  select * into o from public.orders where id = p_order for update;
  if not found or o.status not in ('pending', 'confirmed') then return jsonb_build_object('status', coalesce(o.status, 'unknown')); end if;
  next := case o.status when 'pending' then 'cancelled' else 'refunded' end;
  update public.orders set status = next where id = o.id;
  update public.activation_codes set status = 'revoked' where order_id = o.id and status = 'available';
  update public.entitlements set status = 'revoked', revoked_at = now() where order_id = o.id and status = 'active';
  perform private.note(next || ' order', jsonb_build_object('reference', o.reference, 'amount', o.amount));
  return jsonb_build_object('status', next);
end $$;

create or replace function public.admin_set_access(p_user uuid, p_edition smallint, p_active boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  perform private.only_admin();
  if p_active then
    update public.entitlements set status = 'active', revoked_at = null where user_id = p_user and edition = p_edition;
    if not found then perform private.grant_access(p_user, p_edition, 'admin', null, null); end if;
  else
    update public.entitlements set status = 'revoked', revoked_at = now() where user_id = p_user and edition = p_edition and status = 'active';
  end if;
  perform private.note(case when p_active then 'open access' else 'close access' end, jsonb_build_object('user', p_user, 'edition', p_edition));
  return jsonb_build_object('status', 'ok');
end $$;

-- The codes come back exactly once. Nobody, not even the owner, can read them from the database afterwards.
create or replace function public.admin_generate_codes(p_count integer, p_edition smallint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare batch uuid := gen_random_uuid(); made record; out jsonb[] := '{}'; i int;
begin
  perform private.only_admin();
  if p_count is null or p_count not between 1 and 1000 then raise exception 'from 1 to 1000' using errcode = '22023'; end if;
  for i in 1..p_count loop
    select * into made from private.make_code(p_edition, null, batch);
    out := out || jsonb_build_object('number', made.number, 'code', made.code);
  end loop;
  perform private.note('generate codes', jsonb_build_object('count', p_count, 'edition', p_edition, 'batch', batch));
  return jsonb_build_object('batch', batch, 'codes', to_jsonb(out));
end $$;

-- ------------------------------------------------------------ who may call ----

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' or (n.nspname = 'public' and p.proname in ('my_access', 'open_year', 'save_year', 'redeem_code', 'create_order', 'order_state', 'delete_my_account',
      'admin_overview', 'admin_orders', 'admin_customers', 'admin_confirm_order', 'admin_new_code', 'admin_close_order', 'admin_set_access', 'admin_generate_codes'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text like 'private.%' then continue; end if;
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
grant execute on function private.has_access(smallint), private.me() to authenticated;
grant execute on function public.create_order(smallint, text, boolean), public.order_state(uuid, boolean) to anon;

commit;

-- tells the API about the new functions at once
notify pgrst, 'reload schema';
