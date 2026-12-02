import type { MenuItem } from '../types'

const CATEGORY_DEFAULT_DESCRIPTIONS: Record<string, string> = {
  beverages: 'Brewed fresh to order for a warm, comforting sip.',
  breakfast: 'Classic South Indian tiffin served hot with chutney & sambar.',
  dosa: 'Crisp golden crepe off the tawa, paired with chutney & sambar.',
  chats: 'Tangy, crunchy street-style chaat tossed with house chutneys.',
  soda: 'Chilled sparkling refresher with zesty citrus & spices.',
  juices: 'Freshly pressed seasonal fruit juice, served chilled.',
  milkshakes: 'Rich, creamy blended shake crafted to order.',
  'ice-cream': 'Chilled artisanal dessert & scoops to sweeten your meal.',
  chinese: 'Wok-tossed Indo-Chinese starter with crisp veggies & sauces.',
  tandoori: 'Char-grilled in the tandoor with aromatic Indian spices.',
  soups: 'Hot, comforting bowl simmered with fresh herbs and vegetables.',
  papad: 'Crisp accompaniment to complement your main course.',
  dal: 'Slow-simmered lentils finished with aromatic tempering.',
  gravies: 'Rich, slow-cooked Indian curry crafted with whole spices.',
  breads: 'Hand-stretched flatbread baked fresh and served warm.',
  biryani: 'Fragrant basmati rice layered with spices, herbs & raita.',
  rice: 'Aromatic rice bowl cooked to order with classic seasonings.',
}

const ITEM_DESCRIPTIONS: Record<string, string> = {
  'filter-coffee': 'Authentic South Indian decoction coffee with frothed milk.',
  'badam-milk': 'Warm spiced milk infused with crushed almonds and saffron.',
  'idli-3': 'Three pillowy steamed rice cakes with coconut chutney & sambar.',
  'idli-vada': 'Soft steamed idli paired with a crispy medu vada.',
  'ghee-pudi-button-idli': 'Mini idlis tossed in aromatic roasted spice pudi & pure ghee.',
  'thatte-idli': 'Traditional plate-sized fluffy idli served with chutney & sambar.',
  'masala-dosa': 'Crispy golden dosa filled with spiced potato palya.',
  'mysore-masala-dosa': 'Spread with fiery red garlic chutney and spiced potato filling.',
  'ghee-pudi-masala-dosa': 'Roasted in pure ghee with house gun-powder pudi and masala.',
  'pani-puri': 'Crisp puris filled with spiced potatoes and chilled mint-tamarind water.',
  'dahi-puri': 'Crispy puris topped with sweet curd, chutneys, and fine sev.',
  'special-gadbad': 'Layered Coastal Karnataka sundae with ice cream, fruits & jelly.',
  'royal-falooda': 'Rose milk, vermicelli, basil seeds, dry fruits & ice cream.',
  'death-by-chocolate': 'Warm brownie, chocolate ice cream, hot fudge & roasted nuts.',
  'dragon-paneer': 'Crispy paneer tossed in fiery sweet-spicy chilli garlic glaze.',
  'gobi-65': 'Crisp cauliflower florets marinated in South Indian spices.',
  'manchow-soup': 'Hot & spicy vegetable broth topped with crispy noodles.',
  'dal-tadka': 'Yellow lentils tempered with cumin, garlic, and red chillies.',
  'butter-naan': 'Soft tandoori leavened flatbread brushed with melted butter.',
  'garlic-naan': 'Tandoori naan topped with roasted garlic and fresh coriander.',
  'paneer-biryani': 'Spiced paneer cubes layered with fragrant basmati rice.',
  'kaju-biryani': 'Royal basmati biryani enriched with roasted cashews & herbs.',
}

export function getItemDescription(item: MenuItem): string {
  if (item.description && item.description.trim().length > 0) {
    return item.description
  }
  return (
    ITEM_DESCRIPTIONS[item.id] ||
    CATEGORY_DEFAULT_DESCRIPTIONS[item.category] ||
    'Freshly prepared in our kitchen.'
  )
}
