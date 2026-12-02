-- Phase 2A: Row Level Security (RLS) & Server-Side Authorization Policies

-- Enable RLS on every exposed table
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;

-- Helper functions for server-side staff/owner permission checks
CREATE OR REPLACE FUNCTION public.is_restaurant_staff(target_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.restaurant_id = target_restaurant_id
      AND p.is_active = true
      AND p.role IN ('owner', 'manager', 'kitchen', 'waiter', 'cashier')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_role(target_restaurant_id uuid, allowed_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.restaurant_id = target_restaurant_id
      AND p.is_active = true
      AND p.role = ANY(allowed_roles)
  );
$$;

-- 1. Restaurants
CREATE POLICY "Public can view active restaurants"
ON public.restaurants FOR SELECT
USING (is_active = true OR public.is_restaurant_staff(id));

CREATE POLICY "Owners can update their restaurant"
ON public.restaurants FOR UPDATE
TO authenticated
USING (public.is_restaurant_role(id, ARRAY['owner']))
WITH CHECK (public.is_restaurant_role(id, ARRAY['owner']));

-- 2. Profiles
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Owners can view restaurant staff profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (restaurant_id IS NOT NULL AND public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']));

CREATE POLICY "Owners can manage staff profiles"
ON public.profiles FOR ALL
TO authenticated
USING (restaurant_id IS NOT NULL AND public.is_restaurant_role(restaurant_id, ARRAY['owner']))
WITH CHECK (restaurant_id IS NOT NULL AND public.is_restaurant_role(restaurant_id, ARRAY['owner']));

-- 3. Restaurant Tables
CREATE POLICY "Public can view active tables of active restaurants"
ON public.restaurant_tables FOR SELECT
USING (
  is_active = true
  AND EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = restaurant_id AND r.is_active = true
  )
);

CREATE POLICY "Staff can view all restaurant tables"
ON public.restaurant_tables FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Owners and managers can manage tables"
ON public.restaurant_tables FOR ALL
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']))
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']));

-- 4. Categories
CREATE POLICY "Public can view active categories"
ON public.categories FOR SELECT
USING (
  is_active = true
  AND EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = restaurant_id AND r.is_active = true
  )
);

CREATE POLICY "Staff can view all categories"
ON public.categories FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Owners and managers can manage categories"
ON public.categories FOR ALL
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']))
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']));

-- 5. Menu Items
CREATE POLICY "Public can view available menu items"
ON public.menu_items FOR SELECT
USING (
  is_available = true
  AND EXISTS (
    SELECT 1 FROM public.restaurants r
    WHERE r.id = restaurant_id AND r.is_active = true
  )
);

CREATE POLICY "Staff can view all menu items"
ON public.menu_items FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Owners and managers can manage menu items"
ON public.menu_items FOR ALL
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']))
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager']));

-- 6. Orders (strictly private: no public read/write policies)
CREATE POLICY "Restaurant staff can view restaurant orders"
ON public.orders FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Authorized staff can create orders"
ON public.orders FOR INSERT
TO authenticated
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'waiter', 'cashier']));

CREATE POLICY "Authorized staff can update order status"
ON public.orders FOR UPDATE
TO authenticated
USING (public.is_restaurant_staff(restaurant_id))
WITH CHECK (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Owners can delete orders"
ON public.orders FOR DELETE
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner']));

-- 7. Order Items (strictly private: no public read/write policies)
CREATE POLICY "Restaurant staff can view order items"
ON public.order_items FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Authorized staff can insert order items"
ON public.order_items FOR INSERT
TO authenticated
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'waiter', 'cashier']));

-- 8. Payments (restricted to owner, manager, cashier)
CREATE POLICY "Billing staff can view payments"
ON public.payments FOR SELECT
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'cashier']));

CREATE POLICY "Billing staff can record payments"
ON public.payments FOR INSERT
TO authenticated
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'cashier']));

CREATE POLICY "Billing staff can update payments"
ON public.payments FOR UPDATE
TO authenticated
USING (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'cashier']))
WITH CHECK (public.is_restaurant_role(restaurant_id, ARRAY['owner', 'manager', 'cashier']));

