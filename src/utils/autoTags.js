export const CATEGORY_SMART_KEYWORDS = {
  tech: ['tech', 'gadget', 'elektronik', 'device', 'smart'],
  home: ['home', 'rumah', 'living', 'bilik', 'decor'],
  kitchen: ['kitchen', 'dapur', 'cooking', 'masak', 'dining'],
  beauty: ['beauty', 'skincare', 'kecantikan', 'makeup', 'glow'],
  fashion: ['fashion', 'fesyen', 'pakaian', 'ootd', 'style'],
  fitness: ['fitness', 'gym', 'workout', 'sukan', 'senaman'],
  'mobile-accessories': ['phone', 'telefon', 'smartphone', 'case', 'aksesori'],
  'computer-laptop': ['laptop', 'computer', 'pc', 'komputer', 'workspace'],
  gaming: ['gaming', 'game', 'gamer', 'console', 'rgb'],
  audio: ['audio', 'sound', 'speaker', 'earbuds', 'headphone'],
  cameras: ['camera', 'kamera', 'photo', 'video', 'drone'],
  'smart-home': ['smarthome', 'iot', 'wifi', 'automation', 'sensor'],
  appliances: ['appliance', 'elektrik', 'mesin', 'home', 'rumah'],
  furniture: ['furniture', 'perabot', 'desk', 'chair', 'meja'],
  bedding: ['bedding', 'cadar', 'pillow', 'bantal', 'towel'],
  groceries: ['food', 'makanan', 'snack', 'minuman', 'pantry'],
  'health-supplements': ['health', 'kesihatan', 'vitamin', 'supplement', 'wellness'],
  'baby-kids': ['baby', 'bayi', 'kids', 'kanak', 'anak'],
  'toys-hobbies': ['toy', 'mainan', 'hobby', 'hobi', 'lego'],
  pets: ['pet', 'haiwan', 'kucing', 'cat', 'dog'],
  automotive: ['automotive', 'kereta', 'car', 'motor', 'aksesori kereta'],
  'travel-luggage': ['travel', 'luggage', 'bagasi', 'cuti', 'trip'],
  'stationery-office': ['office', 'pejabat', 'stationery', 'alat tulis', 'study'],
  'books-media': ['book', 'buku', 'reading', 'learning', 'study'],
  'watches-jewelry': ['watch', 'jam', 'jewelry', 'aksesori', 'bracelet'],
  'bags-wallets': ['bag', 'beg', 'backpack', 'wallet', 'dompet'],
  'shoes-footwear': ['shoes', 'kasut', 'sneakers', 'sandal', 'footwear'],
  'outdoor-camping': ['outdoor', 'camping', 'khemah', 'hiking', 'nature'],
  'tools-hardware': ['tools', 'hardware', 'diy', 'drill', 'repair'],
  'gifts-festive': ['gift', 'hadiah', 'raya', 'festive', 'hamper'],
};

const WORD_SYNONYMS = {
  earbuds: ['earphone', 'audio', 'bluetooth', 'wireless'],
  earphone: ['earbuds', 'audio', 'bluetooth', 'headphone'],
  headphone: ['audio', 'wireless', 'earbuds'],
  charger: ['fast charge', 'usb-c', 'adapter', 'power'],
  powerbank: ['battery', 'portable', 'charger', 'travel'],
  kipas: ['fan', 'cooling', 'portable'],
  fan: ['kipas', 'cooling', 'portable'],
  tumbler: ['bottle', 'botol', 'flask', 'drinkware'],
  bottle: ['tumbler', 'botol', 'flask'],
  lamp: ['lampu', 'led', 'lighting'],
  lampu: ['lamp', 'led', 'lighting'],
  coffee: ['kopi', 'espresso', 'brewer'],
  kopi: ['coffee', 'espresso', 'drink'],
  shirt: ['baju', 'tee', 'top', 'fashion'],
  baju: ['shirt', 'tee', 'fashion'],
  skincare: ['serum', 'moisturizer', 'face', 'beauty'],
  serum: ['skincare', 'face', 'glow'],
  sunscreen: ['spf', 'skincare', 'uv', 'face'],
  mouse: ['wireless', 'pc', 'gaming', 'desk'],
  keyboard: ['mechanical', 'pc', 'gaming', 'desk'],
  vacuum: ['cleaner', 'home', 'rumah', 'appliances'],
  blender: ['kitchen', 'dapur', 'juicer', 'cooking'],
  watch: ['jam', 'smartwatch', 'strap'],
  bag: ['beg', 'backpack', 'tote', 'carry'],
  shoes: ['kasut', 'sneakers', 'running'],
  cat: ['kucing', 'pet', 'pets'],
  kucing: ['cat', 'pet', 'pets'],
  car: ['kereta', 'automotive', 'dashcam'],
  kereta: ['car', 'automotive', 'accessories'],
  baby: ['bayi', 'kids', 'diaper', 'stroller'],
  yoga: ['fitness', 'mat', 'workout', 'gym'],
};

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'your', 'our', 'are', 'was',
  'were', 'has', 'have', 'had', 'not', 'but', 'all', 'any', 'can', 'will', 'just',
  'into', 'over', 'under', 'per', 'pcs', 'set', 'pack', 'new', 'hot', 'sale', 'best',
  'top', 'free', 'shipping', 'ready', 'stock', 'malaysia', 'original', 'authentic',
  'official', 'store', 'shop', 'online', 'quality', 'high', 'super', 'ultra', 'pro',
  'max', 'mini', 'plus', 'edition', 'series', 'version', 'model', 'type', 'size',
  'color', 'colour', 'dan', 'untuk', 'yang', 'dengan', 'dari', 'pada', 'atau', 'ini',
  'itu', 'ada', 'lagi', 'paling', 'murah', 'promo', 'rm', 'myr',
]);

