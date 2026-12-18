import firebaseConfig from '../../firebase-applet-config.json';
import { fromFirestoreValue } from './server-firebase';
import { mergeWithFirstEdition, resolveFirstEditionBySlug } from './first-edition';
import type { LocalizedText, Product, StoreSettings } from '@/types/maat';

const FIRESTORE_DOCUMENTS_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  supportEmail: '',
  whatsappNumber: '',
  phone: '',
  addressAr: 'القاهرة، جمهورية مصر العربية',
  addressEn: 'Cairo, Egypt',
  workingHoursAr: 'الأحد – الخميس، 10 صباحاً – 6 مساءً',
  workingHoursEn: 'Sun–Thu, 10:00–18:00 Cairo Time',
  legalNameAr: 'دار ماعت للتجارة — القاهرة',
  legalNameEn: 'MAAT Trading House — Cairo',
  commercialRegister: '',
  taxId: '',
  freeShippingThresholdEgp: 3500,
  codFeeEgp: 35,
  instaPayHandle: '',
  walletNumber: '',
};

function toLocalized(val: unknown): LocalizedText {
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    return {
      ar: String(rec.ar ?? ''),
      en: String(rec.en ?? ''),
    };
  }
  return { ar: '', en: '' };
}

function mapPlainProduct(id: string, raw: Record<string, unknown>): Product {
  const seoRaw =
    raw.seo && typeof raw.seo === 'object'
      ? (raw.seo as Record<string, unknown>)
      : null;

  return {
    id,
    slug: String(raw.slug ?? id),
    title: toLocalized(raw.title),
    description: toLocalized(raw.description),
    category: String(raw.category ?? 'Objects'),
    priceEgp: Number(raw.priceEgp ?? 0),
    images: Array.isArray(raw.images) ? raw.images.map(String) : [],
    variants: Array.isArray(raw.variants)
      ? (raw.variants as Product['variants'])
      : [],
    deliveryMinDays: Number(raw.deliveryMinDays ?? 3),
    deliveryMaxDays: Number(raw.deliveryMaxDays ?? 6),
    material: raw.material ? toLocalized(raw.material) : undefined,
    materialGroup: raw.materialGroup ? String(raw.materialGroup) : undefined,
    room: raw.room ? toLocalized(raw.room) : undefined,
    dimensions: raw.dimensions ? toLocalized(raw.dimensions) : undefined,
    boxContents: raw.boxContents ? toLocalized(raw.boxContents) : undefined,
    story: raw.story ? toLocalized(raw.story) : undefined,
    care: raw.care ? toLocalized(raw.care) : undefined,
    origin: raw.origin ? String(raw.origin) : undefined,
    weightGrams:
      typeof raw.weightGrams === 'number' ? raw.weightGrams : undefined,
    seo: seoRaw
      ? {
          title: seoRaw.title ? toLocalized(seoRaw.title) : undefined,
          description: seoRaw.description
            ? toLocalized(seoRaw.description)
            : undefined,
        }
      : undefined,
    offerId: String(raw.offerId ?? ''),
    featuredRank:
      typeof raw.featuredRank === 'number' ? raw.featuredRank : undefined,
    status: (raw.status as Product['status']) ?? 'draft',
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
  };
}

