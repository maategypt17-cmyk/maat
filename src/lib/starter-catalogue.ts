import type { Product } from '@/types/maat';

export const STARTER_CATALOGUE_DRAFTS: Array<Omit<Product, 'id'>> = [
  {
    slug: 'hand-thrown-stoneware-vessel',
    title: {
      ar: 'إناء خزفي مشكّل باليد',
      en: 'Hand-Thrown Stoneware Vessel',
    },
    description: {
      ar: 'إناء معماري مشكّل على دولاب الفخار من الطين الحجري المشوي بحرارة عالية وملمس غير لامع.',
      en: 'Wheel-thrown high-fired stoneware vessel finished with a quiet matte mineral surface.',
    },
    category: 'Vessels',
    priceEgp: 3400,
    images: ['/products/hand-thrown-stoneware-vessel.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'طين حجري مشوي طبيعي',
      en: 'High-fired natural stoneware',
    },
    dimensions: {
      ar: 'ارتفاع 25 سم · قطر 16 سم',
      en: 'H 25 cm · D 16 cm',
    },
    boxContents: {
      ar: 'الإناء الخزفي · بطاقة المنشأ والعناية · كيس حفظ من الكتان',
      en: 'Stoneware vessel · origin card · linen dust bag',
    },
    story: {
      ar: 'مشكّل يدوياً ببطء على الدولاب ليحمل أثر الصانع وبساطة النسبة، ومشوي في فرن بدرجة عالية لصلابة تدوم.',
      en: 'Thrown slowly on the potter’s wheel for balanced proportion and fired at high temperature for lasting density.',
    },
    care: {
      ar: 'يُغسل باليد بماء دافئ وصابون خفيف ويُترك ليجف تماماً.',
      en: 'Hand-wash with mild soap and warm water; air-dry completely.',
    },
    origin: 'Fayoum, Egypt',
    weightGrams: 1850,
    seo: {
      title: {
        ar: 'إناء خزفي مشكّل باليد | ماعت',
        en: 'Hand-Thrown Stoneware Vessel | MAAT',
      },
      description: {
        ar: 'إناء خزفي مشكّل على الدولاب اليدوي بتوصيل محدد من القاهرة.',
        en: 'Wheel-thrown stoneware vessel with verified Cairo dispatch.',
      },
    },
    offerId: 'starter-01',
    featuredRank: 1,
    status: 'draft',
    variants: [
      { id: 'sv-sm-sand', labelAr: 'صغير · رملي', labelEn: 'Small · Sand', size: 'Small', color: 'Sand', stock: 5, sku: 'MAAT-SV-S' },
      { id: 'sv-md-sand', labelAr: 'وسط · رملي', labelEn: 'Medium · Sand', size: 'Medium', color: 'Sand', stock: 6, sku: 'MAAT-SV-M' },
      { id: 'sv-md-ochre', labelAr: 'وسط · مغرة', labelEn: 'Medium · Ochre', size: 'Medium', color: 'Ochre', stock: 4, sku: 'MAAT-SV-O' },
    ],
  },
  {
    slug: 'linen-table-runner',
    title: {
      ar: 'مفرش طاولة من الكتان',
      en: 'Linen Table Runner',
    },
    description: {
      ar: 'مفرش طاولة طويل منسوج من خيوط الكتان الطبيعي غير المبيّض بحواف مخيطة بدقة.',
      en: 'Long table runner loomed from unbleached natural flax with mitred tailored corners.',
    },
    category: 'Textiles',
    priceEgp: 2100,
    images: ['/products/linen-table-runner.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: '100% كتان مصري طبيعي',
      en: '100% natural Egyptian linen',
    },
    dimensions: {
      ar: '240 × 45 سم',
      en: '240 × 45 cm',
    },
    boxContents: {
      ar: 'مفرش الطاولة · شريط ربط كتان · دليل الغسيل',
      en: 'Linen runner · linen ribbon tie · care card',
    },
    story: {
      ar: 'منسوج بوزن متماسك يستقر باستقامة على المائدة الخشبية أو الحجرية دون تجعد حاد.',
      en: 'Woven at an architectural weight that rests flat along wood or stone dining tables.',
    },
    care: {
      ar: 'يُغسل بماء بارد دورة لطيفة ويُكوى على البخار الخفيف وهو رطب.',
      en: 'Gentle cold wash; steam press lightly while damp.',
    },
    origin: 'Akhmim, Egypt',
    weightGrams: 520,
    seo: {
      title: {
        ar: 'مفرش طاولة من الكتان | ماعت',
        en: 'Linen Table Runner | MAAT',
      },
      description: {
        ar: 'مفرش طاولة من الكتان المصري غير المبيّض بمقاس 240×45 سم.',
        en: 'Unbleached Egyptian flax table runner tailored with mitred edges.',
      },
    },
    offerId: 'starter-02',
    featuredRank: 2,
    status: 'draft',
    variants: [
      { id: 'ltr-ecru-240', labelAr: 'خام طبيعي · 240 سم', labelEn: 'Raw Ecru · 240 cm', size: '240×45 cm', color: 'Ecru', stock: 7, sku: 'MAAT-LTR-240' },
      { id: 'ltr-sand-240', labelAr: 'رملي دافئ · 240 سم', labelEn: 'Warm Sand · 240 cm', size: '240×45 cm', color: 'Sand', stock: 5, sku: 'MAAT-LTR-SD' },
      { id: 'ltr-ecru-300', labelAr: 'خام طبيعي · 300 سم', labelEn: 'Raw Ecru · 300 cm', size: '300×45 cm', color: 'Ecru', stock: 3, sku: 'MAAT-LTR-300' },
    ],
  },
  {
    slug: 'brass-tray',
    title: {
      ar: 'صينية نحاس مطروق',
      en: 'Brass Tray',
    },
    description: {
      ar: 'صينية من النحاس الأصفر الصلب مطروقة يدوياً بحافة منخفضة متزنة للتقديم أو المكتب.',
      en: 'Solid unlacquered brass tray hand-formed with a low architectural rim.',
    },
    category: 'Tableware',
    priceEgp: 4600,
    images: ['/products/brass-tray.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'نحاس أصفر صلب غير مطلي',
      en: 'Solid unlacquered brass',
    },
    dimensions: {
      ar: '38 × 26 × 2.5 سم',
      en: '38 × 26 × 2.5 cm',
    },
    boxContents: {
      ar: 'الصينية النحاسية · قطعة عناية قطنية',
      en: 'Brass tray · cotton polishing cloth',
    },
    story: {
      ar: 'مشغولة في ورش القاهرة من لوح نحاس سميك يكتسب مع الاستخدام طبقة تأكسد طبيعية هادئة.',
      en: 'Formed from heavy-gauge sheet brass in Cairo to develop a natural patina over time.',
    },
    care: {
      ar: 'تُمسح وتُجفف فوراً بعد الغسل اليدوي لتجنب بقع الماء.',
      en: 'Hand-wash and dry promptly to prevent water spotting.',
    },
    origin: 'Historic Cairo, Egypt',
    weightGrams: 1420,
    seo: {
      title: {
        ar: 'صينية نحاس مطروق | ماعت',
        en: 'Brass Tray | MAAT',
      },
      description: {
        ar: 'صينية تقديم ومكتب من النحاس الأصفر الصلب المشغول يدوياً في القاهرة.',
        en: 'Solid hand-formed Cairo brass tray with low architectural rim.',
      },
    },
    offerId: 'starter-03',
    featuredRank: 3,
    status: 'draft',
    variants: [
      { id: 'bt-md-brass', labelAr: 'وسط · نحاس دافئ', labelEn: 'Medium · Warm Brass', size: '38×26 cm', color: 'Brass', stock: 6, sku: 'MAAT-BT-M' },
      { id: 'bt-lg-brass', labelAr: 'كبير · نحاس دافئ', labelEn: 'Large · Warm Brass', size: '46×30 cm', color: 'Brass', stock: 4, sku: 'MAAT-BT-L' },
      { id: 'bt-md-bronze', labelAr: 'وسط · برونز عتيق', labelEn: 'Medium · Aged Bronze', size: '38×26 cm', color: 'Bronze', stock: 3, sku: 'MAAT-BT-B' },
    ],
  },
  {
    slug: 'carved-alabaster-object',
    title: {
      ar: 'قطعة ألباستر منحوتة',
      en: 'Carved Alabaster Object',
    },
    description: {
      ar: 'كتلة نحتية من الألباستر المصري الشفاف مصقولة يدوياً لتستقر كقطعة محورية على الرف أو الطاولة.',
      en: 'Sculptural form hand-carved from translucent Egyptian alabaster with satin mineral polish.',
    },
    category: 'Objects',
    priceEgp: 8900,
    images: ['/products/carved-alabaster-object.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'حجر ألباستر مصري طبيعي',
      en: 'Natural Egyptian alabaster',
    },
    dimensions: {
      ar: 'ارتفاع 26 سم · قاعدة 14 × 14 سم',
      en: 'H 26 cm · Base 14 × 14 cm',
    },
    boxContents: {
      ar: 'القطعة المنحوتة · شهادة المصدر · صندوق حفظ مبطن',
      en: 'Carved object · origin card · padded archival box',
    },
    story: {
      ar: 'منحوتة من عرق ألباستر مختار من محاجر الصعيد يسمح بمرور الضوء الدافئ عبر طبقات الحجر.',
      en: 'Turned and carved from selected Upper Egypt alabaster veining that catches ambient daylight.',
    },
    care: {
      ar: 'تُنظف بقطعة قماش قطنية جافة فقط مع تجنب الماء والأحماض.',
      en: 'Dust with a dry cotton cloth only; keep away from water and acidic cleaners.',
    },
    origin: 'Luxor, Egypt',
    weightGrams: 3650,
    seo: {
      title: {
        ar: 'قطعة ألباستر منحوتة | ماعت',
        en: 'Carved Alabaster Object | MAAT',
      },
      description: {
        ar: 'قطعة ديكور منحوتة يدوياً من الألباستر المصري الطبيعي بعروق حجرية شفافة.',
        en: 'Hand-carved sculptural object in translucent Egyptian alabaster.',
      },
    },
    offerId: 'starter-04',
    featuredRank: 4,
    status: 'draft',
    variants: [
      { id: 'cao-ivory-std', labelAr: 'عاجي · قياسي', labelEn: 'Ivory · Standard', size: '26 cm', color: 'Ivory', stock: 3, sku: 'MAAT-CAO-IV' },
      { id: 'cao-honey-std', labelAr: 'عسلي · قياسي', labelEn: 'Honey · Standard', size: '26 cm', color: 'Honey', stock: 2, sku: 'MAAT-CAO-HN' },
      { id: 'cao-ivory-tall', labelAr: 'عاجي · مرتفع', labelEn: 'Ivory · Tall', size: '32 cm', color: 'Ivory', stock: 2, sku: 'MAAT-CAO-TL' },
    ],
  },
  {
    slug: 'hand-woven-basket',
    title: {
      ar: 'سلة خوص مجدولة يدوياً',
      en: 'Hand-Woven Basket',
    },
    description: {
      ar: 'سلة تخزين متماسكة مجدولة يدوياً من خوص النخيل الطبيعي بحافة مبرومة ومقابض متينة.',
      en: 'Structured storage basket hand-woven from cured palm reed with reinforced woven handles.',
    },
    category: 'Objects',
    priceEgp: 2400,
    images: ['/products/hand-woven-basket.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'خوص نخيل معالج طبيعي',
      en: 'Cured natural palm reed',
    },
    dimensions: {
      ar: 'قطر 36 سم · ارتفاع 30 سم',
      en: 'D 36 cm · H 30 cm',
    },
    boxContents: {
      ar: 'السلة المجدولة · بطاقة العناية بالخوص',
      en: 'Woven basket · care card',
    },
    story: {
      ar: 'مضفورة على قواعد خشبية في واحات الفيوم لتحمل الأغطية أو المجلات دون ترهل الجوانب.',
      en: 'Braided over wooden forms in Fayoum so its walls stay upright for throws or books.',
    },
    care: {
      ar: 'تُحفظ في مكان جاف وتُزال الأتربة بفرشاة ناعمة جافة.',
      en: 'Keep in a dry room and brush clean with a dry bristle brush.',
    },
    origin: 'Fayoum, Egypt',
    weightGrams: 980,
    seo: {
      title: {
        ar: 'سلة خوص مجدولة يدوياً | ماعت',
        en: 'Hand-Woven Basket | MAAT',
      },
      description: {
        ar: 'سلة تخزين متماسكة منسوجة يدوياً من خوص النخيل الطبيعي.',
        en: 'Hand-woven palm reed storage basket with reinforced handles.',
      },
    },
    offerId: 'starter-05',
    featuredRank: 5,
    status: 'draft',
    variants: [
      { id: 'hwb-md-nat', labelAr: 'وسط · طبيعي', labelEn: 'Medium · Natural', size: '36×30 cm', color: 'Natural', stock: 7, sku: 'MAAT-HWB-M' },
      { id: 'hwb-lg-nat', labelAr: 'كبير · طبيعي', labelEn: 'Large · Natural', size: '44×36 cm', color: 'Natural', stock: 4, sku: 'MAAT-HWB-L' },
      { id: 'hwb-md-smoked', labelAr: 'وسط · مدخّن', labelEn: 'Medium · Smoked', size: '36×30 cm', color: 'Umber', stock: 4, sku: 'MAAT-HWB-U' },
    ],
  },
  {
    slug: 'scented-candle-stone-vessel',
    title: {
      ar: 'شمعة معطرة في إناء حجري',
      en: 'Scented Candle in a Stone Vessel',
    },
    description: {
      ar: 'شمعة من شمع العسل والصويا برائحة خشب الأرز واللبان مصبوبة داخل وعاء حجري قابل لإعادة الاستخدام.',
      en: 'Cedarwood and frankincense beeswax-soy blend poured into a reusable carved stone vessel.',
    },
    category: 'Objects',
    priceEgp: 2800,
    images: ['/products/scented-candle-stone-vessel.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'وعاء حجر جيري · شمع عسل طبيعي · فتيل قطن',
      en: 'Limestone vessel · beeswax blend · cotton wick',
    },
    dimensions: {
      ar: 'قطر 10 سم · ارتفاع 11 سم · 320 جم شمع',
      en: 'D 10 cm · H 11 cm · 320 g wax',
    },
    boxContents: {
      ar: 'الشمعة في الإناء الحجري · غطاء حجري مطابق',
      en: 'Candle in stone vessel · fitted stone lid',
    },
    story: {
      ar: 'يحتفظ الإناء الحجري المنحوت بحرارته ببطء، وبعد انتهاء الشمع يتحول إلى وعاء أقلام أو مقتنيات صغيرة.',
      en: 'Once the cedar and resin wax burns clean, the carved limestone container serves permanently as a desk cup.',
    },
    care: {
      ar: 'يُقص الفتيل إلى 5 مم قبل كل إشعال ولا تُترك الشمعة مشتعلة أكثر من 3 ساعات متواصلة.',
      en: 'Trim wick to 5 mm before lighting; burn no longer than 3 hours per session.',
    },
    origin: 'Cairo, Egypt',
    weightGrams: 1120,
    seo: {
      title: {
        ar: 'شمعة معطرة في إناء حجري | ماعت',
        en: 'Scented Candle in a Stone Vessel | MAAT',
      },
      description: {
        ar: 'شمعة بشمع عسل ولبان طبيعي داخل إناء من الحجر الجيري مع غطاء.',
        en: 'Beeswax cedar and frankincense candle housed in a lidded limestone vessel.',
      },
    },
    offerId: 'starter-06',
    featuredRank: 6,
    status: 'draft',
    variants: [
      { id: 'scv-frankincense', labelAr: 'لبان وأرز · رملي', labelEn: 'Frankincense · Sand Stone', size: '320 g', color: 'Sand', stock: 9, sku: 'MAAT-SCV-FR' },
      { id: 'scv-fig', labelAr: 'ورق تين · عاجي', labelEn: 'Wild Fig · Chalk Stone', size: '320 g', color: 'Chalk', stock: 6, sku: 'MAAT-SCV-FG' },
      { id: 'scv-myrrh', labelAr: 'مر وعنبر · بازلت', labelEn: 'Myrrh · Basalt Stone', size: '320 g', color: 'Basalt', stock: 5, sku: 'MAAT-SCV-MY' },
    ],
  },
  {
    slug: 'leather-pouch',
    title: {
      ar: 'حقيبة يد صغيرة من الجلد',
      en: 'Leather Pouch',
    },
    description: {
      ar: 'حافظة يومية من الجلد البقري المدبوغ نباتياً بخياطة يدوية متماسكة وسحاب نحاسي صلب.',
      en: 'Minimal everyday pouch crafted in vegetable-tanned full-grain leather with a solid brass zip.',
    },
    category: 'Objects',
    priceEgp: 2600,
    images: ['/products/leather-pouch.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'جلد بقري مدبوغ نباتياً · سحاب نحاسي',
      en: 'Vegetable-tanned full-grain leather · brass zip',
    },
    dimensions: {
      ar: '24 × 16 × 3 سم',
      en: '24 × 16 × 3 cm',
    },
    boxContents: {
      ar: 'الحافظة الجلدية · كيس حفظ قطني · بطاقة العناية',
      en: 'Leather pouch · cotton dust bag · care card',
    },
    story: {
      ar: 'مقطوعة من جلد كامل الحبيبات دون طلاء بلاستيكي سطحي، فتأخذ لمعاناً دافئاً مع الاستعمال اليومي.',
      en: 'Cut from uncoated full-grain hides so edges burnish smoothly and deepen in tone with carry.',
    },
    care: {
      ar: 'تُمسح بقطعة جافة ناعمة وتُحفظ بعيداً عن الرطوبة المباشرة.',
      en: 'Wipe with a soft dry cloth and store away from prolonged dampness.',
    },
    origin: 'Cairo, Egypt',
    weightGrams: 340,
    seo: {
      title: {
        ar: 'حقيبة يد صغيرة من الجلد | ماعت',
        en: 'Leather Pouch | MAAT',
      },
      description: {
        ar: 'حافظة من الجلد الطبيعي المدبوغ نباتياً بسحاب نحاسي صلب.',
        en: 'Vegetable-tanned full-grain leather pouch with solid brass zipper.',
      },
    },
    offerId: 'starter-07',
    featuredRank: 7,
    status: 'draft',
    variants: [
      { id: 'lp-cognac', labelAr: 'عسلي دافئ', labelEn: 'Warm Cognac', size: '24×16 cm', color: 'Cognac', stock: 8, sku: 'MAAT-LP-CG' },
      { id: 'lp-espresso', labelAr: 'بني داكن', labelEn: 'Espresso', size: '24×16 cm', color: 'Espresso', stock: 6, sku: 'MAAT-LP-ES' },
      { id: 'lp-ink', labelAr: 'أسود حبر', labelEn: 'Ink Black', size: '24×16 cm', color: 'Black', stock: 5, sku: 'MAAT-LP-BK' },
    ],
  },
  {
    slug: 'set-of-two-linen-napkins',
    title: {
      ar: 'طقم فوطتي مائدة من الكتان',
      en: 'Set of Two Linen Napkins',
    },
    description: {
      ar: 'فوطتا مائدة من الكتان المصري المغسول مسبقاً لليونة فورية مع حافة مخيطة بعرض 1.5 سم.',
      en: 'Two washed Egyptian linen dinner napkins tailored with crisp 1.5 cm wide hems.',
    },
    category: 'Textiles',
    priceEgp: 1250,
    images: ['/products/set-of-two-linen-napkins.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: '100% كتان مصري مغسول',
      en: '100% stonewashed Egyptian linen',
    },
    dimensions: {
      ar: '45 × 45 سم (قطعتان)',
      en: '45 × 45 cm (pair)',
    },
    boxContents: {
      ar: 'فوطتا مائدة · رباط كتان',
      en: '2 linen napkins · linen tie band',
    },
    story: {
      ar: 'مغسولتان مسبقاً بالمياه فقط لتعطي ملمساً ليناً منذ المرة الأولى على المائدة دون نشا صناعي.',
      en: 'Pre-washed in plain water so the flax drapes softly from the very first dinner setting.',
    },
    care: {
      ar: 'غسل لطيف بماء بارد وتجفيف في الظل دون مُبيض.',
      en: 'Gentle cold wash and shade dry; avoid bleach.',
    },
    origin: 'Akhmim, Egypt',
    weightGrams: 240,
    seo: {
      title: {
        ar: 'طقم فوطتي مائدة من الكتان | ماعت',
        en: 'Set of Two Linen Napkins | MAAT',
      },
      description: {
        ar: 'طقم من فوطتي مائدة من الكتان المصري المغسول بمقاس 45×45 سم.',
        en: 'Pair of 45×45 cm pre-washed Egyptian linen dinner napkins.',
      },
    },
    offerId: 'starter-08',
    featuredRank: 8,
    status: 'draft',
    variants: [
      { id: 'ln-ecru', labelAr: 'خام طبيعي', labelEn: 'Raw Ecru', size: '45×45 cm', color: 'Ecru', stock: 14, sku: 'MAAT-LN-EC' },
      { id: 'ln-sand', labelAr: 'رملي', labelEn: 'Warm Sand', size: '45×45 cm', color: 'Sand', stock: 10, sku: 'MAAT-LN-SD' },
      { id: 'ln-olive', labelAr: 'زيتوني هادئ', labelEn: 'Muted Olive', size: '45×45 cm', color: 'Olive', stock: 8, sku: 'MAAT-LN-OL' },
    ],
  },
  {
    slug: 'ceramic-bowl',
    title: {
      ar: 'وعاء خزفي',
      en: 'Ceramic Bowl',
    },
    description: {
      ar: 'وعاء عميق للمائدة أو الفاكهة مشكّل على الدولاب بتزجيج داخلي ناعم وخارجي ترابي دافئ.',
      en: 'Deep wheel-thrown serving bowl with a satin food-safe interior glaze and raw clay foot.',
    },
    category: 'Tableware',
    priceEgp: 1900,
    images: ['/products/ceramic-bowl.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'خزف طبيعي بتزجيج آمن للطعام',
      en: 'Glazed natural ceramic stoneware',
    },
    dimensions: {
      ar: 'قطر 22 سم · ارتفاع 9 سم',
      en: 'D 22 cm · H 9 cm',
    },
    boxContents: {
      ar: 'الوعاء الخزفي في علبة مبطنة واقية',
      en: 'Ceramic bowl in cushioned box',
    },
    story: {
      ar: 'مشكّل يدوياً بسمك متوازن يحافظ على حرارة التقديم ويترك قاعدة الطين المكشوفة أسفل الوعاء.',
      en: 'Thrown with balanced wall thickness and an unglazed stoneware foot ring.',
    },
    care: {
      ar: 'آمن للغسيل اليدوي بالماء الفاتر مع تجنب الصدمات الحرارية المفاجئة.',
      en: 'Hand-wash in warm water; avoid sudden thermal shock.',
    },
    origin: 'Fayoum, Egypt',
    weightGrams: 890,
    seo: {
      title: {
        ar: 'وعاء خزفي | ماعت',
        en: 'Ceramic Bowl | MAAT',
      },
      description: {
        ar: 'وعاء خزفي عميق مشكّل يدوياً بتزجيج داخلي ناعم آمن للطعام.',
        en: 'Wheel-thrown ceramic bowl with food-safe satin interior glaze.',
      },
    },
    offerId: 'starter-09',
    featuredRank: 9,
    status: 'draft',
    variants: [
      { id: 'cb-bone-22', labelAr: 'عاجي · 22 سم', labelEn: 'Bone · 22 cm', size: '22 cm', color: 'Bone', stock: 9, sku: 'MAAT-CB-BN' },
      { id: 'cb-ash-22', labelAr: 'رمادي رماد · 22 سم', labelEn: 'Ash · 22 cm', size: '22 cm', color: 'Ash', stock: 7, sku: 'MAAT-CB-AS' },
      { id: 'cb-bone-28', labelAr: 'عاجي · واسع 28 سم', labelEn: 'Bone · Wide 28 cm', size: '28 cm', color: 'Bone', stock: 4, sku: 'MAAT-CB-28' },
    ],
  },
  {
    slug: 'woven-cushion-cover',
    title: {
      ar: 'غطاء وسادة منسوج',
      en: 'Woven Cushion Cover',
    },
    description: {
      ar: 'غطاء وسادة من نسيج الكتان والقطن الثقيل بملمس بارز وسحاب نحاسي مخفي.',
      en: 'Textured heavyweight linen-cotton cushion cover finished with a concealed brass zipper.',
    },
    category: 'Textiles',
    priceEgp: 2200,
    images: ['/products/woven-cushion-cover.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'كتان وقطن مصري 420 جم/م²',
      en: '420 gsm linen-cotton weave',
    },
    dimensions: {
      ar: '50 × 50 سم (الغطاء فقط)',
      en: '50 × 50 cm (cover only)',
    },
    boxContents: {
      ar: 'غطاء الوسادة المنسوج · بطاقة العناية',
      en: 'Woven cushion cover · care card',
    },
    story: {
      ar: 'خياطة نظيفة بزوايا متماسكة تمنح الأريكة أو مقعد القراءة ملمساً طبيعياً هادئاً.',
      en: 'Tailored with crisp seams so sofas and reading chairs carry tactile natural weight.',
    },
    care: {
      ar: 'يُغسل مقلوباً بماء بارد دورة لطيفة ويُجفف مسطحاً.',
      en: 'Wash inside-out on cold gentle cycle and dry flat.',
    },
    origin: 'Cairo, Egypt',
    weightGrams: 360,
    seo: {
      title: {
        ar: 'غطاء وسادة منسوج | ماعت',
        en: 'Woven Cushion Cover | MAAT',
      },
      description: {
        ar: 'غطاء وسادة 50×50 سم من نسيج الكتان والقطن الثقيل بسحاب مخفي.',
        en: '50×50 cm heavyweight linen-cotton cushion cover with concealed brass zip.',
      },
    },
    offerId: 'starter-10',
    featuredRank: 10,
    status: 'draft',
    variants: [
      { id: 'wcc-sand-50', labelAr: 'رملي · 50×50', labelEn: 'Sand · 50×50', size: '50×50 cm', color: 'Sand', stock: 11, sku: 'MAAT-WCC-SD' },
      { id: 'wcc-charcoal-50', labelAr: 'فحمي · 50×50', labelEn: 'Charcoal · 50×50', size: '50×50 cm', color: 'Charcoal', stock: 7, sku: 'MAAT-WCC-CH' },
      { id: 'wcc-ecru-40x60', labelAr: 'خام · 40×60', labelEn: 'Ecru · 40×60', size: '40×60 cm', color: 'Ecru', stock: 6, sku: 'MAAT-WCC-EC' },
    ],
  },
  {
    slug: 'small-brass-mirror',
    title: {
      ar: 'مرآة نحاسية صغيرة',
      en: 'Small Brass Mirror',
    },
    description: {
      ar: 'مرآة طاولة أو جدار بإطار من النحاس الأصفر الصلب المصبوب والمصقول يدوياً مع ظهر خشبي.',
      en: 'Hand-finished solid cast brass table or wall mirror backed in oiled walnut veneer.',
    },
    category: 'Objects',
    priceEgp: 7400,
    images: ['/products/small-brass-mirror.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: 'نحاس أصفر صلب · زجاج صافي · خشب جوز',
      en: 'Solid cast brass · optical glass · walnut backing',
    },
    dimensions: {
      ar: '28 × 20 × 1.8 سم',
      en: '28 × 20 × 1.8 cm',
    },
    boxContents: {
      ar: 'المرآة النحاسية · مسند خلفي · عدة تعليق جدارية',
      en: 'Brass mirror · easel stand · wall mount hardware',
    },
    story: {
      ar: 'مصممة لتقف بثبات على المنضدة بزاوية مدروسة أو تُعلّق بسهولة في المداخل وزوايا الملابس.',
      en: 'Weighted to rest steadily on a dressing console or hang flush at an entranceway.',
    },
    care: {
      ar: 'يُنظف الزجاج بمنظف لطيف على القماش دون رشه مباشرة على إطار النحاس.',
      en: 'Apply glass cleaner onto cloth rather than spraying directly onto the unlacquered brass frame.',
    },
    origin: 'Cairo, Egypt',
    weightGrams: 1650,
    seo: {
      title: {
        ar: 'مرآة نحاسية صغيرة | ماعت',
        en: 'Small Brass Mirror | MAAT',
      },
      description: {
        ar: 'مرآة صغيرة بإطار من النحاس الأصفر الصلب للمنضدة أو الجدار.',
        en: 'Small solid cast brass mirror for console table or wall placement.',
      },
    },
    offerId: 'starter-11',
    featuredRank: 11,
    status: 'draft',
    variants: [
      { id: 'sbm-rect-brass', labelAr: 'مستطيل · نحاس مصقول', labelEn: 'Rectangle · Brushed Brass', size: '28×20 cm', color: 'Brass', stock: 4, sku: 'MAAT-SBM-RB' },
      { id: 'sbm-arch-brass', labelAr: 'قوس · نحاس مصقول', labelEn: 'Arch · Brushed Brass', size: '28×20 cm', color: 'Brass', stock: 3, sku: 'MAAT-SBM-AB' },
      { id: 'sbm-rect-bronze', labelAr: 'مستطيل · برونز داكن', labelEn: 'Rectangle · Aged Bronze', size: '28×20 cm', color: 'Bronze', stock: 2, sku: 'MAAT-SBM-BR' },
    ],
  },
  {
    slug: 'linen-throw',
    title: {
      ar: 'غطاء كتان منسوج',
      en: 'Linen Throw',
    },
    description: {
      ar: 'غطاء سرير وأريكة واسع من الكتان والقطن المصري طويل التيلة بوزن مريح لجميع الفصول.',
      en: 'Generously proportioned bed and sofa throw loomed from Egyptian flax and long-staple cotton.',
    },
    category: 'Textiles',
    priceEgp: 4200,
    images: ['/products/linen-throw.svg'],
    deliveryMinDays: 3,
    deliveryMaxDays: 6,
    material: {
      ar: '75% كتان مصري · 25% قطن طويل التيلة',
      en: '75% Egyptian linen · 25% long-staple cotton',
    },
    dimensions: {
      ar: '150 × 210 سم',
      en: '150 × 210 cm',
    },
    boxContents: {
      ar: 'غطاء الكتان · كيس حفظ قماشي · دليل الغسيل',
      en: 'Linen throw · cotton storage bag · care guide',
    },
    story: {
      ar: 'منسوج على أنوال بطيئة الحركة ليمنح نسيجاً متماسكاً يتنفس في الصيف ويدفئ في ليالي القاهرة المعتدلة.',
      en: 'Slow-loomed for year-round breathability and substantial drape across bed and lounge seating.',
    },
    care: {
      ar: 'يُغسل بماء بارد دورة لطيفة ويُجفف في الظل.',
      en: 'Cold gentle machine wash; line-dry in shade.',
    },
    origin: 'Akhmim, Upper Egypt',
    weightGrams: 960,
    seo: {
      title: {
        ar: 'غطاء كتان منسوج | ماعت',
        en: 'Linen Throw | MAAT',
      },
      description: {
        ar: 'غطاء واسع 150×210 سم من الكتان والقطن المصري طويل التيلة.',
        en: '150×210 cm slow-loomed Egyptian linen and long-staple cotton throw.',
      },
    },
    offerId: 'starter-12',
    featuredRank: 12,
    status: 'draft',
    variants: [
      { id: 'lt-ecru', labelAr: 'خام طبيعي', labelEn: 'Raw Ecru', size: '150×210 cm', color: 'Ecru', stock: 7, sku: 'MAAT-LT-EC' },
      { id: 'lt-sand', labelAr: 'رملي دافئ', labelEn: 'Warm Sand', size: '150×210 cm', color: 'Sand', stock: 5, sku: 'MAAT-LT-SD' },
      { id: 'lt-ink', labelAr: 'فحمي هادئ', labelEn: 'Muted Ink', size: '150×210 cm', color: 'Ink', stock: 4, sku: 'MAAT-LT-IK' },
    ],
  },
];
