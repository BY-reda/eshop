# Node.js + PostgreSQL backend

A ready-to-copy Express + PostgreSQL backend that mirrors the current e-commerce data model: users, roles, categories, products, wishlist, cart, orders, and order items.

## Features

- JWT auth with email + password
- PostgreSQL schema with enums, indexes, timestamps, and seed categories
- Public storefront routes for categories and products
- Protected customer routes for cart, wishlist, and orders
- Admin-only CRUD for categories, products, and order status updates

## Quick start

1. Create a new folder and unzip this project.
2. Install dependencies:

```bash
npm install
```

3. Create your environment file:

```bash
cp .env.example .env
```

4. Create the database schema:

```bash
psql "$DATABASE_URL" -f sql/schema.sql
```

5. Start the API:

```bash
npm run dev
```

## Make an admin user

Register normally, then run this SQL once:

```sql
insert into user_roles (user_id, role)
select id, 'admin'
from app_users
where email = 'your-admin@email.com'
on conflict (user_id, role) do nothing;
```

## Main routes

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Categories
- `GET /api/categories`
- `POST /api/categories` (admin)
- `PATCH /api/categories/:id` (admin)
- `DELETE /api/categories/:id` (admin)

### Products
- `GET /api/products?category=knitwear&featured=true&new=true&search=sweater`
- `GET /api/products/:id`
- `POST /api/products` (admin)
- `PATCH /api/products/:id` (admin)
- `DELETE /api/products/:id` (admin)

### Wishlist
- `GET /api/wishlist`
- `POST /api/wishlist`
- `DELETE /api/wishlist/:productId`

### Cart
- `GET /api/cart`
- `POST /api/cart`
- `PATCH /api/cart/:id`
- `DELETE /api/cart/:id`
- `DELETE /api/cart`

### Orders
- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/orders`
- `GET /api/orders/admin/all` (admin)
- `PATCH /api/orders/:id/status` (admin)

## Example request bodies

### Register
```json
{
  "email": "customer@example.com",
  "password": "StrongPassword123",
  "fullName": "John Customer"
}
```

### Create product (admin)
```json
{
  "name": "Tailored Wool Overcoat",
  "price": 895,
  "originalPrice": 995,
  "categoryId": "<uuid>",
  "image": "https://example.com/coat.jpg",
  "description": "Premium wool overcoat.",
  "sizes": ["S", "M", "L", "XL"],
  "colors": ["Charcoal", "Navy", "Camel"],
  "inStock": true,
  "featured": true,
  "isNew": true
}
```

### Add cart item
```json
{
  "productId": "<uuid>",
  "size": "M",
  "color": "Navy",
  "quantity": 2
}
```

### Create order
```json
{
  "shippingName": "John Customer",
  "shippingPhone": "+1 555 0100",
  "shippingAddress": "123 Main Street",
  "shippingCity": "New York",
  "shippingPostalCode": "10001",
  "shippingCountry": "US",
  "notes": "Leave at the front desk",
  "items": [
    {
      "productId": "<uuid>",
      "quantity": 2,
      "size": "M",
      "color": "Navy"
    }
  ],
  "clearCart": true
}
```
