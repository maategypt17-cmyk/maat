import type { Product } from '@/types/maat';

export const FIRST_EDITION_PRODUCTS: Product[] = [
  {
    id: 'edition-siwa-limestone-vessel',
    slug: 'siwa-limestone-vessel',
    featuredRank: 1,
    category: 'Vessels',
    room: {
      ar: 'غرفة المعيشة',
      en: 'Living Room',
    },
    materialGroup: 'Limestone',
    material: {
      ar: 'حجر جيري سيوي طبيعي منحوت يدوياً',
      en: 'Hand-carved raw Egyptian Siwa limestone',
    },
    dimensions: {
      ar: 'ارتفاع 25 × قطر 16 سم',
      en: 'H 25 × D 16 cm',
    },
    title: {
      ar: 'إناء حجر سيوة المعماري',
      en: 'Siwa Limestone Vessel',
    },
    description: {
      ar: 'إناء معماري منحوت من كتلة حجر جيري سيوي صلد غير مدهون، بسطح مسامي دافئ وأضلاع متدرجة تلتقط الضوء الطبيعي طوال اليوم.',
      en: 'An architectural vessel hand-carved from a solid block of unsealed Siwa limestone, carrying an honest porous mineral grain and faceted silhouette.',
    },
    boxContents: {
      ar: 'إناء حجر سيوة، شهادة الخامة والأبعاد المرقمة، بطاقة العناية بالحجر الطبيعي',
      en: 'Siwa limestone vessel, numbered material dossier, natural stone care card',
    },
    story: {
      ar: 'يُستخرج الحجر من محاجر الواحة الغربية في مصر ويُشذّب يدوياً دون أي طلاءات صناعية ليحتفظ بملمسه الطبيعي وعمقه المعماري على طاولات المدخل وغرف المعيشة.',
      en: 'Quarried in Egypt’s western oasis and hand-dressed without synthetic sealers so the natural sediment remains tactile on living room tables and plinths.',
    },
    care: {
      ar: 'يُمسح بقطعة قماش جافة ناعمة، ويُحفظ بعيداً عن الأحماض والمنظفات الكيميائية. مناسب للأغصان الجافة أو العرض المعماري المجرد.',
      en: 'Dust with a soft dry cloth and avoid acidic cleaners. Intended for dried botanicals or sculptural display.',
    },
    origin: 'Siwa Oasis, Egypt',
    weightGrams: 3400,
    priceEgp: 3600,
    images: [
      '/edition/siwa-limestone-vessel-1.jpg',
      '/edition/siwa-limestone-vessel-2.jpg',
      '/edition/siwa-limestone-vessel-3.jpg',
      '/edition/siwa-limestone-vessel-4.jpg',
      '/images/atelier-plinth.jpg',
    ],
    variants: [
      {
        id: 'siwa-std-cream',
        labelAr: 'رملي دافئ — الارتفاع القياسي (25 سم)',
        labelEn: 'Warm Sand — Standard (25 cm)',
        size: 'H 25 cm',
        color: 'Warm Sand',
        stock: 6,
        sku: 'MAAT-E1-01-STD',
      },
      {
        id: 'siwa-tall-cream',
        labelAr: 'رملي دافئ — مرتفع (30 سم)',
        labelEn: 'Warm Sand — Tall (30 cm)',
        size: 'H 30 cm',
        color: 'Warm Sand',
        stock: 4,
        sku: 'MAAT-E1-01-TALL',
      },
      {
        id: 'siwa-std-bone',
        labelAr: 'عظمي فاتح — الارتفاع القياسي (25 سم)',
        labelEn: 'Bone Limestone — Standard (25 cm)',
        size: 'H 25 cm',
        color: 'Bone',
        stock: 3,
        sku: 'MAAT-E1-01-BONE',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
  },
  {
    id: 'edition-luxor-alabaster-lamp',
    slug: 'luxor-alabaster-lamp',
    featuredRank: 2,
    category: 'Lighting',
    room: {
      ar: 'غرفة النوم',
      en: 'Bedroom',
    },
    materialGroup: 'Alabaster',
    material: {
      ar: 'ألباستر مصري معرّق بالعسل مع قاعدة نحاس أصفر مصقول',
      en: 'Honey-veined Egyptian alabaster with brushed brass collar',
    },
    dimensions: {
      ar: 'ارتفاع 28 × قطر 14 سم',
      en: 'H 28 × D 14 cm',
    },
    title: {
      ar: 'مصباح ألباستر الأقصر',
      en: 'Luxor Alabaster Table Lamp',
    },
    description: {
      ar: 'أسطوانة متكاملة من ألباستر الأقصر الشفاف المخرط، تنساب عبر عروقها إضاءة دافئة هادئة على طاولات السرير الجانبية وزوايا القراءة.',
      en: 'A single-piece turned cylinder of translucent Luxor alabaster resting on a weighted brass collar, diffusing warm amber light across quiet rooms.',
    },
    boxContents: {
      ar: 'جسم المصباح الألباستر، لمبة LED دافئة 2700K، سلك قماشي بمفتاح تشغيل وكتيّب العناية',
      en: 'Turned alabaster body, warm 2700K LED bulb, braided fabric cord with switch, care card',
    },
    story: {
      ar: 'تُنحت كل أسطوانة في ورش البر الغربي بالأقصر من عرق حجري واحد، فلا تتشابه خطوط العسل والعروق الضوئية بين قطعتين.',
      en: 'Turned by artisans on the West Bank of Luxor from single stone billets, giving every lamp its own mineral veining when lit.',
    },
    care: {
      ar: 'يُنظّف السطح بقطعة قطنية جافة مع فصل الكهرباء أولاً. يُستخدم مع لمبات LED باردة بقدرة لا تتجاوز 9 واط.',
      en: 'Unplug before wiping with a dry cotton cloth. Use only low-heat LED bulbs up to 9W.',
    },
    origin: 'Luxor, Egypt',
    weightGrams: 4100,
    priceEgp: 7800,
    images: [
      '/edition/luxor-alabaster-lamp-1.jpg',
      '/edition/luxor-alabaster-lamp-2.jpg',
      '/edition/luxor-alabaster-lamp-3.jpg',
      '/edition/luxor-alabaster-lamp-4.jpg',
      '/images/atelier-plinth.jpg',
    ],
    variants: [
      {
        id: 'alabaster-honey-28',
        labelAr: 'عسلي معرّق — ارتفاع 28 سم',
        labelEn: 'Honey Veined — 28 cm',
        size: 'H 28 cm',
        color: 'Honey Alabaster',
        stock: 4,
        sku: 'MAAT-E1-02-HONEY',
      },
      {
        id: 'alabaster-ivory-28',
        labelAr: 'عاجي هادئ — ارتفاع 28 سم',
        labelEn: 'Ivory Alabaster — 28 cm',
        size: 'H 28 cm',
        color: 'Ivory',
        stock: 3,
        sku: 'MAAT-E1-02-IVORY',
      },
      {
        id: 'alabaster-honey-34',
        labelAr: 'عسلي معرّق — ارتفاع 34 سم',
        labelEn: 'Honey Veined — 34 cm',
        size: 'H 34 cm',
        color: 'Honey Alabaster',
        stock: 2,
        sku: 'MAAT-E1-02-TALL',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:05:00.000Z',
    updatedAt: '2026-12-18T09:05:00.000Z',
  },
  {
    id: 'edition-cairo-brass-tray',
    slug: 'cairo-brass-tray',
    featuredRank: 3,
    category: 'Tableware',
    room: {
      ar: 'طاولة الطعام',
      en: 'Dining Table',
    },
    materialGroup: 'Brass',
    material: {
      ar: 'نحاس أصفر مصري ثقيل مطروق يدوياً دون طلاء لامع',
      en: 'Heavy-gauge hand-forged unlacquered Egyptian brass',
    },
    dimensions: {
      ar: '42 × 28 × 2.5 سم',
      en: '42 × 28 × 2.5 cm',
    },
    title: {
      ar: 'صينية نحاس القاهرة المطروق',
      en: 'Cairo Hand-Forged Brass Tray',
    },
    description: {
      ar: 'صينية مستطيلة بحافة ناعمة من النحاس الأصفر المطروق، يزداد عمق لونها المعدني وتعتيقها الطبيعي مع الاستخدام اليومي على طاولة القهوة أو الطعام.',
      en: 'A rectangular tray forged from heavy brass sheet with a gently raised rim, left unlacquered so its patina deepens steadily with daily use.',
    },
    boxContents: {
      ar: 'صينية النحاس المطروق، حقيبة قماشية للحفظ، كتيّب العناية بالنحاس الخام',
      en: 'Forged brass tray, cotton dust bag, raw brass care guide',
    },
    story: {
      ar: 'مطروقة بمطرقة الصائغ في القاهرة القديمة دون طلاء كيميائي عازل، لتعكس أثر اليد المصرية الأصيلة في كل نقرة متزنة.',
      en: 'Hammered in historic Cairo workshops without synthetic lacquer, bearing subtle anvil marks across the bed and softly rolled corners.',
    },
    care: {
      ar: 'تُمسح بقماش قطني جاف أو مبلل قليلاً ثم تُجفف فوراً. يُستخدم الليمون والملح فقط إذا رُغب في استعادة البريق الأول.',
      en: 'Wipe with a lightly dampened cloth and dry immediately. Use a drop of lemon and fine salt only if a brighter surface is desired.',
    },
    origin: 'Historic Cairo, Egypt',
    weightGrams: 1850,
    priceEgp: 4400,
    images: [
      '/edition/cairo-brass-tray-1.jpg',
      '/edition/cairo-brass-tray-2.jpg',
      '/edition/cairo-brass-tray-3.jpg',
      '/edition/cairo-brass-tray-4.jpg',
      '/images/sand-study.jpg',
    ],
    variants: [
      {
        id: 'brass-tray-aged-42',
        labelAr: 'نحاس معتّق — 42 × 28 سم',
        labelEn: 'Aged Patina — 42 × 28 cm',
        size: '42 × 28 cm',
        color: 'Aged Brass',
        stock: 7,
        sku: 'MAAT-E1-03-AGED',
      },
      {
        id: 'brass-tray-brushed-42',
        labelAr: 'نحاس مطفأ — 42 × 28 سم',
        labelEn: 'Brushed Brass — 42 × 28 cm',
        size: '42 × 28 cm',
        color: 'Brushed Brass',
        stock: 5,
        sku: 'MAAT-E1-03-BRUSH',
      },
      {
        id: 'brass-tray-aged-32',
        labelAr: 'نحاس معتّق — 32 × 22 سم',
        labelEn: 'Aged Patina — 32 × 22 cm',
        size: '32 × 22 cm',
        color: 'Aged Brass',
        stock: 6,
        sku: 'MAAT-E1-03-SM',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:10:00.000Z',
    updatedAt: '2026-12-18T09:10:00.000Z',
  },
  {
    id: 'edition-akhmim-linen-throw',
    slug: 'akhmim-linen-throw',
    featuredRank: 4,
    category: 'Textiles',
    room: {
      ar: 'غرفة المعيشة',
      en: 'Living Room',
    },
    materialGroup: 'Linen',
    material: {
      ar: 'كتان مصري طبيعي ثقيل الوزن منسوج على النول اليدوي',
      en: 'Heavyweight unbleached Egyptian flax linen woven on a handloom',
    },
    dimensions: {
      ar: '150 × 210 سم',
      en: '150 × 210 cm',
    },
    title: {
      ar: 'غطاء كتان أخميم المنسوج',
      en: 'Akhmim Loomed Linen Throw',
    },
    description: {
      ar: 'شال ومنسوج منزلي ثقيل من خيوط الكتان المصري غير المبيّض، بحواف مهدّبة معقودة يدوياً يلائم الأرائك وأسرّة الكتان طوال الفصول.',
      en: 'A generous heavyweight throw loomed from unbleached Egyptian flax yarn with hand-knotted selvedge fringe, softening effortlessly with every wash.',
    },
    boxContents: {
      ar: 'غطاء كتان أخميم (150 × 210 سم)، كيس كتان للحفظ، تعليمات الغسيل الطبيعي',
      en: 'Akhmim linen throw (150 × 210 cm), linen storage pouch, gentle wash instructions',
    },
    story: {
      ar: 'تُنسج الخيوط على أنوال أخميم الخشبية في صعيد مصر بوزن 360 جرام للمتر المربع لتمنح ملمساً بارزاً وتنفّساً طبيعياً.',
      en: 'Woven on traditional timber looms in Akhmim, Upper Egypt at 360 gsm for architectural drape and breathable year-round warmth.',
    },
    care: {
      ar: 'غسيل لطيف بماء بارد مع منظف معتدل، ويُجفف مفروداً في الظل دون مجفف حراري.',
      en: 'Machine wash cold on a gentle cycle with mild detergent; dry flat in shade without tumble heat.',
    },
    origin: 'Akhmim, Sohag, Egypt',
    weightGrams: 1120,
    priceEgp: 4200,
    images: [
      '/edition/akhmim-linen-throw-1.jpg',
      '/edition/akhmim-linen-throw-2.jpg',
      '/edition/akhmim-linen-throw-3.jpg',
      '/edition/akhmim-linen-throw-4.jpg',
      '/images/sand-study.jpg',
    ],
    variants: [
      {
        id: 'linen-oatmeal-150',
        labelAr: 'شوفاني خام — 150 × 210 سم',
        labelEn: 'Raw Oatmeal — 150 × 210 cm',
        size: '150 × 210 cm',
        color: 'Raw Oatmeal',
        stock: 8,
        sku: 'MAAT-E1-04-OAT',
      },
      {
        id: 'linen-sand-150',
        labelAr: 'رملي ناعم — 150 × 210 سم',
        labelEn: 'Warm Sand — 150 × 210 cm',
        size: '150 × 210 cm',
        color: 'Warm Sand',
        stock: 5,
        sku: 'MAAT-E1-04-SAND',
      },
      {
        id: 'linen-charcoal-150',
        labelAr: 'فحمي باهت — 150 × 210 سم',
        labelEn: 'Washed Charcoal — 150 × 210 cm',
        size: '150 × 210 cm',
        color: 'Charcoal',
        stock: 4,
        sku: 'MAAT-E1-04-CHAR',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:15:00.000Z',
    updatedAt: '2026-12-18T09:15:00.000Z',
  },
  {
    id: 'edition-fayoum-stoneware-bowl',
    slug: 'fayoum-stoneware-bowl',
    featuredRank: 5,
    category: 'Ceramics',
    room: {
      ar: 'طاولة الطعام',
      en: 'Dining Table',
    },
    materialGroup: 'Stoneware',
    material: {
      ar: 'خزف حجري مصري مشوي على حرارة عالية بطلاء معدني مطفأ',
      en: 'High-fired stoneware clay with iron-speckled satin glaze',
    },
    dimensions: {
      ar: 'قطر 24 × ارتفاع 10 سم',
      en: 'D 24 × H 10 cm',
    },
    title: {
      ar: 'وعاء خزف الفيوم العميق',
      en: 'Fayoum Wheel-Thrown Bowl',
    },
    description: {
      ar: 'وعاء عميق مشكّل على الدولاب من طين الفيوم الغني بالحديد، بسطح خارجي خشن الملمس وحافة داخلية مزججة بنقاط معدنية هادئة.',
      en: 'A generous centrepiece bowl wheel-thrown from iron-rich Fayoum clay, leaving the lower exterior unglazed while sealing the interior in satin speckled glaze.',
    },
    boxContents: {
      ar: 'وعاء خزف الفيوم، تغليف حماية من الكرتون المبطن، بطاقة الورش والمقاسات',
      en: 'Fayoum stoneware bowl, cushioned archival packaging, workshop provenance note',
    },
    story: {
      ar: 'يُشوى في أفران الغاز على 1240 درجة مئوية في ورشة تونس بالفيوم، ليجمع بين صلابة الخزف الحجري ودفء الطين النيلي.',
      en: 'Reduction-fired to 1240°C in Tunis Village, Fayoum, balancing everyday kitchen durability with natural earthy mineral speckles.',
    },
    care: {
      ar: 'آمن للاستخدام مع الأطعمة والماء الدافئ. يُغسل يدوياً بماء وصابون لطيف دون منقعات كاشطة.',
      en: 'Food-safe interior glaze. Hand wash in warm soapy water; avoid thermal shock from freezer to oven.',
    },
    origin: 'Tunis Village, Fayoum, Egypt',
    weightGrams: 1380,
    priceEgp: 2200,
    images: [
      '/edition/fayoum-stoneware-bowl-1.jpg',
      '/edition/fayoum-stoneware-bowl-2.jpg',
      '/edition/fayoum-stoneware-bowl-3.jpg',
      '/edition/fayoum-stoneware-bowl-4.jpg',
      '/images/sand-study.jpg',
    ],
    variants: [
      {
        id: 'bowl-clay-24',
        labelAr: 'طين رملي منقط — قطر 24 سم',
        labelEn: 'Speckled Clay — 24 cm',
        size: 'D 24 cm',
        color: 'Speckled Clay',
        stock: 9,
        sku: 'MAAT-E1-05-CLAY',
      },
      {
        id: 'bowl-cream-24',
        labelAr: 'عاجي معدني — قطر 24 سم',
        labelEn: 'Mineral Cream — 24 cm',
        size: 'D 24 cm',
        color: 'Mineral Cream',
        stock: 6,
        sku: 'MAAT-E1-05-CRM',
      },
      {
        id: 'bowl-clay-28',
        labelAr: 'طين رملي منقط — قطر 28 سم',
        labelEn: 'Speckled Clay — 28 cm',
        size: 'D 28 cm',
        color: 'Speckled Clay',
        stock: 4,
        sku: 'MAAT-E1-05-LRG',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:20:00.000Z',
    updatedAt: '2026-12-18T09:20:00.000Z',
  },
  {
    id: 'edition-honed-travertine-dish',
    slug: 'honed-travertine-dish',
    featuredRank: 6,
    category: 'Entryway',
    room: {
      ar: 'المدخل',
      en: 'Entryway',
    },
    materialGroup: 'Travertine',
    material: {
      ar: 'حجر ترافرتين طبيعي مصقول بحواف مشذبة يدوياً',
      en: 'Honed natural travertine with hand-chiselled edges',
    },
    dimensions: {
      ar: '30 × 18 × 3.5 سم',
      en: '30 × 18 × 3.5 cm',
    },
    title: {
      ar: 'طبق ترافرتين للمدخل',
      en: 'Honed Travertine Entryway Dish',
    },
    description: {
      ar: 'قطعة مكتبية ومدخلية ثقيلة منحوتة من حجر الترافرتين بحوض داخلي ناعم لجمع المفاتيح والنظارات والمقتنيات اليومية بهدوء.',
      en: 'A substantial console valet carved from solid travertine with a honed recessed basin for keys, eyewear, and daily objects at the threshold.',
    },
    boxContents: {
      ar: 'طبق الترافرتين المصقول، بطانة سفلية لحماية الأخشاب والرخام، بطاقة العناية',
      en: 'Honed travertine dish, recessed felt base pads to protect wood consoles, care note',
    },
    story: {
      ar: 'يُحتفظ بالمسام الطبيعية على الأطراف الخارجية بينما يُصقل التجويف الداخلي يدوياً لملمس حريري مريح عند وضع اليد.',
      en: 'The perimeter preserves raw quarry pores while the centre dish is honed matte smooth for daily tactile contact.',
    },
    care: {
      ar: 'يُمسح بفوطة مبللة بالماء الصافي فقط دون مبيّضات. مزوّد ببطانة لبدية أسفل القاعدة لحماية الأسطح الخشبية.',
      en: 'Clean with plain water and a soft cloth; avoid harsh solvents. Fitted with subtle base pads for timber surfaces.',
    },
    origin: 'Minya & Cairo, Egypt',
    weightGrams: 2650,
    priceEgp: 2950,
    images: [
      '/edition/honed-travertine-dish-1.jpg',
      '/edition/honed-travertine-dish-2.jpg',
      '/edition/honed-travertine-dish-3.jpg',
      '/edition/honed-travertine-dish-4.jpg',
      '/images/atelier-plinth.jpg',
    ],
    variants: [
      {
        id: 'trav-sand-30',
        labelAr: 'ترافرتين عاجي — 30 × 18 سم',
        labelEn: 'Ivory Travertine — 30 × 18 cm',
        size: '30 × 18 cm',
        color: 'Ivory Travertine',
        stock: 7,
        sku: 'MAAT-E1-06-IVORY',
      },
      {
        id: 'trav-walnut-30',
        labelAr: 'عروق جوزية — 30 × 18 سم',
        labelEn: 'Walnut Vein — 30 × 18 cm',
        size: '30 × 18 cm',
        color: 'Walnut Vein',
        stock: 5,
        sku: 'MAAT-E1-06-WLNT',
      },
      {
        id: 'trav-sand-24',
        labelAr: 'ترافرتين عاجي — 24 × 15 سم',
        labelEn: 'Ivory Travertine — 24 × 15 cm',
        size: '24 × 15 cm',
        color: 'Ivory Travertine',
        stock: 6,
        sku: 'MAAT-E1-06-SM',
      },
    ],
    deliveryMinDays: 2,
    deliveryMaxDays: 4,
    offerId: 'first-edition',
    status: 'live',
    createdAt: '2026-12-01T09:25:00.000Z',
    updatedAt: '2026-12-18T09:25:00.000Z',
  },
];

const FIRST_EDITION_BY_SLUG = new Map(
  FIRST_EDITION_PRODUCTS.map((p) => [p.slug, p]),
);

export function mergeWithFirstEdition(firestoreLiveProducts: Product[]): Product[] {
  const bySlug = new Map<string, Product>();

  for (const curated of FIRST_EDITION_PRODUCTS) {
    bySlug.set(curated.slug, curated);
  }

  for (const docItem of firestoreLiveProducts) {
    const fallback = FIRST_EDITION_BY_SLUG.get(docItem.slug);
    bySlug.set(docItem.slug, {
      ...fallback,
      ...docItem,
      room: docItem.room?.ar ? docItem.room : fallback?.room,
      materialGroup: docItem.materialGroup || fallback?.materialGroup,
      material:
        docItem.material?.ar || docItem.material?.en
          ? docItem.material
          : fallback?.material,
      dimensions:
        docItem.dimensions?.ar || docItem.dimensions?.en
          ? docItem.dimensions
          : fallback?.dimensions,
    });
  }

  return Array.from(bySlug.values()).sort(
    (a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999),
  );
}

export function resolveFirstEditionBySlug(slug: string): Product | null {
  return FIRST_EDITION_BY_SLUG.get(slug) ?? null;
}