const FALLBACK_TAGS = ['deal', 'trusted', 'compare', 'budget', 'viral', 'trending', 'value'];

export function parseTagList(raw = '') {
  const seen = new Set();
  const out = [];
  for (const part of String(raw || '').split(',')) {
    const clean = part.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

export function generateSmartSearchTags({
  title = '',
  description = '',
  categorySlug = 'tech',
  categoryName = '',
  existingTags = '',
  minTags = 5,
  maxTags = 9,
} = {}) {
  const tags = [];
  const seen = new Set();

  const addTag = (raw) => {
    const clean = String(raw || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!clean || clean.length < 2 || /^\d+$/.test(clean) || seen.has(clean)) return false;
    seen.add(clean);
    tags.push(clean);
    return true;
  };

  // 1. Preserve any existing user-entered tags first
  for (const t of parseTagList(existingTags)) {
    if (tags.length >= maxTags) break;
    addTag(t);
  }

  // 2. Extract informative words from title and description
  const tokenize = (text) =>
    String(text || '')
      .toLowerCase()
      .replace(/\[[^\]]*\]|【[^】]*】/g, ' ')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => w.replace(/^-+|-+$/g, ''))
      .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !STOPWORDS.has(w));

  const titleWords = tokenize(title);
  const descWords = tokenize(description);

  for (const w of titleWords) {
    if (tags.length >= maxTags) break;
    addTag(w);
  }

  // 3. Add synonym tags matched from title words
  for (const w of titleWords) {
    if (tags.length >= maxTags) break;
    const syns = WORD_SYNONYMS[w] || [];
    for (const s of syns) {
      if (tags.length >= maxTags) break;
      addTag(s);
    }
  }

  // 4. Add category keywords and category name words
  const catKeywords = CATEGORY_SMART_KEYWORDS[categorySlug] || [];
  for (const kw of catKeywords) {
    if (tags.length >= maxTags) break;
    addTag(kw);
  }
  for (const cw of tokenize(categoryName || categorySlug.replace(/-/g, ' '))) {
    if (tags.length >= maxTags) break;
    addTag(cw);
  }

  // 5. Pull extra context from description if still under minTags
  for (const w of descWords) {
    if (tags.length >= Math.max(minTags, 7)) break;
    addTag(w);
  }

  // 6. Guarantee at least minTags
  for (const fb of FALLBACK_TAGS) {
    if (tags.length >= minTags) break;
    addTag(fb);
  }

  return tags.slice(0, maxTags).join(', ');
}

