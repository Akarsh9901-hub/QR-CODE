# Supabase Database Setup — Dhruti's Cafe & Fine Dine

The SQL migrations in `supabase/migrations/` are **ready to apply** and have **not** been deployed to a live Supabase project yet.

## 1. Configure Environment Variables

Fill in your project's public URL and **anon** key in `.env.local` (never put `service_role` or secret keys in `.env.local`):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

## 2. Apply Migrations

### Option A: Supabase CLI
```bash
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push
```

### Option B: Supabase Dashboard SQL Editor
Run the migration files in order:
1. `supabase/migrations/20261201000001_initial_schema.sql` — Creates all 9 tables (`restaurants`, `profiles`, `restaurant_tables`, `categories`, `menu_items`, `orders`, `order_items`, `payments`, `order_status_history`), UUID keys, integer paise currency columns, constraints, indexes, and triggers.
2. `supabase/migrations/20261201000002_rls_policies.sql` — Enables Row Level Security (RLS) on every table, adds staff/owner authorization policies, and creates the `place_customer_order` RPC for server-side price lookup.
3. `supabase/migrations/20261201000003_seed_dhrutis_menu.sql` — Seeds Dhruti's Cafe & Fine Dine, Tables `01`–`10`, all 17 categories, and all menu items (prices in integer paise, `needs_price_review` preserved).

## 3. Create Your First Owner Account

1. Create a user in **Supabase Dashboard → Authentication → Users**.
2. Copy the user's UUID and link them as the restaurant owner in the SQL Editor:

```sql
INSERT INTO public.profiles (id, restaurant_id, full_name, role)
VALUES (
  '<AUTH_USER_UUID>',
  '11111111-1111-4111-8111-111111111111',
  'Restaurant Owner',
  'owner'
);
```
