# E-Shop (Simple Version)

This is a simplified version of the E-Shop project, perfect for getting started with a React + Node/Postgres stack.

## Features
- Full Shop & Product views
- Shopping Cart functionality
- Basic Admin Dashboard (Products, Categories, Orders)
- Authentication (Admin Login)

## Removed Advanced Features
- Homepage Boutique Editor
- Complex Stock Management
- Reviews Management
- Advanced Settings

## Setup

### Backend
1. Go to `backend/node-postgres-backend`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and fill in your database credentials.
4. Run migrations from the `sql` folder.
5. Start the server: `npm start`

### Frontend
1. Go to `frontend`
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env` and fill in your Supabase credentials.
4. Start the dev server: `npm run dev`
