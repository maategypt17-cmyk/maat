import firebaseConfig from '../../firebase-applet-config.json';
import { fromFirestoreValue } from './server-firebase';
import { mergeWithFirstEdition } from './first-edition';
import { DEFAULT_STORE_SETTINGS } from './store-settings';
import type {
  DestinationCountry,
  LocalizedText,
  Product,
  StoreSettings,
} from '@/types/maat';

export { DEFAULT_STORE_SETTINGS };

const FIRESTORE_DOCUMENTS_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

function normalizeDestRates(
  raw: unknown,
  fallback: Record<DestinationCountry, number>,
): Record<DestinationCountry, number> {
  const rec = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const pick = (k: DestinationCountry) =>
    typeof rec[k] === 'number' && Number.isFinite(rec[k] as number) && (rec[k] as number) >= 0
      ? (rec[k] as number)
      : fallback[k];
  return {
    EG_CAIRO: pick('EG_CAIRO'),
    EG_OTHER: pick('EG_OTHER'),
    AE: pick('AE'),
    SA: pick('SA'),
    INTL: pick('INTL'),
  };
}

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
    seedSource: raw.seedSource ? String(raw.seedSource) : undefined,
    lastOrderId: raw.lastOrderId ? String(raw.lastOrderId) : undefined,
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
      next: { revalidate: 60 },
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
    return mergeWithFirstEdition(
      products.filter((p) => Number.isFinite(p.priceEgp) && p.priceEgp > 0),
    );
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
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      document?: {
        name?: string;
        fields?: Record<string, Parameters<typeof fromFirestoreValue>[0]>;
      };
    }>;
    const docObj = rows.find((r) => Boolean(r.document?.fields))?.document;
    if (!docObj?.fields) return null;
    const id = docObj.name?.split('/').pop() ?? '';
    const plain: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(docObj.fields)) {
      plain[k] = fromFirestoreValue(v);
    }
    const mapped = mapPlainProduct(id, plain);
    if (!Number.isFinite(mapped.priceEgp) || mapped.priceEgp <= 0) return null;
    const [enriched] = mergeWithFirstEdition([mapped]);
    return enriched ?? mapped;
  } catch {
    return null;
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
      codMaxOrderEgp:
        typeof plain.codMaxOrderEgp === 'number' && plain.codMaxOrderEgp >= 0
          ? plain.codMaxOrderEgp
          : DEFAULT_STORE_SETTINGS.codMaxOrderEgp,
      orderCutoffHourCairo:
        typeof plain.orderCutoffHourCairo === 'number' &&
        plain.orderCutoffHourCairo >= 0 &&
        plain.orderCutoffHourCairo <= 23
          ? plain.orderCutoffHourCairo
          : DEFAULT_STORE_SETTINGS.orderCutoffHourCairo,
      shippingRatesEgp: normalizeDestRates(
        plain.shippingRatesEgp,
        DEFAULT_STORE_SETTINGS.shippingRatesEgp!,
      ),
      expressSurchargeEgp: normalizeDestRates(
        plain.expressSurchargeEgp,
        DEFAULT_STORE_SETTINGS.expressSurchargeEgp!,
      ),
      instaPayHandle: String(plain.instaPayHandle ?? DEFAULT_STORE_SETTINGS.instaPayHandle),
      walletNumber: String(plain.walletNumber ?? DEFAULT_STORE_SETTINGS.walletNumber),
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}
