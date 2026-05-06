const { Client } = require('pg');
require('dotenv').config({ path: './node-postgres-backend/.env' });

const client = new Client({ connectionString: process.env.DATABASE_URL });

const sql = `
create table if not exists store_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

insert into store_settings (key, value) values
  ('store_name',              'Bencler'),
  ('store_tagline',           'Quiet Luxury. Refined Style.'),
  ('contact_email',           ''),
  ('contact_phone',           ''),
  ('instagram_url',           ''),
  ('facebook_url',            ''),
  ('low_stock_threshold',     '5'),
  ('reviews_default_visible', 'true')
on conflict (key) do nothing;
`;

client.connect()
  .then(() => client.query(sql))
  .then(() => { console.log('✅ store_settings table ready'); client.end(); })
  .catch(e => { console.error('❌', e.message); client.end(); });