export async function listServerLiveProducts(): Promise<Product[]> {
  try {
    const res = await fetch(`${FIRESTORE_DOCUMENTS_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'products' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'status' },
              op: 'EQUAL',
              value: { stringValue: 'live' },
            },
          },
          limit: 60,
        },
      }),
      next: { revalidate: 300 },
    });
    if (!res.ok) return mergeWithFirstEdition([]);
    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        fields?: Record<string, Parameters<typeof fromFirestoreValue>[0]>;
      };
    }>;
    const products: Product[] = [];
    for (const row of rows) {
      if (!row.document?.fields) continue;
      const id = row.document.name?.split('/').pop() ?? '';
      const plain: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row.document.fields)) {
        plain[k] = fromFirestoreValue(v);
      }
      products.push(mapPlainProduct(id, plain));
    }
    return mergeWithFirstEdition(products);
  } catch {
    return mergeWithFirstEdition([]);
  }
}

export async function getServerLiveProductBySlug(
  slug: string,
): Promise<Product | null> {
  try {
    const res = await fetch(`${FIRESTORE_DOCUMENTS_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'products' }],
          where: {
            compositeFilter: {
              op: 'AND',
              filters: [
                {
                  fieldFilter: {
                    field: { fieldPath: 'status' },
                    op: 'EQUAL',
                    value: { stringValue: 'live' },
                  },
                },
                {
                  fieldFilter: {
                    field: { fieldPath: 'slug' },
                    op: 'EQUAL',
                    value: { stringValue: slug },
                  },
                },
              ],
            },
          },
          limit: 1,
        },
      }),
      next: { revalidate: 300 },
    });
    if (!res.ok) return resolveFirstEditionBySlug(slug);
    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        fields?: Record<string, Parameters<typeof fromFirestoreValue>[0]>;
      };
    }>;
    const docObj = rows.find((r) => Boolean(r.document?.fields))?.document;
    if (!docObj?.fields) return resolveFirstEditionBySlug(slug);
    const id = docObj.name?.split('/').pop() ?? '';
    const plain: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(docObj.fields)) {
      plain[k] = fromFirestoreValue(v);
    }
    const mapped = mapPlainProduct(id, plain);
    const curated = resolveFirstEditionBySlug(slug);
    if (!curated) return mapped;
    return {
      ...curated,
      ...mapped,
      room: mapped.room?.ar ? mapped.room : curated.room,
      materialGroup: mapped.materialGroup || curated.materialGroup,
      material:
        mapped.material?.ar || mapped.material?.en
          ? mapped.material
          : curated.material,
      dimensions:
        mapped.dimensions?.ar || mapped.dimensions?.en
          ? mapped.dimensions
          : curated.dimensions,
    };
  } catch {
    return resolveFirstEditionBySlug(slug);
  }
}

export async function getServerStoreSettings(): Promise<StoreSettings> {
  try {
    const res = await fetch(`${FIRESTORE_DOCUMENTS_BASE}/settings/store`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return DEFAULT_STORE_SETTINGS;
    const data = (await res.json()) as {
      fields?: Record<string, Parameters<typeof fromFirestoreValue>[0]>;
    };
    if (!data.fields) return DEFAULT_STORE_SETTINGS;
    const plain: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(data.fields)) {
      plain[k] = fromFirestoreValue(v);
    }
    return {
      ...DEFAULT_STORE_SETTINGS,
      supportEmail: String(plain.supportEmail ?? DEFAULT_STORE_SETTINGS.supportEmail),
      whatsappNumber: String(plain.whatsappNumber ?? DEFAULT_STORE_SETTINGS.whatsappNumber),
      phone: String(plain.phone ?? DEFAULT_STORE_SETTINGS.phone),
      addressAr: String(plain.addressAr ?? DEFAULT_STORE_SETTINGS.addressAr),
      addressEn: String(plain.addressEn ?? DEFAULT_STORE_SETTINGS.addressEn),
      workingHoursAr: String(plain.workingHoursAr ?? DEFAULT_STORE_SETTINGS.workingHoursAr),
      workingHoursEn: String(plain.workingHoursEn ?? DEFAULT_STORE_SETTINGS.workingHoursEn),
      legalNameAr: String(plain.legalNameAr ?? DEFAULT_STORE_SETTINGS.legalNameAr),
      legalNameEn: String(plain.legalNameEn ?? DEFAULT_STORE_SETTINGS.legalNameEn),
      commercialRegister: String(plain.commercialRegister ?? DEFAULT_STORE_SETTINGS.commercialRegister),
      taxId: String(plain.taxId ?? DEFAULT_STORE_SETTINGS.taxId),
      freeShippingThresholdEgp:
        typeof plain.freeShippingThresholdEgp === 'number'
          ? plain.freeShippingThresholdEgp
          : DEFAULT_STORE_SETTINGS.freeShippingThresholdEgp,
      codFeeEgp:
        typeof plain.codFeeEgp === 'number'
          ? plain.codFeeEgp
          : DEFAULT_STORE_SETTINGS.codFeeEgp,
      instaPayHandle: String(plain.instaPayHandle ?? DEFAULT_STORE_SETTINGS.instaPayHandle),
      walletNumber: String(plain.walletNumber ?? DEFAULT_STORE_SETTINGS.walletNumber),
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}
