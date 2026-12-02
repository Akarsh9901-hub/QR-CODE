-- Phase 2A: Seed initial restaurant, tables, all 17 categories, and menu items
-- Preserves all prices from src/data/menu.ts in integer paise (INR * 100) and flags needs_price_review items.
-- Uses ON CONFLICT DO NOTHING so existing verified prices are never overwritten.

DO $$
DECLARE
  v_restaurant_id uuid := '11111111-1111-4111-8111-111111111111';
BEGIN
  INSERT INTO public.restaurants (
    id, slug, name, tagline, address, city, state, postal_code, phones, currency_code, gst_enabled, is_active
  ) VALUES (
    v_restaurant_id,
    'dhrutis-lingasugur',
    'Dhruti''s Cafe & Fine Dine',
    'CAFE & FINE DINE',
    'Angadi Comforts Complex, Raichur Road, Lingasugur – 584122',
    'Lingasugur',
    'Karnataka',
    '584122',
    ARRAY['80884 33614', '89710 02594'],
    'INR',
    false,
    true
  )
  ON CONFLICT (slug) DO NOTHING;

  SELECT id INTO v_restaurant_id FROM public.restaurants WHERE slug = 'dhrutis-lingasugur';

  -- Initial QR Tables (01 to 10)
  INSERT INTO public.restaurant_tables (restaurant_id, table_code, display_name, capacity)
  VALUES
    (v_restaurant_id, '01', 'Table 01', 4),
    (v_restaurant_id, '02', 'Table 02', 4),
    (v_restaurant_id, '03', 'Table 03', 4),
    (v_restaurant_id, '04', 'Table 04', 4),
    (v_restaurant_id, '05', 'Table 05', 4),
    (v_restaurant_id, '06', 'Table 06', 6),
    (v_restaurant_id, '07', 'Table 07', 6),
    (v_restaurant_id, '08', 'Table 08', 2),
    (v_restaurant_id, '09', 'Table 09', 2),
    (v_restaurant_id, '10', 'Table 10', 6)
  ON CONFLICT (restaurant_id, table_code) DO NOTHING;

  -- All 17 Categories
  INSERT INTO public.categories (restaurant_id, slug, name, sort_order)
  VALUES
    (v_restaurant_id, 'beverages', 'Hot Beverages', 1),
    (v_restaurant_id, 'breakfast', 'Breakfast', 2),
    (v_restaurant_id, 'dosa', 'Dosa', 3),
    (v_restaurant_id, 'chats', 'Chats', 4),
    (v_restaurant_id, 'soda', 'Soda', 5),
    (v_restaurant_id, 'juices', 'Fresh Juices', 6),
    (v_restaurant_id, 'milkshakes', 'Milkshakes', 7),
    (v_restaurant_id, 'ice-cream', 'Ice Cream', 8),
    (v_restaurant_id, 'chinese', 'Chinese Appetizers', 9),
    (v_restaurant_id, 'tandoori', 'Tandoori Appetizers', 10),
    (v_restaurant_id, 'soups', 'Soups', 11),
    (v_restaurant_id, 'papad', 'Papad', 12),
    (v_restaurant_id, 'dal', 'Dal', 13),
    (v_restaurant_id, 'gravies', 'Gravies', 14),
    (v_restaurant_id, 'breads', 'Breads', 15),
    (v_restaurant_id, 'biryani', 'Biryani Bowl', 16),
    (v_restaurant_id, 'rice', 'Rice Bowl', 17)
  ON CONFLICT (restaurant_id, slug) DO NOTHING;

  -- Menu Items (price_paise = INR * 100)
  INSERT INTO public.menu_items (
    restaurant_id, category_id, slug, name, price_paise, is_veg, is_featured, needs_price_review, sort_order
  )
  SELECT v_restaurant_id, c.id, v.slug, v.name, v.price_paise, v.is_veg, v.is_featured, v.needs_price_review, v.sort_order
  FROM (
    VALUES
      -- Hot Beverages
      ('beverages', 'tea', 'Tea', 1500, true, false, false, 1),
      ('beverages', 'special-tea', 'Special Tea', 2000, true, false, false, 2),
      ('beverages', 'filter-coffee', 'Filter Coffee', 2000, true, false, false, 3),
      ('beverages', 'boost', 'Boost', 2500, true, false, false, 4),
      ('beverages', 'lemon-tea', 'Lemon Tea', 2500, true, false, false, 5),
      ('beverages', 'green-tea', 'Green Tea', 2500, true, false, false, 6),
      ('beverages', 'badam-milk', 'Badam Milk', 2500, true, false, false, 7),

      -- Breakfast
      ('breakfast', 'idli-3', 'Idli (3)', 5000, true, true, false, 1),
      ('breakfast', 'idli-vada', 'Idli Vada', 6000, true, false, false, 2),
      ('breakfast', 'vada-2', 'Vada (2)', 6000, true, false, false, 3),
      ('breakfast', 'button-idli', 'Button Idli', 6000, true, false, false, 4),
      ('breakfast', 'ghee-pudi-button-idli', 'Ghee Pudi Button Idli', 9000, true, false, false, 5),
      ('breakfast', 'thatte-idli', 'Thatte Idli', 3000, true, false, false, 6),
      ('breakfast', 'ghee-pudi-thatte-idli', 'Ghee Pudi Thatte Idli', 5000, true, false, false, 7),
      ('breakfast', 'khara-bath', 'Khara Bath', 3500, true, false, false, 8),
      ('breakfast', 'kesari-bath', 'Kesari Bath', 3500, true, false, false, 9),
      ('breakfast', 'ghee-pudi-khara-bath', 'Ghee Pudi Khara Bath', 6000, true, false, false, 10),
      ('breakfast', 'puri', 'Puri', 7000, true, false, false, 11),
      ('breakfast', 'rice-bath', 'Rice Bath', 5000, true, false, false, 12),

      -- Dosa
      ('dosa', 'plain-dosa', 'Plain Dosa', 5000, true, false, false, 1),
      ('dosa', 'masala-dosa', 'Masala Dosa', 7000, true, true, false, 2),
      ('dosa', 'set-dosa', 'Set Dosa (3)', 7000, true, false, false, 3),
      ('dosa', 'pudi-masala-dosa', 'Pudi Masala Dosa', 7000, true, false, false, 4),
      ('dosa', 'ragi-masala-dosa', 'Ragi Masala Dosa', 8000, true, false, false, 5),
      ('dosa', 'onion-uttappa', 'Onion Uttappa', 8000, true, false, false, 6),
      ('dosa', 'paneer-dosa', 'Paneer Dosa', 9000, true, false, false, 7),
      ('dosa', 'garlic-roast-dosa', 'Garlic Roast Dosa', 10000, true, false, false, 8),
      ('dosa', 'cheese-masala-dosa', 'Cheese Masala Dosa', 10000, true, false, false, 9),
      ('dosa', 'mysore-masala-dosa', 'Mysore Masala Dosa', 10000, true, false, false, 10),
      ('dosa', 'ghee-plain-dosa', 'Ghee Plain Dosa', 11000, true, false, false, 11),
      ('dosa', 'ghee-masala-dosa', 'Ghee Masala Dosa', 6000, true, false, true, 12),
      ('dosa', 'ghee-pudi-masala-dosa', 'Ghee Pudi Masala Dosa', 8000, true, false, false, 13),
      ('dosa', 'ragi-plain-dosa', 'Ragi Plain Dosa', 9000, true, false, false, 14),
      ('dosa', 'ragi-masala-dosa-2', 'Ragi Masala Dosa', 8000, true, false, true, 15),
      ('dosa', 'ghee-ragi-masala-dosa', 'Ghee Ragi Masala Dosa', 9000, true, false, false, 16),
      ('dosa', 'ghee-onion-dosa', 'Ghee Onion Dosa', 9000, true, false, false, 17),

      -- Chats
      ('chats', 'pani-puri', 'Pani Puri', 4000, true, false, false, 1),
      ('chats', 'sev-puri', 'Sev Puri', 5000, true, false, false, 2),
      ('chats', 'masala-puri', 'Masala Puri', 5000, true, false, false, 3),
      ('chats', 'dahi-puri', 'Dahi Puri', 5000, true, false, false, 4),
      ('chats', 'bhel-puri', 'Bhel Puri', 5000, true, false, false, 5),
      ('chats', 'papadi-chat', 'Papadi Chat', 6000, true, false, false, 6),
      ('chats', 'samosa-chat', 'Samosa Chat', 6000, true, false, false, 7),
      ('chats', 'kachori-chat', 'Kachori Chat', 6000, true, false, false, 8),

      -- Soda
      ('soda', 'lemon-juice', 'Lemon Juice', 3000, true, false, false, 1),
      ('soda', 'sweet-lemon-soda', 'Sweet Lemon Soda', 4000, true, false, false, 2),
      ('soda', 'salt-lemon-soda', 'Salt Lemon Soda', 4000, true, false, false, 3),
      ('soda', 'sweet-salt-lemon-soda', 'Sweet & Salt Lemon Soda', 4000, true, false, false, 4),
      ('soda', 'masala-soda', 'Masala Soda', 4000, true, false, false, 5),

      -- Fresh Juices
      ('juices', 'apple-juice', 'Apple', 8000, true, false, false, 1),
      ('juices', 'pineapple-juice', 'Pineapple', 6000, true, false, false, 2),
      ('juices', 'watermelon-juice', 'Watermelon', 5000, true, false, false, 3),
      ('juices', 'pomegranate-juice', 'Pomegranate', 8000, true, false, false, 4),
      ('juices', 'mosambi-juice', 'Mosambi', 7000, true, false, false, 5),
      ('juices', 'papaya-juice', 'Papaya', 6000, true, false, false, 6),

      -- Milkshakes
      ('milkshakes', 'apple-shake', 'Apple Milkshake', 10000, true, false, false, 1),
      ('milkshakes', 'banana-shake', 'Banana Milkshake', 7000, true, false, false, 2),
      ('milkshakes', 'chikoo-shake', 'Chikoo Milkshake', 9000, true, false, false, 3),
      ('milkshakes', 'papaya-shake', 'Papaya Milkshake', 8000, true, false, false, 4),
      ('milkshakes', 'musk-melon-shake', 'Musk-Melon Milkshake', 8000, true, false, false, 5),
      ('milkshakes', 'oreo-shake', 'Oreo Milkshake', 9000, true, false, false, 6),
      ('milkshakes', 'kitkat-shake', 'Kit-kat Milkshake', 10000, true, false, false, 7),
      ('milkshakes', 'chocolate-shake', 'Chocolate Milkshake', 9000, true, false, false, 8),
      ('milkshakes', 'sweet-lassi', 'Sweet Lassi', 5000, true, false, false, 9),
      ('milkshakes', 'mango-lassi', 'Mango Lassi', 7000, true, false, false, 10),
      ('milkshakes', 'dry-fruit-lassi', 'Dry Fruit Lassi', 9000, true, false, false, 11),

      -- Ice Cream
      ('ice-cream', 'fruit-salad', 'Fruit Salad', 8000, true, false, false, 1),
      ('ice-cream', 'fruit-salad-icecream', 'Fruit Salad with Ice Cream', 12000, true, false, false, 2),
      ('ice-cream', 'special-gadbad', 'Special Gadbad', 15000, true, false, false, 3),
      ('ice-cream', 'royal-falooda', 'Royal Falooda', 15000, true, false, false, 4),
      ('ice-cream', 'jamun-icecream', 'Jamun with Ice Cream', 8000, true, false, false, 5),
      ('ice-cream', 'death-by-chocolate', 'Death By Chocolate (DBC)', 20000, true, false, false, 6),
      ('ice-cream', 'sizzler-brownie', 'Sizzler Brownie', 20000, true, false, false, 7),
      ('ice-cream', 'single-scoop-vanilla-strawberry', 'Single Scoop - Vanilla / Strawberry', 4000, true, false, false, 8),
      ('ice-cream', 'single-scoop-mix', 'Single Scoop - Butterscotch / Chocolate / Pista', 5000, true, false, false, 9),
      ('ice-cream', 'double-scoop-vanilla-strawberry', 'Double Scoop - Vanilla / Strawberry', 7000, true, false, false, 10),
      ('ice-cream', 'double-scoop-mix', 'Double Scoop - Butterscotch / Chocolate / Pista', 9000, true, false, false, 11),

      -- Chinese Appetizers
      ('chinese', 'dragon-paneer', 'Dragon Paneer', 18000, true, false, false, 1),
      ('chinese', 'paneer-chilli', 'Paneer Chilli', 17000, true, false, false, 2),
      ('chinese', 'gobi-65', 'Gobi 65', 16000, true, false, false, 3),
      ('chinese', 'paneer-65', 'Paneer 65', 17000, true, false, false, 4),
      ('chinese', 'paneer-manchurian', 'Paneer Manchurian', 16000, true, false, false, 5),
      ('chinese', 'baby-corn-manchurian', 'Baby Corn Manchurian', 18000, true, false, false, 6),
      ('chinese', 'baby-corn-chilli', 'Baby Corn Chilli', 18000, true, false, false, 7),
      ('chinese', 'mushroom-salt-pepper', 'Mushroom Salt & Pepper', 17000, true, false, false, 8),
      ('chinese', 'mushroom-chilli', 'Mushroom Chilli', 16000, true, false, false, 9),
      ('chinese', 'mushroom-manchurian', 'Mushroom Manchurian', 15000, true, false, false, 10),
      ('chinese', 'honey-chilli-potato', 'Honey Chilli Potato', 15000, true, false, false, 11),
      ('chinese', 'french-fries', 'French Fries', 10000, true, false, false, 12),
      ('chinese', 'peri-peri-fries', 'Peri Peri Fries', 11000, true, false, false, 13),

      -- Soups
      ('soups', 'manchow-soup', 'Manchow Soup', 10000, true, false, false, 1),
      ('soups', 'hot-sour-soup', 'Hot & Sour Soup', 10000, true, false, false, 2),
      ('soups', 'lemon-coriander-soup', 'Lemon Coriander Soup', 10000, true, false, false, 3),
      ('soups', 'sweet-corn-soup', 'Sweet Corn Soup', 11000, true, false, false, 4),

      -- Papad
      ('papad', 'fry-papad', 'Fry Papad', 4000, true, false, false, 1),
      ('papad', 'roasted-papad', 'Roasted Papad', 4000, true, false, false, 2),
      ('papad', 'masala-papad', 'Masala Papad', 5000, true, false, false, 3),
      ('papad', 'plain-curd', 'Plain Curd', 2000, true, false, false, 4),

      -- Dal
      ('dal', 'dal-fry', 'Dal Fry', 11000, true, false, false, 1),
      ('dal', 'dal-tadka', 'Dal Tadka', 12000, true, false, false, 2),
      ('dal', 'dal-khichdi', 'Dal Khichdi', 13000, true, false, false, 3),
      ('dal', 'dal-palak', 'Dal Palak', 14000, true, false, false, 4),

      -- Breads
      ('breads', 'plain-roti', 'Plain Roti', 2500, true, false, false, 1),
      ('breads', 'butter-roti', 'Butter Roti', 3000, true, false, false, 2),
      ('breads', 'plain-naan', 'Plain Naan', 4000, true, false, false, 3),
      ('breads', 'butter-naan', 'Butter Naan', 4500, true, false, false, 4),
      ('breads', 'garlic-naan', 'Garlic Naan', 5000, true, false, false, 5),
      ('breads', 'kulcha', 'Kulcha', 5000, true, false, false, 6),
      ('breads', 'lachha-paratha', 'Lachha Paratha', 6000, true, false, false, 7),
      ('breads', 'aloo-paratha', 'Aloo Paratha', 7000, true, false, false, 8),
      ('breads', 'paneer-paratha', 'Paneer Paratha', 8000, true, false, false, 9),

      -- Biryani Bowl
      ('biryani', 'veg-biryani', 'Veg Biryani', 17000, true, false, false, 1),
      ('biryani', 'mushroom-biryani', 'Mushroom Biryani', 18000, true, false, false, 2),
      ('biryani', 'paneer-biryani', 'Paneer Biryani', 18000, true, false, false, 3),
      ('biryani', 'kaju-biryani', 'Kaju Biryani', 20000, true, false, false, 4),

      -- Rice Bowl
      ('rice', 'jeera-rice', 'Jeera Rice', 11000, true, false, false, 1),
      ('rice', 'masala-rice', 'Masala Rice', 11000, true, false, false, 2),
      ('rice', 'ghee-rice', 'Ghee Rice', 12000, true, false, false, 3),
      ('rice', 'dal-khichdi-rice', 'Dal Khichdi', 13000, true, false, false, 4),
      ('rice', 'curd-rice', 'Curd Rice', 10000, true, false, false, 5),
      ('rice', 'veg-fried-rice', 'Veg Fried Rice', 12000, true, false, false, 6),
      ('rice', 'gobi-fried-rice', 'Gobi Fried Rice', 13000, true, false, false, 7),
      ('rice', 'schezwan-fried-rice', 'Schezwan Fried Rice', 15000, true, false, false, 8)
  ) AS v(cat_slug, slug, name, price_paise, is_veg, is_featured, needs_price_review, sort_order)
  JOIN public.categories c
    ON c.restaurant_id = v_restaurant_id AND c.slug = v.cat_slug
  ON CONFLICT (restaurant_id, slug) DO NOTHING;
END $$;
