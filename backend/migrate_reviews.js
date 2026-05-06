const { Client } = require('pg');
require('dotenv').config({ path: './node-postgres-backend/.env' });

const client = new Client({ connectionString: process.env.DATABASE_URL });

const sql = `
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
create trigger trg_reviews_updated_at before update on reviews for each row execute function update_updated_at_column();
`;

client.connect()
  .then(() => client.query(sql))
  .then(() => { console.log('✅ reviews table created'); client.end(); })
  .catch(e => { console.error('❌', e.message); client.end(); });
