export interface Product {
  slug: string;
  name: string;
  subtitle: string;
  category: 'espresso' | 'filter' | 'decaf' | 'seasonal' | 'gear';
  status: 'active' | 'coming_soon' | 'inquiry';
  badge: string;
  origin: string;
  region: string;
  process: string;
  elevation: string;
  varietal: string;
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
      'Four traceable single-origin green coffee lots currently in the roastery — roasted fresh to order in small batches.',
    viewAllShop: 'View Full Catalog',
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
    actions: {
      viewDetails: 'Select Grind & Buy',
      quickAdd: 'Add 340g Bag',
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
    demoBannerTitle: 'Try the Pre-Seeded Demo Account',
    demoBannerBody:
      'Explore active monthly 340g subscriptions, past order history, and cumulative spending immediately with our demo member account.',
    demoFillBtn: 'Fill Demo Credentials',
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
    ordersEmpty: 'No orders placed yet. Browse our signature roasts to place a test order.',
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
      'Stripe-ready checkout: runs in instant demo order mode until STRIPE_SECRET_KEY is configured, saving orders & subscriptions directly to your SQLite account dashboard.',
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
      accentColor: '#9E532E',
      bagCode: 'HN-01',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'ethiopia-yirgacheffe-aricha',
      name: 'Ethiopia — Yirgacheffe Aricha',
      subtitle: 'Grade 1 Natural · Jammy berry sweetness & cocoa finish',
      category: 'filter',
      status: 'active',
      badge: 'Filter · Light-Medium',
      origin: 'Ethiopia',
      region: 'Yirgacheffe, Aricha',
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
      subtitle: 'Women Producers · Rainforest Alliance · Clean fruit & brown sugar',
      category: 'espresso',
      status: 'active',
      badge: 'Women Producers · RFA',
      origin: 'Mexico',
      region: 'Chiapas Nantic (RFA)',
      process: 'Washed',
      elevation: '1,200–1,800 m',
      varietal: 'Typica, Bourbon & Caturra',
      roastLevel: 3,
      roastLabel: 'Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5900,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Dried Fruit', 'Pomegranate', 'Brown Sugar'],
      description:
        'Sourced from a collective of women-led smallholder producers in Chiapas ("Nantic" means "our mother" in Mayan Tzeltal) and Rainforest Alliance certified. Washed for crisp clarity with notes of dried fruit, bright pomegranate, and comforting brown sugar sweetness.',
      roasterNote:
        'A remarkably versatile crowd-pleaser — medium-roast profiling brings out brown sugar body while keeping vibrant citrus and pomegranate sparkle intact.',
      brewRecommendation: 'Equally balanced across French Press (1:15), drip, and milk-based espresso.',
      accentColor: '#6F4E37',
      bagCode: 'MX-03',
      image: '/images/Back_3.jpg',
    },
    {
      slug: 'honduras-la-familia-madrid',
      name: 'Honduras — La Familia Madrid',
      subtitle: 'Finca La Peña, Santa Bárbara · Silky honey, panela & vanilla',
      category: 'filter',
      status: 'active',
      badge: 'Filter · Light-Medium',
      origin: 'Honduras',
      region: 'La Familia Madrid',
      process: 'Washed',
      elevation: '1,600 m',
      varietal: 'Pacas & Parainema',
      roastLevel: 2,
      roastLabel: 'Light-Medium Roast',
      bagWeight: '340g',
      priceCents: 2200,
      price1kgCents: 5600,
      subscriptionDiscountPct: 10,
      tastingNotes: ['Honey', 'Panela', 'Vanilla'],
      description:
        'Grown by the Madrid family at Finca La Peña on the slopes beneath Santa Bárbara National Park. This washed Pacas & Parainema lot delivers delicate wildflower honey sweetness, rich cane-sugar panela, and a creamy vanilla finish.',
      roasterNote:
        'Gentle light-medium profile highlights the elegance of Parainema and Pacas without masking its sweet honey finish. Gorgeous in Chemex and AeroPress.',
      brewRecommendation: '1:16 ratio (30g to 480ml in Chemex) or 15g to 225ml in AeroPress.',
      accentColor: '#B87D3B',
      bagCode: 'HN-04',
      image: '/images/Back_2.jpg',
    },
    {
      slug: 'kenya-nyeri-seasonal',
      name: 'Next Seasonal Micro-Lot',
      subtitle: 'Upcoming Harvest Slot · Rotating limited micro-lot',
      category: 'seasonal',
      status: 'coming_soon',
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
        'Seasonal placeholder slot — swap in your next green lot directly in src/i18n/en.ts when ready to release.',
      brewRecommendation: 'Best brewed on V60, Chemex, or crisp iced pour-over.',
      accentColor: '#8C3B4A',
      bagCode: 'SL-S1',
      image: '/images/Back_1.jpeg',
    },
    {
      slug: 'flat-burr-grinder-gear',
      name: 'Precision Flat-Burr Grinders & Bar Gear',
      subtitle: 'Machined Steel Burrs · Home & Commercial Equipment',
      category: 'gear',
      status: 'inquiry',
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