export function filterCategoriesSmart(categories = [], query = '') {
  const list = categories.filter((c) => c.slug !== 'all');
  const q = String(query || '').trim().toLowerCase();
  if (!q) return list;

  const tokens = q.split(/\s+/).filter(Boolean);
  return list
    .map((cat) => {
      const name = String(cat.name || '').toLowerCase();
      const slug = String(cat.slug || '').toLowerCase();
      const keywords = (CATEGORY_SMART_KEYWORDS[cat.slug] || []).join(' ').toLowerCase();
      const haystack = `${name} ${slug} ${keywords}`;

      let score = 0;
      for (const t of tokens) {
        if (name.startsWith(t)) score += 30;
        else if (name.includes(t)) score += 20;
        else if (keywords.includes(t) || slug.includes(t)) score += 12;
        else return { cat, score: 0 };
      }
      return { cat, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.cat);
}

const CATEGORY_INFERENCE_TERMS = {
  'mobile-accessories': [
    'phone case', 'casing phone', 'magsafe', 'tempered glass', 'screen protector',
    'phone holder', 'phone stand', 'powerbank', 'power bank', 'fast charger',
    'gan charger', 'type-c cable', 'usb-c cable', 'lightning cable', 'mobile accessories',
    'mobile & tablet', 'iphone', 'samsung galaxy', 'xiaomi', 'redmi', 'poco', 'oppo',
    'vivo', 'realme', 'honor', 'ipad', 'tablet', 'case', 'casing', 'charger', 'cable',
  ],
  'computer-laptop': [
    'laptop', 'macbook', 'notebook', 'desktop pc', 'gaming pc', 'monitor', 'webcam',
    'mechanical keyboard', 'wireless mouse', 'docking station', 'usb hub', 'laptop stand',
    'router', 'mesh wifi', 'printer', 'scanner', 'motherboard', 'ram', 'nvme', 'ssd',
    'mousepad', 'keyboard', 'mouse', 'computer', 'komputer',
  ],
  gaming: [
    'playstation', 'ps5', 'ps4', 'xbox', 'nintendo', 'switch', 'steam deck', 'rog ally',
    'dualsense', 'gaming chair', 'gaming mouse', 'gaming keyboard', 'gaming headset',
    'controller', 'gamepad', 'joystick', 'console', 'rtx', 'gpu', 'gaming', 'gamer',
  ],
  audio: [
    'earbuds', 'earphone', 'earphones', 'headphone', 'headphones', 'headset', 'airpods',
    'soundbar', 'speaker', 'bluetooth speaker', 'subwoofer', 'microphone', 'karaoke',
    'amplifier', 'tws', 'anc', 'audio',
  ],
  cameras: [
    'dslr', 'mirrorless', 'action cam', 'gopro', 'insta360', 'dji', 'drone', 'gimbal',
    'camera lens', 'tripod', 'ring light', 'camera', 'kamera',
  ],
  'smart-home': [
    'smart home', 'smart plug', 'smart switch', 'smart bulb', 'smart lock', 'ip camera',
    'cctv', 'doorbell', 'motion sensor', 'zigbee', 'tuya', 'google home', 'alexa', 'iot',
  ],
  appliances: [
    'air fryer', 'robot vacuum', 'vacuum cleaner', 'washing machine', 'refrigerator',
    'microwave', 'air purifier', 'air humidifier', 'stand fan', 'ceiling fan', 'mini fan',
    'water dispenser', 'rice cooker', 'electric kettle', 'espresso machine', 'blender',
    'juicer', 'mixer', 'steamer', 'steam iron', 'hair dryer', 'aircond', 'vacuum',
    'kipas', 'fan', 'oven', 'toaster', 'iron', 'appliance', 'appliances',
  ],
  kitchen: [
    'frying pan', 'non-stick pan', 'cooking pot', 'cutting board', 'dish rack',
    'lunch box', 'food container', 'water bottle', 'insulated flask', 'coffee maker',
    'kitchen', 'dapur', 'cookware', 'wok', 'kuali', 'periuk', 'pisau', 'knife',
    'tumbler', 'thermos', 'flask', 'botol', 'mug', 'cup', 'plate', 'pinggan', 'bowl',
    'utensil', 'bakeware',
  ],
  'baby-kids': [
    'dumex', 'dugro', 'susu tepung', 'milk powder', 'baby formula', 'infant formula',
    'baby bottle', 'botol susu', 'baby stroller', 'car seat', 'baby diaper', 'wet wipes',
    'baby clothes', 'newborn', 'toddler', 'baby', 'bayi', 'diaper', 'pampers', 'lampin',
    'stroller', 'pacifier', 'kids', 'kanak-kanak', 'anak',
  ],
  beauty: [
    'skincare', 'facial cleanser', 'pencuci muka', 'moisturizer', 'sunscreen', 'sunblock',
    'sheet mask', 'face mask', 'lip matte', 'lipstick', 'foundation', 'cushion',
    'mascara', 'eyeliner', 'blusher', 'makeup', 'cosmetic', 'perfume', 'minyak wangi',
    'body wash', 'shampoo', 'conditioner', 'serum', 'toner', 'essence', 'lotion', 'spf',
    'collagen', 'beauty', 'kecantikan',
  ],
  fashion: [
    'baju kurung', 'baju melayu', 't-shirt', 'polo shirt', 'hoodie', 'jacket',
    'cardigan', 'blouse', 'dress', 'skirt', 'jeans', 'trousers', 'seluar', 'tudung',
    'hijab', 'shawl', 'kebaya', 'baju', 'shirt', 'tee', 'pants', 'underwear', 'socks',
    'stokin', 'fashion', 'fesyen', 'apparel', 'clothing', 'pakaian',
  ],
  fitness: [
    'yoga mat', 'resistance band', 'skipping rope', 'dumbbell', 'barbell', 'kettlebell',
    'treadmill', 'whey protein', 'creatine', 'badminton racket', 'running shorts',
    'fitness', 'gym', 'workout', 'senaman', 'racket', 'raket', 'badminton', 'football',
    'futsal', 'jersey', 'sports', 'sukan',
  ],
  furniture: [
    'office chair', 'ergonomic chair', 'study table', 'dining table', 'coffee table',
    'shoe rack', 'bookshelf', 'wardrobe', 'cabinet', 'furniture', 'perabot', 'sofa',
    'chair', 'kerusi', 'desk', 'table', 'meja', 'almari', 'kabinet', 'rak',
  ],
  bedding: [
    'bed sheet', 'bedsheet', 'mattress topper', 'bath towel', 'bedding', 'cadar',
    'pillow', 'bantal', 'bolster', 'comforter', 'duvet', 'quilt', 'blanket', 'selimut',
    'mattress', 'tilam', 'towel', 'tuala', 'curtain', 'langsir',
  ],
  home: [
    'storage box', 'laundry basket', 'trash bin', 'tong sampah', 'essential oil diffuser',
    'aromatherapy', 'hanger', 'penyangkut', 'mop', 'broom', 'penyapu', 'dustbin',
    'carpet', 'karpet', 'rug', 'sejadah', 'mirror', 'cermin', 'decor', 'dekorasi',
    'organizer', 'rumah', 'home',
  ],
  groceries: [
    'cooking oil', 'minyak masak', 'instant noodle', 'mee segera', 'matcha powder',
    'groceries', 'snack', 'snacks', 'snek', 'makanan', 'minuman', 'beverage', 'coffee',
    'kopi', 'milo', 'tea', 'teh', 'biscuit', 'biskut', 'chocolate', 'coklat', 'ramen',
    'noodle', 'rice', 'beras', 'sauce', 'sos', 'kicap', 'honey', 'madu', 'cereal', 'oats',
  ],
  'health-supplements': [
    'fish oil', 'omega 3', 'blood pressure', 'first aid', 'face shield', 'blackmores',
    'vitamin', 'supplement', 'supplements', 'multivitamin', 'probiotic', 'calcium',
    'magnesium', 'zinc', 'thermometer', 'oximeter', 'kesihatan', 'wellness', 'ubat',
  ],
  'toys-hobbies': [
    'board game', 'action figure', 'hot wheels', 'rc car', 'remote control',
    'paint by number', 'building blocks', 'lego', 'gundam', 'gunpla', 'diecast',
    'puzzle', 'doll', 'patung', 'plushie', 'toy', 'toys', 'mainan', 'nerf', 'slime',
    'hobby', 'hobi',
  ],
  pets: [
    'cat food', 'makanan kucing', 'dog food', 'cat litter', 'pasir kucing', 'royal canin',
    'whiskas', 'scratching post', 'pet carrier', 'pet bed', 'fish food', 'aquarium',
    'kucing', 'anjing', 'cat', 'dog', 'pet', 'pets', 'haiwan', 'sangkar',
  ],
  automotive: [
    'dash cam', 'dashcam', 'car charger', 'car holder', 'car mat', 'engine oil',
    'minyak hitam', 'car vacuum', 'seat cover', 'brake pad', 'wiper', 'helmet',
    'automotive', 'kereta', 'motor', 'motorcycle', 'motosikal', 'tyre', 'tayar',
    'myvi', 'bezza', 'perodua', 'proton', 'car',
  ],
  'travel-luggage': [
    'travel adapter', 'neck pillow', 'bantal leher', 'packing cube', 'passport holder',
    'tsa lock', 'cabin bag', 'beg tarik', 'luggage', 'bagasi', 'suitcase', 'duffel',
    'travel',
  ],
  'stationery-office': [
    'sticky note', 'desk organizer', 'buku nota', 'alat tulis', 'stationery',
    'whiteboard', 'stapler', 'calculator', 'kalkulator', 'highlighter', 'marker',
    'notebook', 'planner', 'diary', 'pencil', 'pensil', 'pen', 'lanyard', 'office',
    'pejabat',
  ],
  'books-media': [
    'buku rujukan', 'buku cerita', 'al-quran', 'textbook', 'storybook', 'dictionary',
    'kamus', 'novel', 'comic', 'komik', 'manga', 'quran', 'magazine', 'majalah',
    'book', 'books', 'buku',
  ],
  'watches-jewelry': [
    'jam tangan', 'watch strap', 'tali jam', 'smartwatch', 'smart watch', 'g-shock',
    'casio', 'seiko', 'bracelet', 'gelang', 'necklace', 'rantai', 'earring', 'subang',
    'brooch', 'kerongsang', 'jewelry', 'jewellery', 'watch', 'watches', 'cincin', 'ring',
  ],
  'bags-wallets': [
    'sling bag', 'crossbody bag', 'tote bag', 'laptop bag', 'school bag', 'beg sekolah',
    'beg galas', 'beg tangan', 'card holder', 'waist bag', 'backpack', 'handbag',
    'wallet', 'dompet', 'purse', 'clutch', 'pouch', 'bag', 'beg',
  ],
  'shoes-footwear': [
    'running shoes', 'kasut sukan', 'school shoes', 'kasut sekolah', 'shoes', 'shoe',
    'kasut', 'sneakers', 'sandal', 'sandals', 'slipper', 'selipar', 'crocs', 'heels',
    'boots', 'loafers', 'footwear', 'insole',
  ],
  'outdoor-camping': [
    'sleeping bag', 'camping chair', 'kerusi camping', 'portable stove', 'cooler box',
    'camping', 'khemah', 'tent', 'hiking', 'trekking', 'flashlight', 'lampu suluh',
    'headlamp', 'lantern', 'picnic', 'hammock', 'fishing', 'pancing', 'outdoor',
  ],
  'tools-hardware': [
    'cordless drill', 'glue gun', 'measuring tape', 'laser level', 'extension cord',
    'tool box', 'toolkit', 'screwdriver', 'wrench', 'spanar', 'hammer', 'tukul',
    'pliers', 'soldering', 'padlock', 'mangga', 'drill', 'hardware', 'ladder', 'tangga',
  ],
  'gifts-festive': [
    'gift box', 'gift set', 'sampul duit', 'doorgift', 'greeting card', 'wrapping paper',
    'hamper', 'bouquet', 'hadiah', 'gift', 'raya', 'aidilfitri', 'cny', 'deepavali',
    'christmas', 'souvenir', 'cenderahati',
  ],
  tech: [
    'flash drive', 'pendrive', 'memory card', 'sd card', 'hdmi', 'converter', 'adapter',
    'rechargeable', 'wireless', 'bluetooth', 'elektronik', 'electronics', 'gadget',
    'digital', 'smart', 'usb', 'tech',
  ],
};

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countTermMatches(haystack, term) {
  if (!haystack || !term) return 0;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(term)}(?:$|[^a-z0-9])`, 'i');
  return re.test(haystack) ? 1 : 0;
}

export function inferCategorySlug({
  title = '',
  description = '',
  sourceCategory = '',
  categories = [],
  fallback = 'tech',
} = {}) {
  const titleText = String(title || '').toLowerCase();
  const sourceText = String(sourceCategory || '').toLowerCase();
  const descText = String(description || '').toLowerCase();

  if (!titleText && !sourceText && !descText) return fallback;

  const allowedSlugs =
    Array.isArray(categories) && categories.length > 0
      ? new Set(categories.map((c) => c.slug).filter((slug) => slug && slug !== 'all'))
      : null;

  let bestSlug = fallback;
  let bestScore = 0;

  for (const [slug, terms] of Object.entries(CATEGORY_INFERENCE_TERMS)) {
    if (allowedSlugs && !allowedSlugs.has(slug)) continue;
    let score = 0;

    for (const term of terms) {
      const isPhrase = term.includes(' ') || term.includes('-');
      const baseWeight = isPhrase ? 7 : 4;
      const specBonus = slug === 'tech' ? 0.55 : 1;

      if (titleText && countTermMatches(titleText, term)) {
        score += baseWeight * 2.2 * specBonus;
      }
      if (sourceText && countTermMatches(sourceText, term)) {
        score += baseWeight * 1.8 * specBonus;
      }
      if (descText && countTermMatches(descText, term)) {
        score += baseWeight * 0.7 * specBonus;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestSlug = slug;
    }
  }

  return bestScore > 0 ? bestSlug : fallback;
}
