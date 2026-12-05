import type { MenuItem } from '../types'

/**
 * Hero photograph: Golden South Indian Masala Dosa & Filter Coffee
 */
export const HERO_FOOD_IMAGE = '/images/dosa/masala-dosa.jpg'

/**
 * Individual stock food photography mapped per dish id.
 * Each dish maps to a relevant food photograph with category-specific fallback.
 */
const ITEM_IMAGES: Record<string, string> = {
  // Hot Beverages (verified authentic Indian tea & filter coffee)
  tea: 'https://commons.wikimedia.org/wiki/Special:FilePath/Masala_tea.jpg?width=640',
  'special-tea': 'https://commons.wikimedia.org/wiki/Special:FilePath/Masala_Chai.JPG?width=640',
  'filter-coffee': 'https://commons.wikimedia.org/wiki/Special:FilePath/South_Indian_Filter_Coffee.jpg?width=640',
  boost: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=640&q=80',
  'lemon-tea': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=640&q=80',
  'green-tea': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?auto=format&fit=crop&w=640&q=80',
  'badam-milk': 'https://commons.wikimedia.org/wiki/Special:FilePath/Badam_milk.jpg?width=640',

  // Breakfast
  'idli-3': '/images/breakfast/idli-3.jpg',
  'idli-vada': '/images/breakfast/idli-vada.jpg',
  'vada-2': 'https://commons.wikimedia.org/wiki/Special:FilePath/Aesthetic_Medu_Vadai.jpg?width=640',
  'button-idli': '/images/breakfast/button-idli.jpg',
  'ghee-pudi-button-idli': '/images/breakfast/ghee-pudi-button-idli.jpg',
  'thatte-idli': '/images/breakfast/thatte-idli.jpg',
  'ghee-pudi-thatte-idli': '/images/breakfast/ghee-pudi-thatte-idli.jpg',
  'khara-bath': '/images/breakfast/khara-bath.jpg',
  'kesari-bath': 'https://commons.wikimedia.org/wiki/Special:FilePath/KEsari_baat.jpg?width=640',
  'ghee-pudi-khara-bath': '/images/breakfast/khara-bath.jpg',
  puri: '/images/breakfast/puri.jpg',
  'rice-bath': '/images/breakfast/rice-bath.jpg',

  // Dosa (mapped to respective local dosa photos)
  'plain-dosa': 'https://images.unsplash.com/photo-1694849789325-914b71ab4075?auto=format&fit=crop&w=640&q=80',
  'masala-dosa': '/images/dosa/masala-dosa.jpg',
  'set-dosa': '/images/dosa/set-dosa.jpg',
  'pudi-masala-dosa': '/images/dosa/pudi-masala-dosa.jpg',
  'ragi-masala-dosa': '/images/dosa/ragi-masala-dosa.jpg',
  'onion-uttappa': '/images/dosa/onion-uttappa.jpg',
  'paneer-dosa': '/images/dosa/paneer-dosa.jpg',
  'garlic-roast-dosa': '/images/dosa/garlic-roast-dosa.jpg',
  'cheese-masala-dosa': '/images/dosa/cheese-masala-dosa.jpg',
  'mysore-masala-dosa': '/images/dosa/mysore-masala-dosa.jpg',
  'ghee-plain-dosa': '/images/dosa/ghee-plain-dosa.jpg',
  'ghee-masala-dosa': '/images/dosa/ghee-masala-dosa.jpg',
  'ghee-pudi-masala-dosa': '/images/dosa/ghee-pudi-masala-dosa.jpg',
  'ragi-plain-dosa': '/images/dosa/ragi-plain-dosa.jpg',
  'ghee-ragi-masala-dosa': '/images/dosa/ghee-ragi-masala-dosa.jpg',
  'ghee-onion-dosa': '/images/dosa/onion-uttappa.jpg',

  // Chats (mapped to respective local chaat photos)
  'pani-puri': '/images/chats/pani-puri.jpg',
  'sev-puri': '/images/chats/sev-puri.jpg',
  'masala-puri': '/images/chats/masala-puri.jpg',
  'dahi-puri': '/images/chats/dahi-puri.jpg',
  'bhel-puri': '/images/chats/bhel-puri.jpg',
  'papadi-chat': '/images/chats/papadi-chat.jpg',
  'samosa-chat': '/images/chats/samosa-chat.jpg',
  'kachori-chat': '/images/chats/kachori-chat.jpg',

  // Soda
  'lemon-juice': '/images/soda/lemon-juice.jpg',
  'sweet-lemon-soda': '/images/soda/sweet-lemon-soda.jpg',
  'salt-lemon-soda': '/images/soda/salt-lemon-soda.jpg',
  'sweet-salt-lemon-soda': '/images/soda/salt-lemon-soda.jpg',
  'masala-soda': '/images/soda/masala-soda.jpg',

  // Fresh Juices
  'apple-juice': '/images/juices/apple-juice.jpg',
  'pineapple-juice': '/images/juices/pineapple-juice.jpg',
  'watermelon-juice': '/images/juices/watermelon-juice.jpg',
  'pomegranate-juice': '/images/juices/pomegranate-juice.jpg',
  'mosambi-juice': '/images/juices/mosambi-juice.jpg',
  'papaya-juice': '/images/juices/papaya-juice.jpg',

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
  'mango-lassi': 'https://commons.wikimedia.org/wiki/Special:FilePath/Mango-Lassi.jpg?width=640',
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
  'dragon-paneer': 'https://commons.wikimedia.org/wiki/Special:FilePath/Chilli_Paneer.JPG?width=640',
  'paneer-chilli': 'https://commons.wikimedia.org/wiki/Special:FilePath/Chilli_Paneer.JPG?width=640',
  'gobi-65': 'https://commons.wikimedia.org/wiki/Special:FilePath/Gobi_Manchurian.jpg?width=640',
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
  'masala-papad': 'https://commons.wikimedia.org/wiki/Special:FilePath/Masala_Papad.jpg?width=640',
  'plain-curd': 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?auto=format&fit=crop&w=640&q=80',

  // Dal
  'dal-fry': 'https://commons.wikimedia.org/wiki/Special:FilePath/Dal_Tadka-Delhi.jpg?width=640',
  'dal-tadka': 'https://commons.wikimedia.org/wiki/Special:FilePath/Dal_Tadka-Delhi.jpg?width=640',
  'dal-khichdi': 'https://commons.wikimedia.org/wiki/Special:FilePath/Dal_Khichdi.jpg?width=640',
  'dal-palak': 'https://commons.wikimedia.org/wiki/Special:FilePath/Dal_Palak.jpg?width=640',

  // Breads
  'plain-roti': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80',
  'butter-roti': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80&sat=12',
  'plain-naan': 'https://commons.wikimedia.org/wiki/Special:FilePath/Garlic_Naan.JPG?width=640',
  'butter-naan': 'https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7?auto=format&fit=crop&w=640&q=80&con=8',
  'garlic-naan': 'https://commons.wikimedia.org/wiki/Special:FilePath/Garlic_Naan.JPG?width=640',
  kulcha: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?auto=format&fit=crop&w=640&q=80&bri=5',
  'lachha-paratha': 'https://images.unsplash.com/photo-1626132647523-66f5bf380027?auto=format&fit=crop&w=640&q=80',
  'aloo-paratha': 'https://commons.wikimedia.org/wiki/Special:FilePath/Aloo_Paratha_with_White_Butter.JPG?width=640',
  'paneer-paratha': 'https://commons.wikimedia.org/wiki/Special:FilePath/Aloo_Paratha_with_White_Butter.JPG?width=640',

  // Biryani Bowl
  'veg-biryani': 'https://commons.wikimedia.org/wiki/Special:FilePath/Veg_Biryani.jpg?width=640',
  'mushroom-biryani': 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=640&q=80',
  'paneer-biryani': 'https://commons.wikimedia.org/wiki/Special:FilePath/Paneer_Biriyani_02.jpg?width=640',
  'kaju-biryani': 'https://commons.wikimedia.org/wiki/Special:FilePath/Veg_Biryani.jpg?width=640',

  // Rice Bowl
  'jeera-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80',
  'masala-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&sat=14',
  'ghee-rice': 'https://images.unsplash.com/photo-1596797038530-2c107229654b?auto=format&fit=crop&w=640&q=80&bri=5',
  'curd-rice': 'https://commons.wikimedia.org/wiki/Special:FilePath/Curd_Rice_01.jpg?width=640',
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
