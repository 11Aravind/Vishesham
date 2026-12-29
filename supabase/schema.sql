-- Run this once in a new Supabase project: SQL Editor > New query > paste > Run.
-- If your database already has tables from before PhonePe, run phonepe.sql instead.
-- The app talks to these tables only from the server, with the secret key.
-- Browsers get no access at all: RLS is on and there are no policies.

create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  category text not null check (category in ('hindu','christian','muslim','unique','party')),
  tagline text not null default '',
  description text not null default '',
  price_paise integer not null check (price_paise >= 100),
  mrp_paise integer check (mrp_paise is null or mrp_paise > price_paise),
  validity_days integer not null default 30 check (validity_days between 1 and 365),
  ceremony_label text not null default 'വിവാഹം',
  has_henna boolean not null default false,
  has_verse boolean not null default false,
  engine text check (engine in ('temple','church','nikah')),
  html text,
  cover_url text,
  active boolean not null default false,
  sort integer not null default 100,
  created_at timestamptz not null default now(),
  check (engine is not null or html is not null)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null default '',
  template_id uuid not null references public.templates(id) on delete restrict,
  subdomain text not null unique check (subdomain ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'),
  status text not null default 'draft' check (status in ('draft','live','paused','expired')),
  details jsonb not null,
  event_at timestamptz not null,
  first_event_at timestamptz,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists invitations_user on public.invitations(user_id);
create index if not exists invitations_expiry on public.invitations(status, expires_at);

-- Payments outlive the invitation, because you need them for your accounts.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid references public.invitations(id) on delete set null,
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null default '',
  subdomain text not null default '',
  template_name text not null default '',
  order_id text unique,
  payment_id text unique,
  checkout_url text,
  checkout_expires_at timestamptz,
  amount_paise integer not null check (amount_paise > 0),
  status text not null default 'created' check (status in ('created','paid','refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists payments_invitation on public.payments(invitation_id);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_key text not null,
  name text not null check (char_length(name) between 1 and 60),
  guests integer not null check (guests between 1 and 20),
  attending boolean not null,
  created_at timestamptz not null default now(),
  unique (invitation_id, guest_key)
);
create index if not exists rsvps_invitation on public.rsvps(invitation_id);

create table if not exists public.settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Vishesham',
  support_email text not null default '',
  support_phone text not null default '',
  business_name text not null default '',
  business_address text not null default '',
  grace_days integer not null default 14 check (grace_days between 0 and 365)
);

alter table public.templates enable row level security;
alter table public.invitations enable row level security;
alter table public.payments enable row level security;
alter table public.rsvps enable row level security;
alter table public.settings enable row level security;
revoke all on public.templates, public.invitations, public.payments, public.rsvps, public.settings from anon, authenticated;
grant all on public.templates, public.invitations, public.payments, public.rsvps, public.settings to service_role;

insert into public.settings (id) values (1) on conflict do nothing;

-- Prices here are placeholders. Change them in Admin > Templates.
insert into public.templates (slug, name, category, tagline, description, price_paise, validity_days, ceremony_label, has_henna, has_verse, engine, cover_url, active, sort) values
 ('ambalam','Ambalam','hindu','Night turns to dawn at the temple gate','Names appear in a blue night sky. Guests walk a lamp-lit path, the temple doors open, and the date waits in the courtyard. Then kasavu, sadya on a leaf, and a countdown.',149900,30,'താലികെട്ട്',false,false,'temple','/covers/ambalam.webp',true,1),
 ('kayal-palli','Kayal Palli','christian','By boat across the backwaters to church','A boat crosses the water to a white church. Inside, stained glass colours the floor and the altar veil parts after the date. Then the minnu, a three-tier cake, and a countdown.',149900,30,'മിന്നുകെട്ട്',false,true,'church','/covers/kayal-palli.webp',true,2),
 ('noor','Noor','muslim','Lanterns lead over the water to the masjid','A crescent, a lantern-lit pool, and carved doors that slide open. A great star unfolds after the date. Then mylanchi that draws itself, biryani, and a countdown.',149900,30,'നിക്കാഹ്',true,true,'nikah','/covers/noor.webp',true,3)
on conflict (slug) do nothing;

-- Public bucket for the cover pictures you upload in Admin.
insert into storage.buckets (id, name, public) values ('covers','covers',true) on conflict (id) do nothing;

-- Public bucket for the songs customers add to their invitation. The server hands out a one-time upload link for each file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('music','music',true,15728640,array['audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav']) on conflict (id) do nothing;
