import { getProductStockStatus, type StockStatus } from './stock';

export type { StockStatus };

export interface Product {
  slug: string;
  name: string;
  subtitle: string;
  category: 'espresso' | 'filter' | 'decaf' | 'seasonal' | 'gear';
  status: 'active' | 'coming_soon' | 'inquiry';
  stockStatus: StockStatus;
  badge: string;
  origin: string;
  region: string;
  producer?: string;
  process: string;
  elevation: string;
  varietal: string;
  certifications?: string;
  harvest?: string;
  roastLevel: number; // 1 (Light) to 5 (Dark), 0 for gear
  roastLabel: string;
  bagWeight: string;
  priceCents: number; // 340g one-time price in CAD cents
  price1kgCents: number; // 1kg one-time price in CAD cents
  subscriptionDiscountPct: number; // e.g. 10% off on 340g subscriptions
  tastingNotes: string[];
  description: string;
  roasterNote: string;
  brewRecommendation: string;
  accentColor: string;
  bagCode: string;
  image: string;
  secondaryImage?: string;
}

export interface BrewGuide {
  id: string;
  name: string;
  tagline: string;
  grind: string;
  ratio: string;
  ratioNumeric: number; // water parts per 1 part coffee
  defaultCoffeeGrams: number;
  waterTemp: string;
  brewTime: string;
  bestRoastSlug: string;
  steps: string[];
  proTip: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface CoffeeBundle {
  slug: string;
  name: string;
  subtitle: string;
  badge: string;
  bagCount: number;
  bagWeight: string;
  priceCents: number;
  regularPriceCents: number;
  freeShippingQualified: boolean;
  includedSlugs: string[];
  includedNames: string[];
  description: string;
  accentColor: string;
}

export const en = {
  locale: 'en-CA',
  currency: 'CAD',
  brand: {
    name: 'BurrFect',
    tagline: 'Specialty Coffee, Precision Roasted',
    shortDesc:
      'Small-batch single-origin specialty coffee roasted in Canada, rested to peak aroma, with free shipping on orders over $100.',
    copyright: '© 2026 BurrFect Coffee Roasters. Designed by Patrick Eid. All Rights Reserved.',
    location: 'Roasted in Canada',
    email: 'hello@burrfect.ca',
  },
  nav: {
    home: 'Home',
    shop: 'Shop Coffee',
    subscribe: 'Subscriptions',
    brewGuides: 'Brew Guides',
    about: 'Our Story',
    account: 'Account',
    signIn: 'Sign In',
    cart: 'Bag',
    wholesale: 'Wholesale & Cafes',
  },
  hero: {
    announcementPrefix: 'FREE ETOBICOKE PICKUP ($0)',
    announcementMid: 'Free Canadian Shipping over $100 · Save',
    announcementSuffix: 'on Monthly 340g Subscriptions',
    eyebrow: 'SMALL-BATCH SINGLE ORIGIN ROASTED IN CANADA | BURRFECT.CA',
    title: 'From Farmers to Your Cup, Precision in Every Roast.',
    subtitle:
      'Small-batch single-origin coffees roasted to order, rested through their optimal degassing window, with free shipping across Canada on orders over $100.',
    primaryCta: 'Shop Signature Roasts',
    secondaryCta: 'Build a 340g Subscription',
    trustPills: [
      'Free Shipping on Orders Over $100',
      'Roasted in Small Batches',
      'Save 10% on Monthly 340g Plans',
    ],
  },
  home: {
    featuredEyebrow: 'Roasted to Order · 340g Bags',
    featuredTitle: 'Current Single-Origin Roasts',
    featuredSubtitle:
      'Ten traceable single-origin green coffee lots currently in the roastery — roasted fresh to order in small batches.',
    viewAllShop: 'View All 10 Roasts',
    subBannerEyebrow: 'Monthly 340g Coffee Club',
    subBannerTitle: 'Never Run Low on Peak-Freshness Beans.',
    subBannerBody:
      'Lock in 10% savings on a flexible 340g subscription (plus free shipping whenever your order exceeds $100). Choose whole bean or custom ground for your brewer, and pause or adjust anytime from your account dashboard.',
    subBannerCta: 'Customize Your Subscription',
    subBannerBullets: [
      'Save 10% on every 340g bag',
      'Monthly, bi-weekly, or weekly cadence',
      'Pause, resume, or swap roasts anytime',
    ],
    originEyebrow: 'Traceable Single-Origin Sourcing',
    originTitle: 'Small-Batch Single-Origin Harvests',
    originBody:
      'Every lot starts with ripe hand-picked cherries from dedicated smallholder farms and cooperatives. We source rotating seasonal green coffees, roast in small batches in Canada, and seal each bag at peak freshness.',
    craftEyebrow: 'The BurrFect Philosophy',
    craftTitle: 'Precision Grinding Meets Small-Batch Roasting',
    craftBody:
      'Our name is rooted in flat-burr extraction science: uniform particle size unlocks clarity, sweetness, and balanced crema. Whether you pull morning espresso or brew a slow V60 pour-over, we profile every roast for clean, repeatable extraction.',
    craftCta: 'Explore 6 Brew Guides',
    storyCta: 'Read Our Story',
    certifications: [
      {
        code: 'Small-Batch',
        issuer: 'Roasted in Canada',
        detail: 'Every single-origin lot is profiled and roasted fresh to order in small batches for clarity and sweetness.',
      },
      {
        code: 'Single Origin',
        issuer: 'Traceable Micro-Lots',
        detail: 'Rotating seasonal harvests sourced from named farms, families, and women-led cooperatives.',
      },
      {
        code: 'Peak Freshness',
        issuer: 'Optimal Degassing',
        detail: 'Rested through its ideal degassing window and sealed in one-way valve bags right before dispatch.',
      },
      {
        code: 'Free Shipping',
        issuer: 'Orders Over $100',
        detail: 'Shipped across Canada — free on orders exceeding $100 ($9.95 flat rate below).',
      },
    ],
    newsletterTitle: 'First Access to Seasonal Micro-Lots',
    newsletterSubtitle:
      'Join the roast list to hear first when our next limited seasonal micro-lots land in the roastery.',
    newsletterPlaceholder: 'you@example.com',
    newsletterCta: 'Join Roast List',
  },
  shop: {
    eyebrow: 'Small-Batch Roastery Store',
    title: 'Shop Specialty Coffee',
    subtitle:
      'Every 340g bag is roasted fresh to order. Subscribe monthly to save 10% automatically, and enjoy free Canadian shipping on orders over $100.',
    filters: {
      all: 'All Items',
      espresso: 'Espresso & Medium',
      filter: 'Filter & Light-Med',
      seasonal: 'Seasonal',
      gear: 'Gear',
    },
    badges: {
      comingSoon: 'Seasonal / Coming Soon',
      inStock: 'Roasted to Order',
      inquiry: 'Equipment Inquiry',
      saveSub: 'Save 10% Monthly',
    },
    stockLabels: {
      in_stock: 'In Stock',
      low_stock: 'Stock Running Low',
      out_of_stock: 'Sold Out',
    },
    bundlesSection: {
      eyebrow: 'Save More · Unlock Free Shipping',
      title: 'Curated Tasting Bundles',
      subtitle:
        'Explore multiple single-origin harvests in one order — 340g per bag, whole bean or freshly ground to order. Our 5-Bag Discovery Box automatically unlocks $0.00 Free Canadian Shipping.',
      addBundleCta: 'Add Bundle to Bag',
      freeShippingBadge: 'Unlocks Free Canadian Shipping',
      includedLabel: 'Included 340g Roasts',
      grindLabel: 'Grind for All Bags',
      savePrefix: 'Save',
      regPrefix: 'Reg.',
      viewBundlesCta: 'Explore Tasting Bundles',
    },
    actions: {
      viewDetails: 'Select Grind & Buy',
      quickAdd: 'Add 340g Bag',
      soldOut: 'Sold Out',
      joinWaitlist: 'Join Waitlist',
      notifyMe: 'Notify When Harvest Drops',
      inquireGear: 'Request Equipment Catalog',
      addToBag: 'Add to Bag',
      startMonthlySub: 'Subscribe Monthly (Save 10%)',
      backToShop: 'Back to All Coffee',
    },
    options: {
      bagSizeLabel: 'Bag Size',
      grindLabel: 'Grind Preference',
      purchaseTypeLabel: 'Purchase Type',
      oneTime: 'One-Time Purchase',
      subscribeMonthly: 'Monthly 340g Subscription (Save 10%)',
      frequencyLabel: 'Delivery Cadence',
      quantityLabel: 'Quantity',
    },
    grinds: [
      { id: 'whole-bean', label: 'Whole Bean (Recommended)' },
      { id: 'espresso', label: 'Espresso (Fine)' },
      { id: 'pourover', label: 'Pour-Over / V60 (Medium-Fine)' },
      { id: 'drip', label: 'Drip / Auto-Brewer (Medium)' },
      { id: 'french-press', label: 'French Press / Cold Brew (Coarse)' },
    ],
    frequencies: [
      { id: 'monthly', label: 'Every Month (Recommended)', short: 'Monthly' },
      { id: 'biweekly', label: 'Every 2 Weeks', short: 'Bi-Weekly' },
      { id: 'weekly', label: 'Every Week', short: 'Weekly' },
    ],
    bagSizes: [
      { id: '340g', label: '340g (12 oz) Standard Bag' },
      { id: '1kg', label: '1 kg (2.2 lb) Roaster Bag' },
    ],
  },
  subscribe: {
    eyebrow: 'Flexible Recurring Roasts',
    title: 'Build Your 340g Coffee Subscription',
    subtitle:
      'Pick your favorite single-origin roast, dial in your grind and cadence, and save 10% automatically (with free Canadian shipping on orders exceeding $100). Manage, pause, or cancel anytime in your Account Dashboard.',
    step1: '1. Choose Your 340g Roast',
    step2: '2. Grind & Bags per Delivery',
    step3: '3. Delivery Schedule',
    summaryTitle: 'Your Subscription Summary',
    ctaAddCart: 'Add Subscription to Bag',
    ctaInstantDemo: 'Start Subscription Now',
    freeShippingNote: 'Free shipping on orders over $100 ($9.95 flat rate below) · Pause or cancel anytime',
    signInHint: 'Sign in or create an account at checkout to track deliveries & spending in your dashboard.',
  },
  brewGuides: {
    eyebrow: 'Dial In Your Extraction',
    title: 'Six Core Brew Guides',
    subtitle:
      'Great beans deserve precise brewing. Use our live coffee-to-water calculator and step-by-step recipes to unlock sweetness and clarity.',
    calcTitle: 'Interactive Brew Ratio Calculator',
    calcMethodLabel: 'Brew Method',
    calcCoffeeLabel: 'Coffee Dose (grams)',
    calcWaterLabel: 'Target Water',
    calcYieldLabel: 'Approx. Yield',
    calcGrindLabel: 'Recommended Grind',
    calcTempLabel: 'Water Temp',
    calcTimeLabel: 'Total Time',
  },
  about: {
    eyebrow: 'Our Story & Standards',
    title: 'The Pursuit of Excellence',
    subtitle:
      'At BurrFect, precision grinding and small-batch roasting go hand in hand. Every roast is profiled for vibrancy, sweetness, and repeatability.',
    storyHeading: 'Why We Roast',
    storyParagraphs: [
      'BurrFect began with a simple obsession: the finest green coffees lose their magic without disciplined roasting, proper degassing, and uniform burr extraction.',
      'We source traceable seasonal single-origin lots, roast in tightly monitored small batches, rest each roast through its optimal degassing window, and ship immediately across Canada (free on orders over $100) so every bag opens at peak aroma.',
      'Whether you are dialing in your morning V60 at home or running a high-volume espresso program, our goal is the same — guaranteed elaborate aromas where farmers, roasters, and coffee drinkers all win.',
    ],
    burrHeading: 'Built Around the Burr',
    burrBody:
      'Our overlapping flat-burr emblem celebrates the precision machined steel discs at the heart of every specialty grinder. Consistent grind distribution means balanced extraction, sweeter cups, and zero guesswork.',
    faqHeading: 'Frequently Asked Questions',
  },
  account: {
    eyebrow: 'Member Roastery Portal',
    title: 'Your BurrFect Account',
    guestSubtitle:
      'Sign in or create an account to manage active monthly 340g subscriptions, review past orders, and track your cumulative coffee spending.',
    signInTab: 'Sign In',
    registerTab: 'Create Account',
    signOutBtn: 'Sign Out',
    stats: {
      cumulativeSpend: 'Cumulative Spending',
      activeMonthlySubs: 'Active Monthly 340g Subs',
      totalOrders: 'Completed Orders',
      totalBags: '340g Bags Roasted',
    },
    subsSectionTitle: 'Active Monthly 340g Subscriptions',
    subsEmpty: 'You have no subscriptions yet. Start a 340g plan to save 10% (plus free shipping on orders over $100).',
    ordersSectionTitle: 'Past Order History',
    ordersEmpty: 'No orders placed yet. Browse our signature roasts to place your first order.',
    subActions: {
      pause: 'Pause',
      resume: 'Resume',
      cancel: 'Cancel',
    },
  },
  wholesale: {
    eyebrow: 'Cafes · Restaurants · Offices',
    title: 'Wholesale & Cafe Partner Program',
    subtitle:
      'Opening a new cafe or upgrading an established coffee bar? We partner with businesses across Canada on 2lb & 5lb wholesale bags, custom roast profiling, barista training, and flat-burr grinder support.',
    benefits: [
      '2lb & 5lb wholesale bags roasted weekly to your bar schedule',
      'Dedicated partner pricing with volume tier savings',
      'Espresso profiling, barista dial-in training & workflow consulting',
      'Flat-burr grinder sourcing, burr alignment & equipment maintenance guidance',
    ],
    formTitle: 'Request a Wholesale Sample Kit',
    submitCta: 'Send Partner Inquiry',
  },
  cart: {
    title: 'Your Coffee Bag',
    emptyTitle: 'Your bag is empty',
    emptyBody: 'Explore our fresh-roasted 340g single-origin coffees or build a monthly subscription.',
    browseCta: 'Shop Coffee',
    subtotal: 'Subtotal',
    shipping: 'Delivery',
    shippingFree: 'FREE',
    total: 'Total (CAD)',
    checkoutCta: 'Place Order',
    checkoutDemoNote:
      'Small-batch roasted to order in Canada · Secure checkout via Stripe or Interac e-Transfer.',
    remove: 'Remove',
    guestEmailLabel: 'Email for Order Receipt',
    guestNameLabel: 'Full Name',
    shippingAddressLabel: 'Delivery Address',
  },
  footer: {
    shopHeading: 'Shop & Plans',
    learnHeading: 'Craft & Support',
    partnersHeading: 'Business & Account',
    wholesaleNote: 'Running a cafe or office? Ask about our Partner Program.',
  },
  products: [
    {
      slug: 'honduras-el-izote',
      name: 'Honduras — El Izote',
      subtitle: 'Washed Single Origin · Smooth chocolate, caramel & balanced body',
      category: 'espresso',
      status: 'active',
      stockStatus: getProductStockStatus('honduras-el-izote'),
      badge: 'Espresso & Drip · Medium',
      origin: 'Honduras',
      region: 'El Izote, Lempira',
      process: 'Washed',
      elevation: '1,300–1,500 m',
      varietal: 'Pacas & Catuai',
      roastLevel: 3,
      roastLabel: 'Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5600,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Chocolate', 'Caramel', 'Balanced Acidity'],
      description:
        'Produced by Anastacio Benitez at Farm El Izote in San Sebastián, Lempira. Cleanly washed for classic milk-chocolate depth, warm caramel sweetness, and a round, balanced acidity that shines as daily espresso or drip.',
      roasterNote:
        'Developed evenly through medium roast for syrupy crema and zero bitterness. Rest 5–7 days post-roast for peak espresso sweetness.',
      brewRecommendation: '18g in → 36g out in 28 seconds at 93°C, or 1:15 drip.',
      accentColor: '#6F4E37',
      bagCode: 'HN-01',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'ethiopia-yirgacheffe-aricha',
      name: 'Ethiopia — Yirgacheffe Aricha',
      subtitle: 'Grade 1 Natural · Jammy berry sweetness & cocoa finish',
      category: 'filter',
      status: 'active',
      stockStatus: getProductStockStatus('ethiopia-yirgacheffe-aricha'),
      badge: 'Filter · Natural · Light-Med',
      origin: 'Ethiopia',
      region: 'Yirgacheffe, Aricha',
      producer: 'Aricha Wubanchi Washing Station',
      process: 'Natural',
      elevation: '2,223 m',
      varietal: '74110 & 74112',
      roastLevel: 2,
      roastLabel: 'Light-Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 6200,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Blueberry', 'Raspberry', 'Dark Chocolate'],
      description:
        'High-altitude Grade 1 Natural lot grown above 2,200 meters in the Gediyo zone and dried whole-cherry at the Aricha Wubanchi station. Bursting with ripe blueberry, raspberry, and pomegranate aromatics anchored by a velvety dark-chocolate finish.',
      roasterNote:
        'Light-medium development preserves bright berry aromatics and natural fruit sweetness. Exceptional on flat-burr grinders for V60 and modern espresso.',
      brewRecommendation: '1:16 ratio (20g coffee to 320ml water at 93°C), 2:45 brew time.',
      accentColor: '#008B8B',
      bagCode: 'ET-02',
      image: '/images/Back_2.jpg',
    },
    {
      slug: 'mexico-chiapas-nantic',
      name: 'Mexico — Chiapas Nantic RFA',
      subtitle: '385 Indigenous Women Producers · Rainforest Alliance · Clean fruit & brown sugar',
      category: 'espresso',
      status: 'active',
      stockStatus: getProductStockStatus('mexico-chiapas-nantic'),
      badge: 'Women Producers · Medium',
      origin: 'Mexico',
      region: 'Sabanas, Chiapas',
      producer: '385 Indigenous Women Producers (Sierra & La Frailesca)',
      process: 'Washed',
      elevation: '1,200 m',
      varietal: 'Typica, Bourbon, Caturra, Catuai, Sarchimor, Marsellesa',
      certifications: 'Rainforest Alliance',
      harvest: '2025/2026',
      roastLevel: 3,
      roastLabel: 'Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5900,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Dried Fruit', 'Pomegranate', 'Brown Sugar'],
      description:
        'Brings together 385 Indigenous women producers across the Sierra and La Frailesca regions of Chiapas. "Nantic" means "our mother" in Mayan Tzeltal, honoring women as keepers of cultural knowledge and multi-generational coffee heritage. Rainforest Alliance certified and washed for crisp clarity with notes of dried fruit, bright pomegranate, and comforting brown sugar sweetness.',
      roasterNote:
        'A remarkably versatile crowd-pleaser — medium-roast profiling brings out brown sugar body while keeping vibrant citrus and pomegranate sparkle intact.',
      brewRecommendation: 'Equally balanced across French Press (1:15), drip, and milk-based espresso.',
      accentColor: '#9E532E',
      bagCode: 'MX-03',
      image: '/images/Back_3.jpg',
    },
    {
      slug: 'honduras-la-familia-madrid',
      name: 'Honduras — La Familia Madrid',
      subtitle: 'Finca La Peña, Santa Bárbara · Silky honey, panela & vanilla',
      category: 'filter',
      status: 'active',
      stockStatus: getProductStockStatus('honduras-la-familia-madrid'),
      badge: 'Filter · Light-Medium',
      origin: 'Honduras',
      region: 'Santa Bárbara',
      producer: 'The Madrid Family — Finca La Peña',
      process: 'Washed',
      elevation: '1,600 m',
      varietal: 'Pacas & Parainema',
      harvest: '2025/2026',
      roastLevel: 2,
      roastLabel: 'Light-Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5600,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Honey', 'Panela', 'Vanilla'],
      description:
        'Grown by the Madrid family at Finca La Peña on the slopes of Santa Bárbara, Honduras. This washed Pacas & Parainema lot delivers delicate wildflower honey sweetness, rich cane-sugar panela, and a creamy vanilla finish.',
      roasterNote:
        'Gentle light-medium profile highlights the elegance of Parainema and Pacas without masking its sweet honey finish. Gorgeous in Chemex and AeroPress.',
      brewRecommendation: '1:16 ratio (30g to 480ml in Chemex) or 15g to 225ml in AeroPress.',
      accentColor: '#B87D3B',
      bagCode: 'HN-04',
      image: '/images/Back_2.jpg',
    },
    {
      slug: 'peru-cajamarca-fto',
      name: 'Peru — Cajamarca FTO',
      subtitle: 'Montegrande Co-op · Nutty cocoa, buttery body & soft caramel',
      category: 'espresso',
      status: 'active',
      stockStatus: getProductStockStatus('peru-cajamarca-fto'),
      badge: 'Espresso & Moka · Medium',
      origin: 'Peru',
      region: 'Cajamarca',
      producer: 'Montegrande Agricultural Producers Association',
      process: 'Washed',
      elevation: '1,800 m',
      varietal: 'Blend · Grade 1 · SHG (Strictly High Grown)',
      certifications: 'Fairtrade, Organic',
      roastLevel: 3,
      roastLabel: 'Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5800,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Cocoa', 'Caramel', 'Butter'],
      description:
        'Sourced from Fairtrade and Organic certified smallholder farmers in the highland mountains of Cajamarca. Grown at 1,800 meters in rich soils and diverse microclimates, slow-maturing cherries develop bright clarity and a comforting, cocoa-rich cup while reinvesting directly into the Montegrande community.',
      roasterNote:
        'Nutty, cocoa-forward with a buttery mouthfeel, soft caramel sweetness, medium acidity, and a clean, smooth finish. Ideal for espresso and Moka pot.',
      brewRecommendation: '18g in → 36g out in 27–30 seconds for espresso, or classic stovetop Moka pot.',
      accentColor: '#6F4E37',
      bagCode: 'PE-05',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'ethiopia-yirgacheffe-edido',
      name: 'Ethiopia — Yirgacheffe Edido',
      subtitle: 'Washed (Raised Beds) · Bright strawberry, peach & orange blossom',
      category: 'filter',
      status: 'active',
      stockStatus: getProductStockStatus('ethiopia-yirgacheffe-edido'),
      badge: 'Filter & Pour-Over · Light',
      origin: 'Ethiopia',
      region: 'Edido, Yirgacheffe',
      producer: 'Ken Bon (Aisha & Danya)',
      process: 'Washed (Raised Beds)',
      elevation: '2,000 m',
      varietal: 'Ethiopian Heirloom · Grade 2',
      roastLevel: 1,
      roastLabel: 'Light Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 6000,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Strawberry', 'Peach', 'Orange Blossom'],
      description:
        'Led by mother-daughter powerhouse Aisha and Danya at Ken Bon, partnering with smallholder farmers across 250+ hectares in Edido, Yirgacheffe. Dried on raised beds at 2,000 meters, the washed process locks in floral clarity so every layered fruit note shines.',
      roasterNote:
        'Bright notes of strawberry, peach, honeydew melon, guava, and orange blossom carried by a creamy body, bright citrus acidity, and a delicate, lingering finish. Best for V60 pour-over, filter, and AeroPress.',
      brewRecommendation: '1:16 V60 pour-over (18g to 290ml at 94°C) or crisp inverted AeroPress.',
      accentColor: '#008B8B',
      bagCode: 'ET-06',
      image: '/images/Back_2.jpg',
    },
    {
      slug: 'guatemala-huehuetenango-fto',
      name: 'Guatemala — Huehuetenango FTO',
      subtitle: 'Asobagri Co-op · Rich chocolate, dried fruit & barley sugar',
      category: 'filter',
      status: 'active',
      stockStatus: getProductStockStatus('guatemala-huehuetenango-fto'),
      badge: 'Filter & Espresso · Light-Med',
      origin: 'Guatemala',
      region: 'Huehuetenango',
      producer: 'Asobagri (Asociación Barillense de Agricultores)',
      process: 'Washed',
      elevation: '1,150–1,650 m',
      varietal: 'Caturra, Catimor, Villalobos, Bourbon, Typica',
      certifications: 'Fairtrade, Organic',
      harvest: '2025/2026',
      roastLevel: 2,
      roastLabel: 'Light-Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5800,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Chocolate', 'Dried Fruit', 'Barley Sugar'],
      description:
        'Grown in the non-volcanic mountains of Huehuetenango where warm Mexican air meets cool mountain currents from the Sierra de los Cuchumatanes. Founded in 1999, the Asobagri cooperative unites hundreds of families across 87 communities—many led by women and young producers—cultivating shade-grown lots in fertile clay-loam soils.',
      roasterNote:
        'Balanced medium development brings out deep chocolate, sweet dried fruit, and nostalgic barley sugar sweetness that performs effortlessly across both filter and espresso.',
      brewRecommendation: '1:15.5 drip or pour-over, or 18g → 38g espresso at 93°C.',
      accentColor: '#9E532E',
      bagCode: 'GT-07',
      image: '/images/Back_3.jpg',
    },
    {
      slug: 'guatemala-antigua',
      name: 'Guatemala — Antigua',
      subtitle: 'Finca La Esperanza · SHB EP · Chocolate, golden honey & chamomile',
      category: 'filter',
      status: 'active',
      stockStatus: getProductStockStatus('guatemala-antigua'),
      badge: 'Filter & Espresso · Light-Med',
      origin: 'Guatemala',
      region: 'Antigua',
      producer: 'Finca La Esperanza',
      process: 'Washed',
      elevation: '1,500–1,700 m',
      varietal: 'Caturra, Bourbon, Pache, Typica · SHB EP',
      harvest: '2025/2026',
      roastLevel: 2,
      roastLabel: 'Light-Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5800,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Chocolate', 'Honey', 'Chamomile'],
      description:
        'Cultivated at Finca La Esperanza between 1,500 and 1,700 meters in Guatemala\'s volcanic Antigua valley. Slow-matured Strictly Hard Bean (SHB) cherries from classic Caturra, Bourbon, Pache, and Typica trees deliver crisp structure, silky honey sweetness, and a delicate floral finish.',
      roasterNote:
        'Rich chocolate and warm caramel sweetness balanced by floral chamomile and golden honey notes. Clean, structured, and sweet in both filter brewers and straight espresso.',
      brewRecommendation: '1:16 Kalita Wave or Chemex at 93°C, or balanced 1:2 espresso.',
      accentColor: '#B87D3B',
      bagCode: 'GT-08',
      image: '/images/Back_2.jpg',
    },
    {
      slug: 'colombia-huila-supremo',
      name: 'Colombia — Huila Supremo',
      subtitle: 'Garzón & Timaná · Supremo SC 17/18 · Red berries, citrus & chocolate',
      category: 'espresso',
      status: 'active',
      stockStatus: getProductStockStatus('colombia-huila-supremo'),
      badge: 'Filter & Espresso · Med-Dark',
      origin: 'Colombia',
      region: 'Garzón & Timaná, Huila',
      producer: 'A. Laumayer y Compañía',
      process: 'Washed',
      elevation: '1,500–1,800 m',
      varietal: 'Castillo, Caturra · Supremo SC 17/18',
      harvest: '2025/2026',
      roastLevel: 4,
      roastLabel: 'Medium-Dark Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5800,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Red Berries', 'Citrus', 'Chocolate'],
      description:
        'Sourced from smallholder farms across the high-altitude municipalities of Garzón and Timaná in Huila, Colombia. Graded Supremo 17/18 for large, uniform bean size, this washed Castillo and Caturra lot roasts evenly for vibrant fruit clarity and chocolate depth.',
      roasterNote:
        'Bright citrus acidity and juicy red berry sweetness grounded by a smooth milk-to-dark chocolate finish. A classic Colombian crowd-pleaser for filter and espresso alike.',
      brewRecommendation: '1:16 V60 or batch drip at 93°C, or syrupy 18g → 38g espresso.',
      accentColor: '#9E532E',
      bagCode: 'CO-09',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'brazil-cerrado',
      name: 'Brazil — Cerrado',
      subtitle: 'Pulped Natural (Honey) · Topázio MG 1190 · Velvety chocolate & caramel',
      category: 'espresso',
      status: 'active',
      stockStatus: getProductStockStatus('brazil-cerrado'),
      badge: 'Espresso & Milk · Med-Dark',
      origin: 'Brazil',
      region: 'Cerrado Mineiro',
      producer: 'Smallholder Growers (Cerrado)',
      process: 'Pulped Natural (Honey)',
      elevation: '1,000 m',
      varietal: 'Topázio MG 1190 · Super Fine Cup 17/18',
      harvest: '2026/2027',
      roastLevel: 4,
      roastLabel: 'Medium-Dark Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5600,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Milk Chocolate', 'Caramel', 'Toasted Nuts'],
      description:
        'A single-varietal Topázio lot harvested from smallholder farms across Brazil\'s Cerrado plateau. Processed using the pulped natural (semi-washed) method to retain natural fruit sugars, resulting in a velvety, chocolate-forward cup with dense crema.',
      roasterNote:
        'Velvety medium body with rich roasted nuts, creamy milk chocolate, and soft caramel sweetness—low acidity and ideal for espresso or flat whites.',
      brewRecommendation: '18.5g in → 36g out in 27–30 seconds at 92°C; shines in cortados and flat whites.',
      accentColor: '#6F4E37',
      bagCode: 'BR-10',
      image: '/images/Back_3.jpg',
    },
    {
      slug: 'kenya-nyeri-seasonal',
      name: 'Next Seasonal Micro-Lot',
      subtitle: 'Upcoming Harvest Slot · Rotating limited micro-lot',
      category: 'seasonal',
      status: 'coming_soon',
      stockStatus: getProductStockStatus('kenya-nyeri-seasonal'),
      badge: 'Seasonal / Coming Soon',
      origin: 'Kenya',
      region: 'Nyeri County (Next Lot)',
      process: 'Double Washed',
      elevation: '1,850 m',
      varietal: 'SL28 & SL34',
      roastLevel: 1,
      roastLabel: 'Light Roast',
      bagWeight: '340g',
      priceCents: 0,
      price1kgCents: 0,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Blackcurrant', 'Ruby Grapefruit', 'Cane Sugar'],
      description:
        'Reserved slot for our next rotating limited-edition micro-lot release. Join the waitlist below to get first access when the next fresh harvest hits the roaster.',
      roasterNote:
        'Each seasonal micro-lot is cupped and released in strictly limited small batches as fresh green harvests arrive. Join the waitlist below to hear first when it drops.',
      brewRecommendation: 'Best brewed on V60, Chemex, or crisp iced pour-over.',
      accentColor: '#7A3548',
      bagCode: 'SL-S1',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'flat-burr-grinder-gear',
      name: 'Precision Flat-Burr Grinders & Bar Gear',
      subtitle: 'Machined Steel Burrs · Home & Commercial Equipment',
      category: 'gear',
      status: 'inquiry',
      stockStatus: getProductStockStatus('flat-burr-grinder-gear'),
      badge: 'Gear & Equipment',
      origin: 'Equipment Program',
      region: 'Home & Commercial',
      process: '64mm – 83mm Machined Steel',
      elevation: 'Precision Alignment',
      varietal: 'Flat & Conical Burrs',
      roastLevel: 0,
      roastLabel: 'Equipment Showcase',
      bagWeight: 'Custom Spec',
      priceCents: 0,
      price1kgCents: 0,
      subscriptionDiscountPct: 0,
      tastingNotes: ['Uniform Particle Size', 'Burr Alignment', 'Bar Support'],
      description:
        'Uniform grind geometry is half the cup. We advise on and source precision flat-burr and conical grinders, replacement machined burrs, and pour-over bar tools for serious home setups and commercial cafes.',
      roasterNote:
        'Tell us your daily volume and brew style through our inquiry form and we will recommend a matched grinder and burr set.',
      brewRecommendation: 'Pairs with every BurrFect single-origin roast.',
      accentColor: '#2B2623',
      bagCode: 'BF-GR',
      image: '/images/Compak+K10+Burrs.jpg',
      secondaryImage: '/images/C0004M135.jpg',
    },
  ] as Product[],
  bundles: [
    {
      slug: 'bundle-roasters-tasting-flight',
      name: "3-Bag Roaster's Tasting Flight",
      subtitle: 'Light Floral · Balanced Honey · Velvety Chocolate',
      badge: '3 × 340g Flight',
      bagCount: 3,
      bagWeight: '3 × 340g (1.02 kg)',
      priceCents: 6200,
      regularPriceCents: 6600,
      freeShippingQualified: false,
      includedSlugs: ['ethiopia-yirgacheffe-edido', 'guatemala-antigua', 'brazil-cerrado'],
      includedNames: ['Ethiopia — Yirgacheffe Edido', 'Guatemala — Antigua', 'Brazil — Cerrado'],
      description:
        'A guided tour across three distinct terroirs and roast profiles — from floral washed Ethiopian heirloom to volcanic Antigua honey and velvety Brazilian pulped natural.',
      accentColor: '#1E7F74',
    },
    {
      slug: 'bundle-espresso-milk-trio',
      name: '3-Bag Espresso & Milk Trio',
      subtitle: 'Rich Crema · Cocoa Depth · Caramel Sweetness',
      badge: '3 × 340g Espresso Pack',
      bagCount: 3,
      bagWeight: '3 × 340g (1.02 kg)',
      priceCents: 6200,
      regularPriceCents: 6600,
      freeShippingQualified: false,
      includedSlugs: ['brazil-cerrado', 'peru-cajamarca-fto', 'honduras-el-izote'],
      includedNames: ['Brazil — Cerrado', 'Peru — Cajamarca FTO', 'Honduras — El Izote'],
      description:
        'Dialed for home espresso bars, Moka pots, and flat whites. Three chocolate- and caramel-forward medium roasts built for syrupy extraction and zero bitterness.',
      accentColor: '#9E532E',
    },
    {
      slug: 'bundle-discovery-box-5',
      name: '5-Bag Free-Shipping Discovery Box',
      subtitle: 'Five Traceable Latin American Single Origins · Ships Free',
      badge: 'Best Value · 5 × 340g',
      bagCount: 5,
      bagWeight: '5 × 340g (1.70 kg)',
      priceCents: 10200,
      regularPriceCents: 11000,
      freeShippingQualified: true,
      includedSlugs: [
        'peru-cajamarca-fto',
        'colombia-huila-supremo',
        'honduras-el-izote',
        'mexico-chiapas-nantic',
        'guatemala-huehuetenango-fto',
      ],
      includedNames: [
        'Peru — Cajamarca FTO',
        'Colombia — Huila Supremo',
        'Honduras — El Izote',
        'Mexico — Chiapas Nantic RFA',
        'Guatemala — Huehuetenango FTO',
      ],
      description:
        'Stock the pantry or share with the office while saving $8.00 and automatically unlocking $0.00 Free Canadian Shipping across five standout single-origin roasts.',
      accentColor: '#008B8B',
    },
  ] as CoffeeBundle[],
  brewGuidesList: [
    {
      id: 'espresso',
      name: 'Espresso',
      tagline: 'Syrupy, concentrated & balanced crema',
      grind: 'Fine (powder-like, slight grit)',
      ratio: '1 : 2',
      ratioNumeric: 2,
      defaultCoffeeGrams: 18,
      waterTemp: '93°C (200°F)',
      brewTime: '27 – 30 sec',
      bestRoastSlug: 'honduras-el-izote',
      steps: [
        'Preheat your portafilter and cup, then wipe the basket completely dry.',
        'Dose 18g of freshly ground coffee, distribute evenly, and tamp level with firm, consistent pressure.',
        'Lock in and start extraction immediately — aim for 36g liquid yield in 27 to 30 seconds.',
        'Adjust grind finer if the shot runs fast and sour; coarsen slightly if it drips slowly and tastes bitter.',
      ],
      proTip: 'Rest fresh espresso roasts 5–7 days after roast date so CO₂ degasses evenly for stable crema.',
    },
    {
      id: 'v60',
      name: 'Pour-Over (V60)',
      tagline: 'Crisp berry clarity & sweet aromatics',
      grind: 'Medium-Fine (table salt)',
      ratio: '1 : 16',
      ratioNumeric: 16,
      defaultCoffeeGrams: 20,
      waterTemp: '93°C (200°F)',
      brewTime: '2:35 – 2:55',
      bestRoastSlug: 'ethiopia-yirgacheffe-aricha',
      steps: [
        'Rinse the paper filter thoroughly with hot water to remove paper taste and warm the dripper.',
        'Add 20g medium-fine coffee, level the bed, and pour 50g water for a 35-second bloom.',
        'Pour in slow concentric circles up to 200g by 1:15, then finish pouring to 320g by 1:50.',
        'Give the dripper a gentle swirl so the drawdown finishes flat around 2:45.',
      ],
      proTip: 'Flat-burr grinders excel on V60 — fewer fines let Ethiopia Yirgacheffe Aricha blueberry notes pop cleanly.',
    },
    {
      id: 'chemex',
      name: 'Chemex',
      tagline: 'Ultra-clean body for sharing',
      grind: 'Medium-Coarse (sea salt)',
      ratio: '1 : 16',
      ratioNumeric: 16,
      defaultCoffeeGrams: 30,
      waterTemp: '94°C (201°F)',
      brewTime: '3:45 – 4:15',
      bestRoastSlug: 'honduras-la-familia-madrid',
      steps: [
        'Place the thick bonded filter with the triple-folded side facing the spout and rinse well.',
        'Add 30g medium-coarse coffee and bloom with 60g water for 45 seconds.',
        'Pour steadily in controlled pulses up to 480g total water, keeping the slurry level consistent.',
        'Remove the filter as soon as the drip slows and swirl the carafe to aerate.',
      ],
      proTip: 'Because Chemex filters are thicker, grind one notch coarser than V60 to prevent stalling.',
    },
    {
      id: 'french-press',
      name: 'French Press',
      tagline: 'Full-bodied, rich & comforting',
      grind: 'Coarse (breadcrumbs)',
      ratio: '1 : 15',
      ratioNumeric: 15,
      defaultCoffeeGrams: 30,
      waterTemp: '93°C (200°F)',
      brewTime: '4:00 + 3:00 settle',
      bestRoastSlug: 'mexico-chiapas-nantic',
      steps: [
        'Add 30g coarsely ground coffee to a pre-warmed French press.',
        'Pour 450g hot water evenly to saturate all grounds and steep undisturbed for 4 minutes.',
        'Gently break the crust on top with a spoon, skim off surface foam, and wait 2–3 minutes for fines to sink.',
        'Lower the plunger just to the surface (don’t crush the bottom bed) and pour slowly.',
      ],
      proTip: 'Decanting immediately into cups or a server stops over-extraction and keeps every cup clean.',
    },
    {
      id: 'aeropress',
      name: 'AeroPress',
      tagline: 'Versatile, travel-ready & punchy',
      grind: 'Medium-Fine',
      ratio: '1 : 15',
      ratioNumeric: 15,
      defaultCoffeeGrams: 15,
      waterTemp: '92°C (198°F)',
      brewTime: '1:45 total',
      bestRoastSlug: 'honduras-la-familia-madrid',
      steps: [
        'Place a rinsed paper filter in the cap and assemble standard over a sturdy mug.',
        'Add 15g coffee, pour 225g water quickly, and stir gently 3 times.',
        'Insert the plunger 1cm into the chamber to create a vacuum seal and steep until 1:15.',
        'Press slowly and steadily for 30 seconds, stopping right when you hear the first hiss.',
      ],
      proTip: 'Try our Honduras La Familia Madrid in the AeroPress for silky honey and vanilla sweetness.',
    },
    {
      id: 'cold-brew',
      name: 'Cold Brew',
      tagline: 'Velvety, low-acid & chocolatey concentrate',
      grind: 'Extra-Coarse',
      ratio: '1 : 8',
      ratioNumeric: 8,
      defaultCoffeeGrams: 80,
      waterTemp: 'Cold / Filtered',
      brewTime: '14 – 16 hours',
      bestRoastSlug: 'honduras-el-izote',
      steps: [
        'Combine 80g extra-coarse coffee with 640ml cold filtered water in a glass jar or pitcher.',
        'Stir gently so every ground is wet, cover, and steep in the refrigerator for 14 to 16 hours.',
        'Strain first through a fine mesh sieve, then through a rinsed paper filter for crystal clarity.',
        'Serve 1:1 over ice with cold water or oat/dairy milk — keeps fresh refrigerated up to 7 days.',
      ],
      proTip: 'Honduras El Izote makes a smooth, rich chocolate-caramel cold brew concentrate.',
    },
  ] as BrewGuide[],
  faqs: [
    {
      question: 'When does my coffee roast and ship?',
      answer:
        'We roast in small batches every week, rest your beans through their ideal degassing window, and ship across Canada. Shipping is free on orders exceeding $100 CAD and $9.95 flat rate on orders $100 and under.',
    },
    {
      question: 'How does the monthly 340g subscription work?',
      answer:
        'Choose your favorite 340g roast, grind preference, and cadence (monthly, bi-weekly, or weekly) to automatically save 10% on every bag, with free shipping whenever your order exceeds $100. You can pause, resume, or cancel anytime directly from your Account Dashboard.',
    },
    {
      question: 'Should I order whole bean or ground coffee?',
      answer:
        'We always recommend whole bean paired with a flat-burr grinder for maximum aromatics. If you do not have a grinder yet, we freshly grind to order for espresso, V60 pour-over, drip, or French press right before sealing.',
    },
    {
      question: 'How are BurrFect coffees sourced?',
      answer:
        'We roast rotating small-batch single-origin lots in Canada from traceable farms, family estates, and cooperatives. Any lot-specific certification (such as Rainforest Alliance on our Mexico Chiapas Nantic RFA lot) is listed directly on that coffee’s page.',
    },
    {
      question: 'Do you supply cafes, restaurants, and offices?',
      answer:
        'Absolutely. Visit our Wholesale & Cafes page (linked in the footer) to request a sample kit, 2lb/5lb wholesale pricing, barista training, or flat-burr grinder guidance.',
    },
  ] as FaqItem[],
};

export type Dictionary = typeof en;
