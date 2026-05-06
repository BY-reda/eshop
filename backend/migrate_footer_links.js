const { Client } = require('pg');
require('dotenv').config({ path: './node-postgres-backend/.env' });

const client = new Client({ connectionString: process.env.DATABASE_URL });

// Store all footer link groups as JSON strings in store_settings
const defaults = [
  ['footer_links_explore', JSON.stringify([
    { label: 'All Archive',   url: '/shop' },
    { label: 'New Arrivals',  url: '/shop?filter=new' },
    { label: 'The Boutique',  url: '/shop?category=suits' },
    { label: 'Accessories',   url: '/shop?category=accessories' },
  ])],
  ['footer_links_maison', JSON.stringify([
    { label: 'Our Philosophy', url: '' },
    { label: 'The Atelier',    url: '' },
    { label: 'Sustainability', url: '' },
  ])],
  ['footer_links_concierge', JSON.stringify([
    { label: 'Personal Styling',  url: '' },
    { label: 'Shipping & Returns', url: '' },
    { label: 'Size Guide',        url: '' },
    { label: 'Contact Us',        url: '' },
  ])],
  ['footer_privacy_url', ''],
  ['footer_terms_url',   ''],
];

const sql = defaults.map(
  ([key]) => `insert into store_settings (key, value) values ('${key}', $1) on conflict (key) do nothing`
);

client.connect()
  .then(async () => {
    for (const [key, value] of defaults) {
      await client.query(
        `insert into store_settings (key, value) values ($1, $2) on conflict (key) do nothing`,
        [key, value]
      );
    }
    console.log('✅ Footer link settings seeded');
  })
  .catch(e => console.error('❌', e.message))
  .finally(() => client.end());