-- 9. Order Status History
CREATE POLICY "Restaurant staff can view order status history"
ON public.order_status_history FOR SELECT
TO authenticated
USING (public.is_restaurant_staff(restaurant_id));

-- Server-side RPC for future customer order placement (Phase 2B)
-- Looks up authoritative prices from menu_items; customers cannot tamper with prices or approve orders.
CREATE OR REPLACE FUNCTION public.place_customer_order(
  p_restaurant_slug text,
  p_table_code text,
  p_items jsonb,
  p_special_instructions text DEFAULT NULL
)
RETURNS TABLE (
  order_id uuid,
  order_number text,
  session_token uuid,
  subtotal_paise integer,
  tax_paise integer,
  total_paise integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_restaurant public.restaurants%ROWTYPE;
  v_table_id uuid;
  v_order_id uuid := gen_random_uuid();
  v_session_token uuid := gen_random_uuid();
  v_order_number text;
  v_subtotal integer := 0;
  v_tax integer := 0;
  v_total integer := 0;
  v_line jsonb;
  v_menu_item public.menu_items%ROWTYPE;
  v_qty integer;
  v_line_total integer;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  SELECT * INTO v_restaurant
  FROM public.restaurants
  WHERE slug = p_restaurant_slug AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant not found or inactive';
  END IF;

  IF p_table_code IS NOT NULL AND char_length(trim(p_table_code)) > 0 THEN
    SELECT id INTO v_table_id
    FROM public.restaurant_tables
    WHERE restaurant_id = v_restaurant.id
      AND table_code = trim(p_table_code)
      AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Invalid or inactive table code';
    END IF;
  END IF;

  FOR v_line IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_line->>'quantity')::integer, 0);
    IF v_qty <= 0 OR v_qty > 100 THEN
      RAISE EXCEPTION 'Invalid item quantity';
    END IF;

    SELECT * INTO v_menu_item
    FROM public.menu_items
    WHERE id = (v_line->>'menu_item_id')::uuid
      AND restaurant_id = v_restaurant.id
      AND is_available = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Menu item unavailable or not found';
    END IF;

    v_subtotal := v_subtotal + (v_menu_item.price_paise * v_qty);
  END LOOP;

  IF v_restaurant.gst_enabled AND v_restaurant.gst_rate_bps > 0 THEN
    v_tax := ((v_subtotal::bigint * v_restaurant.gst_rate_bps) / 10000)::integer;
  END IF;

  v_total := v_subtotal + v_tax;
  v_order_number := 'ORD-' || to_char(now(), 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    id, restaurant_id, table_id, order_number, customer_session_token,
    status, subtotal_paise, tax_paise, discount_paise, total_paise, special_instructions
  ) VALUES (
    v_order_id, v_restaurant.id, v_table_id, v_order_number, v_session_token,
    'pending', v_subtotal, v_tax, 0, v_total, p_special_instructions
  );

  FOR v_line IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_line->>'quantity')::integer;
    SELECT * INTO v_menu_item
    FROM public.menu_items
    WHERE id = (v_line->>'menu_item_id')::uuid
      AND restaurant_id = v_restaurant.id;

    v_line_total := v_menu_item.price_paise * v_qty;

    INSERT INTO public.order_items (
      order_id, restaurant_id, menu_item_id, item_name,
      unit_price_paise, quantity, line_total_paise, special_instructions
    ) VALUES (
      v_order_id, v_restaurant.id, v_menu_item.id, v_menu_item.name,
      v_menu_item.price_paise, v_qty, v_line_total, NULLIF(trim(v_line->>'instructions'), '')
    );
  END LOOP;

  RETURN QUERY SELECT v_order_id, v_order_number, v_session_token, v_subtotal, v_tax, v_total;
END;
$$;

REVOKE ALL ON FUNCTION public.place_customer_order(text, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_customer_order(text, text, jsonb, text) TO anon, authenticated;
