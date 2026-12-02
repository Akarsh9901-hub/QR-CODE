import type { MenuItem } from '../types'

/**
 * Hero photograph: Golden South Indian Masala Dosa & Filter Coffee
 */
export const HERO_FOOD_IMAGE =
  'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=1200&q=85'

/**
 * Individual stock food photography mapped per dish id.
 * Each dish maps to a relevant food photograph with category-specific fallback.
 */
const ITEM_IMAGES: Record<string, string> = {
  // Hot Beverages
  tea: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=640&q=80',
  'special-tea': 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?auto=format&fit=crop&w=640&q=80',
  'filter-coffee': 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=640&q=80',
  boost: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=640&q=80',
  'lemon-tea': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=640&q=80',
  'green-tea': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?auto=format&fit=crop&w=640&q=80',
  'badam-milk': 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=640&q=80',

  // Breakfast
  'idli-3': 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=640&q=80',
  'idli-vada': 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=640&q=80',
  'vada-2': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80',
  'button-idli': 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=640&q=80&sat=10',
  'ghee-pudi-button-idli': 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=640&q=80&sat=15',
  'thatte-idli': 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=640&q=80&con=10',
  'ghee-pudi-thatte-idli': 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=640&q=80',
  'khara-bath': 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=640&q=80&sat=12',
  'kesari-bath': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80&sat=15',
  'ghee-pudi-khara-bath': 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?auto=format&fit=crop&w=640&q=80&con=8',
  puri: 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=80',
  'rice-bath': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80',

  // Dosa
  'plain-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80',
  'masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80',
  'set-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&sat=8',
  'pudi-masala-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&sat=12',
  'ragi-masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&con=12',
  'onion-uttappa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&con=10',
  'paneer-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&bri=5',
  'garlic-roast-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&bri=6',
  'cheese-masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&sat=16',
  'mysore-masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&hue=5',
  'ghee-plain-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&sat=18',
  'ghee-masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&con=8',
  'ghee-pudi-masala-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&con=14',
  'ragi-plain-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&sat=-10',
  'ragi-masala-dosa-2': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&sat=-8',
  'ghee-ragi-masala-dosa': 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=640&q=80&bri=-5',
  'ghee-onion-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80&bri=-4',

  // Chats
  'pani-puri': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=640&q=80',
  'sev-puri': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80',
  'masala-puri': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80',
  'dahi-puri': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=640&q=80&sat=10',
  'bhel-puri': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80&con=8',
  'papadi-chat': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80&con=10',
  'samosa-chat': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80&bri=5',
  'kachori-chat': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=640&q=80&con=12',

  // Soda
  'lemon-juice': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=640&q=80',
  'sweet-lemon-soda': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=640&q=80',
  'salt-lemon-soda': 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=640&q=80&con=10',
  'sweet-salt-lemon-soda': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=640&q=80',
  'masala-soda': 'https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=640&q=80&sat=15',

  // Fresh Juices
  'apple-juice': 'https://images.unsplash.com/photo-1576673442511-7e39b6545c87?auto=format&fit=crop&w=640&q=80',
  'pineapple-juice': 'https://images.unsplash.com/photo-1589733955941-5eeaf752f6dd?auto=format&fit=crop&w=640&q=80',
  'watermelon-juice': 'https://images.unsplash.com/photo-1563227812-0ea4c22e6cc8?auto=format&fit=crop&w=640&q=80',
  'pomegranate-juice': 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=640&q=80',
  'mosambi-juice': 'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=640&q=80',
  'papaya-juice': 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=640&q=80&hue=10',

  // Milkshakes
  'apple-shake': 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=640&q=80',
  'banana-shake': 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=640&q=80',
  'chikoo-shake': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=640&q=80&sat=-10',
  'papaya-shake': 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=640&q=80&sat=15',
  'musk-melon-shake': 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=640&q=80&bri=5',
  'oreo-shake': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=640&q=80',
  'kitkat-shake': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=640&q=80&con=12',
  'chocolate-shake': 'https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=640&q=80&con=10',
  'sweet-lassi': 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?auto=format&fit=crop&w=640&q=80',
  'mango-lassi': 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?auto=format&fit=crop&w=640&q=80&sat=20',
  'dry-fruit-lassi': 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?auto=format&fit=crop&w=640&q=80&sat=12',

  // Ice Cream
  'fruit-salad': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=640&q=80',
  'fruit-salad-icecream': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=640&q=80&sat=14',
  'special-gadbad': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=640&q=80',
  'royal-falooda': 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=640&q=80',
  'jamun-icecream': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=640&q=80&bri=5',
  'death-by-chocolate': 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=640&q=80',
  'sizzler-brownie': 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=640&q=80&con=12',
  'single-scoop-vanilla-strawberry': 'https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=640&q=80&sat=10',
  'single-scoop-mix': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=640&q=80&con=8',
  'double-scoop-vanilla-strawberry': 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=640&q=80&con=8',
  'double-scoop-mix': 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=640&q=80&sat=16',

  // Chinese Appetizers
  'dragon-paneer': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80',
  'paneer-chilli': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80&con=10',
  'gobi-65': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80',
  'paneer-65': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80&sat=15',
  'paneer-manchurian': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80&bri=-4',
  'baby-corn-manchurian': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80&sat=12',
  'baby-corn-chilli': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80&con=14',
  'mushroom-salt-pepper': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80&sat=-12',
  'mushroom-chilli': 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=640&q=80&bri=4',
  'mushroom-manchurian': 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=640&q=80&bri=-4',
  'honey-chilli-potato': 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=640&q=80',
  'french-fries': 'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=640&q=80',
  'peri-peri-fries': 'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=640&q=80&sat=14',

  // Soups
  'manchow-soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=640&q=80',
  'hot-sour-soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=640&q=80&con=12',
  'lemon-coriander-soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=640&q=80&bri=6',
  'sweet-corn-soup': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=640&q=80&sat=12',

  // Papad
  'fry-papad': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80',
  'roasted-papad': 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=640&q=80&bri=4',
  'masala-papad': 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?auto=format&fit=crop&w=640&q=80',
  'plain-curd': 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?auto=format&fit=crop&w=640&q=80',

  // Dal
  'dal-fry': 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=640&q=80',
  'dal-tadka': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=640&q=80',
  'dal-khichdi': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80',
  'dal-palak': 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=640&q=80&con=10',

  // Breads
  'plain-roti': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80',
  'butter-roti': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80&sat=12',
  'plain-naan': 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=640&q=80',
  'butter-naan': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80&con=8',
  'garlic-naan': 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=640&q=80&sat=14',
  kulcha: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=640&q=80&bri=5',
  'lachha-paratha': 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=80',
  'aloo-paratha': 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=80&con=10',
  'paneer-paratha': 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=80&sat=12',

  // Biryani Bowl
  'veg-biryani': 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=640&q=80',
  'mushroom-biryani': 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=640&q=80',
  'paneer-biryani': 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=640&q=80&sat=12',
  'kaju-biryani': 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=640&q=80&con=10',

  // Rice Bowl
  'jeera-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80',
  'masala-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&sat=14',
  'ghee-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&bri=5',
  'dal-khichdi-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&con=10',
  'curd-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&sat=-10',
  'veg-fried-rice': 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=640&q=80',
  'gobi-fried-rice': 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=640&q=80&sat=12',
  'schezwan-fried-rice': 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=640&q=80&con=12',
}

export function getFoodImageUrl(item: MenuItem): string {
  if (item.image && item.image.trim().length > 0) {
    return item.image
  }
  return ITEM_IMAGES[item.id] || HERO_FOOD_IMAGE
}
