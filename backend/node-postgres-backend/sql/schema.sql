create extension if not exists pgcrypto;
create extension if not exists citext;

do $$ begin
  create type app_role as enum ('admin', 'moderator', 'user');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type order_status as enum (
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
  );
exception
  when duplicate_object then null;
end $$;

create or replace function update_updated_at_column()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  email citext not null unique,
  password_hash text not null,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  role app_role not null default 'user',
  unique (user_id, role)
);

create table if not exists profiles (
  id uuid primary key references app_users(id) on delete cascade,
  avatar_url text,
  phone text,
  address text,
  city text,
  country text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  subtitle text,
  image_url text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references categories(id) on delete set null,
  name text not null,
  price numeric(10,2) not null,
  original_price numeric(10,2),
  description text,
  image_url text,
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  in_stock boolean not null default true,
  featured boolean not null default false,
  is_new boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table if not exists cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  product_id uuid not null references products(id) on delete cascade,
  quantity integer not null default 1 check (quantity > 0),
  size text not null default '',
  color text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, product_id, size, color)
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references app_users(id) on delete restrict,
  total numeric(10,2) not null check (total >= 0),
  status order_status not null default 'pending',
  shipping_name text,
  shipping_email text,
  shipping_phone text,
  shipping_address text,
  shipping_city text,
  shipping_postal_code text,
  shipping_country text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  price numeric(10,2) not null check (price >= 0),
  quantity integer not null check (quantity > 0),
  size text,
  color text
);

create index if not exists idx_products_category_id on products(category_id);
create index if not exists idx_products_featured on products(featured);
create index if not exists idx_products_is_new on products(is_new);
create index if not exists idx_product_images_product_id on product_images(product_id);
create index if not exists idx_wishlist_user_id on wishlist(user_id);
create index if not exists idx_cart_items_user_id on cart_items(user_id);
create index if not exists idx_orders_user_id on orders(user_id);
create index if not exists idx_orders_status on orders(status);
create index if not exists idx_order_items_order_id on order_items(order_id);

drop trigger if exists trg_app_users_updated_at on app_users;
create trigger trg_app_users_updated_at
before update on app_users
for each row execute function update_updated_at_column();

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at
before update on profiles
for each row execute function update_updated_at_column();

drop trigger if exists trg_products_updated_at on products;
create trigger trg_products_updated_at
before update on products
for each row execute function update_updated_at_column();

drop trigger if exists trg_orders_updated_at on orders;
create trigger trg_orders_updated_at
before update on orders
for each row execute function update_updated_at_column();

insert into categories (name, slug) values
  ('Suits', 'suits'),
  ('Outerwear', 'outerwear'),
  ('Shirts', 'shirts'),
  ('Knitwear', 'knitwear'),
  ('Trousers', 'trousers'),
  ('Footwear', 'footwear'),
  ('Accessories', 'accessories')
on conflict (slug) do nothing;

-- ── Refresh tokens ────────────────────────────────────────────────────────────
create table if not exists refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  token_hash text not null unique,   -- SHA-256 hex of the raw token (never stored plain)
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_refresh_tokens_token_hash on refresh_tokens(token_hash);
create index if not exists idx_refresh_tokens_user_id    on refresh_tokens(user_id);
create index if not exists idx_refresh_tokens_expires_at on refresh_tokens(expires_at);

-- ── Product Reviews ───────────────────────────────────────────────────────────
create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  user_id uuid references app_users(id) on delete set null,
  user_name text not null,
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reviews_product_id on reviews(product_id);
create index if not exists idx_reviews_is_visible on reviews(is_visible);

drop trigger if exists trg_reviews_updated_at on reviews;
create trigger trg_reviews_updated_at
before update on reviews
for each row execute function update_updated_at_column();