'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import { calculatePromisedDeliveryDate } from './delivery';
import { DEFAULT_DAILY_CAP_USD } from './buying-agent';
import { DEFAULT_STORE_SETTINGS } from './store-settings';
import { mergeWithFirstEdition } from './first-edition';
import {
  CheckoutIntegrityError,
  computeAuthoritativeOrderAmounts,
  InsufficientStockError,
} from './order-integrity';
import type {
  AgentSpend,
  CartItem,
  CurrencyCode,
  DemandRequest,
  DestinationCountry,
  GuardrailsSettings,
  Locale,
  Order,
  OrderCustomer,
  OrderStatus,
  OrderTrackingProjection,
  Product,
  ProductVariant,
  PurchaseOutcome,
  RankedDemandGroup,
  RuleChange,
  ShippingMethod,
  StoreSettings,
  Supplier,
  SupplierRule,
  VerifiedReview,
} from '@/types/maat';

function serializeTimestamp(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function extractPhoneLast4(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 4) return digits.slice(-4);
  return phone.trim().replace(/[^a-zA-Z0-9]/g, '').slice(-4).padStart(4, '0');
}

export function normalizeDemandKey(title: string, category: string): string {
  const raw = `${title} ${category}`
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return raw.slice(0, 120) || 'general';
}

function mapProductDoc(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    slug: String(data.slug ?? id),
    title: (data.title as { ar: string; en: string }) ?? { ar: '', en: '' },
    description: (data.description as { ar: string; en: string }) ?? {
      ar: '',
      en: '',
    },
    category: String(data.category ?? 'objects'),
    priceEgp: Number(data.priceEgp ?? 0),
    images: Array.isArray(data.images) ? data.images.map(String) : [],
    variants: Array.isArray(data.variants)
      ? (data.variants as Product['variants'])
      : [],
    deliveryMinDays: Number(data.deliveryMinDays ?? 3),
    deliveryMaxDays: Number(data.deliveryMaxDays ?? 5),
    material: data.material as Product['material'],
    materialGroup: data.materialGroup ? String(data.materialGroup) : undefined,
    room: data.room as Product['room'],
    dimensions: data.dimensions as Product['dimensions'],
    boxContents: data.boxContents as Product['boxContents'],
    story: data.story as Product['story'],
    care: data.care as Product['care'],
    origin: data.origin ? String(data.origin) : undefined,
    weightGrams:
      typeof data.weightGrams === 'number' ? data.weightGrams : undefined,
    seo: data.seo as Product['seo'],
    offerId: String(data.offerId ?? ''),
    seedSource: data.seedSource ? String(data.seedSource) : undefined,
    lastOrderId: data.lastOrderId ? String(data.lastOrderId) : undefined,
    featuredRank:
      typeof data.featuredRank === 'number' ? data.featuredRank : undefined,
    status: (data.status as Product['status']) ?? 'draft',
    createdAt: data.createdAt ? serializeTimestamp(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? serializeTimestamp(data.updatedAt) : undefined,
  };
}

export async function listLiveProducts(): Promise<Product[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('status', '==', 'live'),
      limit(48),
    );
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => mapProductDoc(d.id, d.data() as Record<string, unknown>))
      .filter((p) => Number.isFinite(p.priceEgp) && p.priceEgp > 0);
    return mergeWithFirstEdition(items);
  } catch (error) {
    console.warn('Firestore live product query failed:', error);
    return [];
  }
}

export async function getLiveProductBySlug(
  slug: string,
): Promise<Product | null> {
  try {
    const q = query(
      collection(db, 'products'),
      where('status', '==', 'live'),
      where('slug', '==', slug),
      limit(1),
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    const mapped = mapProductDoc(d.id, d.data() as Record<string, unknown>);
    if (!Number.isFinite(mapped.priceEgp) || mapped.priceEgp <= 0) return null;
    const [enriched] = mergeWithFirstEdition([mapped]);
    return enriched ?? mapped;
  } catch (error) {
    console.warn('Firestore product lookup failed:', error);
    return null;
  }
}

const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCryptoToken(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Secure random generator unavailable');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ORDER_ALPHABET[bytes[i] % ORDER_ALPHABET.length];
  }
  return out;
}

export function generateOrderNumber(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `MAAT-${y}${m}${d}-${generateCryptoToken(10)}`;
}

export function generateTrackingToken(): string {
  return generateCryptoToken(24);
}

export interface PlaceOrderInput {
  idempotencyKey: string;
  locale: Locale;
  displayCurrency: CurrencyCode;
  displayTotal: number;
  destinationCountry: DestinationCountry;
  shippingMethod?: ShippingMethod;
  items: CartItem[];
  customer: OrderCustomer;
  paymentMethod: 'cod' | 'card' | 'instapay' | 'wallet';
  transferReceipt?: string;
  transferRef?: string;
  customerId?: string;
  freeShippingThresholdEgp?: number;
  codFeeOverride?: number;
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  phoneLast4: string;
  trackingToken: string;
  promisedDeliveryDate: string;
  totalEgp: number;
  paymentStatus: string;
}

export async function createOrderAtomic(
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  const orderId = input.idempotencyKey
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 120);
  const orderNumber = generateOrderNumber();
  const trackingToken = generateTrackingToken();
  const nowIso = new Date().toISOString();
  const shippingMethod: ShippingMethod = input.shippingMethod ?? 'standard';
  const phoneLast4 = extractPhoneLast4(input.customer.phone);
  const trackingLookupId = `${orderNumber}_${trackingToken}`;

  const customerPayload: Record<string, string> = {
    name: input.customer.name.trim(),
    phone: input.customer.phone.trim(),
    address: input.customer.address.trim(),
    city: input.customer.city.trim(),
    governorate: input.customer.governorate.trim(),
  };
  if (input.customer.email?.trim()) {
    customerPayload.email = input.customer.email.trim();
  }
  if (input.customer.deliveryNotes?.trim()) {
    customerPayload.deliveryNotes = input.customer.deliveryNotes.trim();
  }

  const initialEvent = {
    at: nowIso,
    from: 'none',
    to: 'placed',
    actor: 'customer',
    note:
      input.locale === 'ar'
        ? 'تم تسجيل الطلب واستلام تفاصيل التوصيل.'
        : 'Order recorded with delivery specifications.',
  };

  try {
    const result = await runTransaction(db, async (tx) => {
      const settingsSnap = await tx.get(doc(db, 'settings', 'store'));
      const storeSettings: Partial<StoreSettings> = settingsSnap.exists()
        ? (settingsSnap.data() as Partial<StoreSettings>)
        : {
            freeShippingThresholdEgp:
              input.freeShippingThresholdEgp ??
              DEFAULT_STORE_SETTINGS.freeShippingThresholdEgp,
            codFeeEgp:
              input.codFeeOverride ?? DEFAULT_STORE_SETTINGS.codFeeEgp,
          };

      const uniqueProductIds = Array.from(
        new Set(input.items.map((item) => item.productId)),
      );
      const productsById = new Map<string, Product>();
      for (const pid of uniqueProductIds) {
        const pSnap = await tx.get(doc(db, 'products', pid));
        if (pSnap.exists()) {
          productsById.set(
            pid,
            mapProductDoc(pSnap.id, pSnap.data() as Record<string, unknown>),
          );
        }
      }

      let deliveryMinDaysMax = 2;
      let deliveryMaxDaysMax = 5;
      for (const item of input.items) {
        const prod = productsById.get(item.productId);
        if (prod) {
          deliveryMinDaysMax = Math.max(deliveryMinDaysMax, prod.deliveryMinDays);
          deliveryMaxDaysMax = Math.max(deliveryMaxDaysMax, prod.deliveryMaxDays);
        }
      }

      const authoritativeItems = input.items.map((i) => {
        const prod = productsById.get(i.productId);
        if (!prod || !Number.isFinite(prod.priceEgp) || prod.priceEgp <= 0) {
          throw new CheckoutIntegrityError(
            'product_unavailable',
            `Product ${i.productId} is unavailable or missing a price`,
          );
        }
        return {
          productId: i.productId,
          variantId: i.variantId,
          qty: i.qty,
          unitPriceEgp: prod.priceEgp,
        };
      });

      const computed = computeAuthoritativeOrderAmounts({
        items: authoritativeItems,
        destinationCountry: input.destinationCountry,
        shippingMethod,
        paymentMethod: input.paymentMethod,
        freeShippingThresholdEgp: storeSettings.freeShippingThresholdEgp ?? 3500,
        codFeeOverrideEgp: storeSettings.codFeeEgp ?? 35,
        shippingRatesEgp: storeSettings.shippingRatesEgp,
        expressSurchargeEgp: storeSettings.expressSurchargeEgp,
      });

      const requestedByProductVariant = new Map<string, number>();
      for (const item of input.items) {
        const key = `${item.productId}::${item.variantId}`;
        requestedByProductVariant.set(
          key,
          (requestedByProductVariant.get(key) ?? 0) + item.qty,
        );
      }

      const updatedVariantsByProductId = new Map<string, ProductVariant[]>();
      for (const pid of uniqueProductIds) {
        const prod = productsById.get(pid);
        if (!prod) {
          throw new CheckoutIntegrityError('product_unavailable', `Product ${pid} not found`);
        }
        const updatedVariants = prod.variants.map((v) => {
          const key = `${pid}::${v.id}`;
          const req = requestedByProductVariant.get(key);
          if (req === undefined) return v;
          if (v.stock < req) {
            throw new InsufficientStockError({
              productId: pid,
              variantId: v.id,
              available: v.stock,
              requested: req,
            });
          }
          return { ...v, stock: v.stock - req };
        });
        updatedVariantsByProductId.set(pid, updatedVariants);
      }

      const promisedDate = calculatePromisedDeliveryDate(
        deliveryMinDaysMax,
        deliveryMaxDaysMax,
        input.destinationCountry,
        new Date(),
        shippingMethod,
      );
      const promisedDeliveryDate = promisedDate.toISOString();

      const hasTransferProof =
        (input.paymentMethod === 'instapay' || input.paymentMethod === 'wallet') &&
        Boolean(input.transferReceipt?.trim() || input.transferRef?.trim());

      const orderDocPayload: Record<string, unknown> = {
        orderNumber,
        trackingToken,
        createdAt: serverTimestamp(),
        locale: input.locale,
        currency: 'EGP',
        displayCurrency: input.displayCurrency,
        displayTotal: input.displayTotal,
        destinationCountry: input.destinationCountry,
        shippingMethod,
        phoneLast4,
        customerId: input.customerId ?? null,
        items: authoritativeItems.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          qty: i.qty,
          unitPrice: i.unitPriceEgp,
        })),
        subtotal: computed.subtotal,
        shipping: computed.shipping,
        codFee: computed.codFee,
        total: computed.total,
        paymentMethod: input.paymentMethod,
        paymentStatus: hasTransferProof
          ? 'awaiting_transfer_confirmation'
          : 'pending',
        customer: customerPayload,
        promisedDeliveryDate,
        status: 'placed',
        idempotencyKey: input.idempotencyKey,
        supplierOrderIds: [],
        tracking: {
          carrier: input.destinationCountry.startsWith('EG') ? 'Bosta' : 'Courier',
          number: '',
          url: '',
        },
        costSnapshot: {
          unitCostUsd: 0,
          shipCostUsd: 0,
          gatewayFeeEgp:
            input.paymentMethod === 'card'
              ? Math.round(computed.total * 0.025)
              : 0,
          codFeeEgp: computed.codFee,
        },
      };
      if (hasTransferProof && input.transferRef?.trim()) {
        orderDocPayload.transferRef = input.transferRef.trim().slice(0, 120);
      }
      if (
        hasTransferProof &&
        input.transferReceipt &&
        input.transferReceipt.startsWith('data:image/')
      ) {
        orderDocPayload.transferReceipt = input.transferReceipt;
      }

      const initialPaymentStatus = hasTransferProof
        ? 'awaiting_transfer_confirmation'
        : 'pending';
      const carrierName = input.destinationCountry.startsWith('EG')
        ? 'Bosta'
        : 'Courier';

      const trackingPayload: OrderTrackingProjection = {
        orderNumber,
        orderId,
        trackingToken,
        status: 'placed',
        paymentStatus: initialPaymentStatus,
        paymentMethod: input.paymentMethod,
        promisedDeliveryDate,
        destinationCountry: input.destinationCountry,
        shippingMethod,
        carrier: carrierName,
        trackingNumber: '',
        trackingUrl: '',
        createdAt: nowIso,
        updatedAt: nowIso,
        events: [initialEvent],
      };

      for (const [pid, updatedVariants] of updatedVariantsByProductId) {
        tx.update(doc(db, 'products', pid), {
          variants: updatedVariants,
          updatedAt: nowIso,
          lastOrderId: orderId,
        });
      }

      tx.set(doc(db, 'orders', orderId), orderDocPayload);
      tx.set(doc(db, 'orders', orderId, 'events', 'placed'), initialEvent);
      tx.set(doc(db, 'order_tracking', trackingLookupId), trackingPayload);

      return {
        orderId,
        orderNumber,
        phoneLast4,
        trackingToken,
        promisedDeliveryDate,
        totalEgp: computed.total,
        paymentStatus: initialPaymentStatus,
      };
    });

    return result;
  } catch (error) {
    if (
      error instanceof InsufficientStockError ||
      error instanceof CheckoutIntegrityError
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function getOrderTrackingByToken(
  orderNumber: string,
  trackingToken: string,
): Promise<OrderTrackingProjection | null> {
  const cleanOrder = orderNumber.trim().toUpperCase();
  const cleanToken = trackingToken.trim().toUpperCase();
  if (
    !cleanOrder ||
    !/^[A-Z0-9_-]{6,40}$/.test(cleanOrder) ||
    !/^[A-Z0-9_-]{16,64}$/.test(cleanToken)
  ) {
    return null;
  }
  const lookupId = `${cleanOrder}_${cleanToken}`;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', lookupId));
    if (!snap.exists()) return null;
    return snap.data() as OrderTrackingProjection;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `order_tracking/${lookupId}`);
  }
}

export async function getOrderTrackingByNumberAndPhone(
  orderNumber: string,
  phoneLast4: string,
): Promise<OrderTrackingProjection | null> {
  return getOrderTrackingByToken(orderNumber, phoneLast4);
}

export class RateLimitExceededError extends Error {
  retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super(`Rate limit exceeded. Retry in ${retryAfterSeconds}s.`);
    this.name = 'RateLimitExceededError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const CLIENT_RATE_STORAGE_PREFIX = 'maat_rl_';

async function enforceClientRateLimit(
  action: 'demands' | 'newsletter',
): Promise<void> {
  if (typeof window !== 'undefined') {
    try {
      const last = Number(
        window.sessionStorage.getItem(`${CLIENT_RATE_STORAGE_PREFIX}${action}`) ?? 0,
      );
      const elapsedSec = Math.floor((Date.now() - last) / 1000);
      if (last > 0 && elapsedSec < 12) {
        throw new RateLimitExceededError(Math.max(1, 12 - elapsedSec));
      }
    } catch (err) {
      if (err instanceof RateLimitExceededError) throw err;
    }
  }

  const res = await fetch('/api/rate-limit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (res.status === 429) {
    const body = (await res.json().catch(() => ({}))) as {
      retryAfterSeconds?: number;
    };
    throw new RateLimitExceededError(body.retryAfterSeconds ?? 60);
  }
  if (!res.ok) {
    throw new Error('Unable to verify request rate limit');
  }

  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(
        `${CLIENT_RATE_STORAGE_PREFIX}${action}`,
        String(Date.now()),
      );
    } catch {
      // Ignore storage failures
    }
  }
}

export interface SubmitDemandInput {
  requesterName?: string;
  title: string;
  category: string;
  notes: string;
  destinationCountry: DestinationCountry;
  budgetEgp: number;
  budgetRange?: string;
  contact: string;
  referenceUrl?: string;
  referenceImage?: string;
  locale: Locale;
}

export async function submitDemandRequest(
  input: SubmitDemandInput,
): Promise<string> {
  await enforceClientRateLimit('demands');

  const demandId = `DEM-${Date.now()}-${generateCryptoToken(6)}`;
  const normalizedKey = normalizeDemandKey(input.title, input.category);
  const payload: Record<string, unknown> = {
    title: input.title.trim(),
    normalizedKey,
    category: input.category.trim(),
    notes: input.notes.trim(),
    destinationCountry: input.destinationCountry,
    budgetEgp: Number(input.budgetEgp) || 0,
    contact: input.contact.trim(),
    locale: input.locale,
    status: 'open',
    createdAt: serverTimestamp(),
  };
  if (input.requesterName?.trim()) {
    payload.requesterName = input.requesterName.trim().slice(0, 120);
  }
  if (input.budgetRange?.trim()) {
    payload.budgetRange = input.budgetRange.trim().slice(0, 80);
  }
  if (input.referenceUrl?.trim()) {
    payload.referenceUrl = input.referenceUrl.trim();
  }
  if (input.referenceImage?.trim() && input.referenceImage.length <= 75000) {
    payload.referenceImage = input.referenceImage.trim();
  }
  try {
    await setDoc(doc(db, 'demands', demandId), payload);
    return demandId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `demands/${demandId}`);
  }
}

// ---------------- ADMIN OPERATIONS ----------------

export async function adminListAllProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      mapProductDoc(d.id, d.data() as Record<string, unknown>),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function adminSaveProduct(
  product: Omit<Product, 'id'> & { id?: string },
): Promise<string> {
  const id =
    product.id?.trim() ||
    product.slug.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) ||
    `prod-${Date.now()}`;

  if (product.status === 'live') {
    if (
      !product.deliveryMinDays ||
      !product.deliveryMaxDays ||
      product.deliveryMaxDays < product.deliveryMinDays
    ) {
      throw new Error(
        'Live products require valid deliveryMinDays and deliveryMaxDays.',
      );
    }
    if (
      !product.title.ar.trim() ||
      !product.title.en.trim() ||
      !product.description.ar.trim() ||
      !product.description.en.trim()
    ) {
      throw new Error(
        'Live products require complete Arabic and English titles and descriptions.',
      );
    }
  }

  const payload: Record<string, unknown> = {
    slug: product.slug.trim().toLowerCase(),
    title: product.title,
    description: product.description,
    category: product.category.trim() || 'objects',
    priceEgp: Number(product.priceEgp),
    images: product.images.filter(Boolean).slice(0, 12),
    variants: product.variants,
    deliveryMinDays: Number(product.deliveryMinDays),
    deliveryMaxDays: Number(product.deliveryMaxDays),
    material: product.material ?? { ar: '', en: '' },
    dimensions: product.dimensions ?? { ar: '', en: '' },
    boxContents: product.boxContents ?? { ar: '', en: '' },
    story: product.story ?? { ar: '', en: '' },
    care: product.care ?? { ar: '', en: '' },
    origin: product.origin?.trim() || '',
    offerId: product.offerId || 'direct',
    featuredRank: product.featuredRank ?? 10,
    status: product.status,
    createdAt: product.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (product.room && (product.room.ar || product.room.en)) {
    payload.room = product.room;
  }
  if (product.materialGroup?.trim()) {
    payload.materialGroup = product.materialGroup.trim();
  }
  if (typeof product.weightGrams === 'number' && product.weightGrams > 0) {
    payload.weightGrams = Math.round(product.weightGrams);
  }
  if (product.seo) {
    payload.seo = product.seo;
  }
  if (product.seedSource?.trim()) {
    payload.seedSource = product.seedSource.trim();
  }

  try {
    await setDoc(doc(db, 'products', id), payload, { merge: false });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${id}`);
  }
}

export async function adminDeleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function adminListOrders(): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const customer = (data.customer as OrderCustomer) ?? {
        name: '',
        phone: '',
        address: '',
        city: '',
        governorate: '',
      };
      return {
        id: d.id,
        orderNumber: String(data.orderNumber ?? d.id),
        trackingToken:
          typeof data.trackingToken === 'string'
            ? data.trackingToken
            : undefined,
        createdAt: serializeTimestamp(data.createdAt),
        locale: (data.locale as Locale) ?? 'ar',
        currency: 'EGP',
        displayCurrency: data.displayCurrency as CurrencyCode | undefined,
        displayTotal:
          typeof data.displayTotal === 'number' ? data.displayTotal : undefined,
        destinationCountry: data.destinationCountry as
          | DestinationCountry
          | undefined,
        shippingMethod: (data.shippingMethod as ShippingMethod) ?? 'standard',
        phoneLast4:
          typeof data.phoneLast4 === 'string'
            ? data.phoneLast4
            : extractPhoneLast4(customer.phone || ''),
        items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
        subtotal: Number(data.subtotal ?? 0),
        shipping: Number(data.shipping ?? 0),
        codFee: Number(data.codFee ?? 0),
        total: Number(data.total ?? 0),
        paymentMethod:
          (data.paymentMethod as Order['paymentMethod']) ?? 'cod',
        paymentStatus: String(data.paymentStatus ?? 'pending'),
        transferReceipt:
          typeof data.transferReceipt === 'string' && data.transferReceipt.length > 0
            ? data.transferReceipt
            : undefined,
        transferRef:
          typeof data.transferRef === 'string' && data.transferRef.length > 0
            ? data.transferRef
            : undefined,
        customer,
        promisedDeliveryDate: String(data.promisedDeliveryDate ?? ''),
        status: (data.status as OrderStatus) ?? 'placed',
        idempotencyKey: String(data.idempotencyKey ?? d.id),
        supplierOrderIds: Array.isArray(data.supplierOrderIds)
          ? data.supplierOrderIds.map(String)
          : [],
        tracking: (data.tracking as Order['tracking']) ?? {
          carrier: '',
          number: '',
          url: '',
        },
        costSnapshot: (data.costSnapshot as Order['costSnapshot']) ?? {
          unitCostUsd: 0,
          shipCostUsd: 0,
          gatewayFeeEgp: 0,
          codFeeEgp: 0,
        },
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function adminUpdateOrderStatus(params: {
  order: Order;
  newStatus: OrderStatus;
  paymentStatus: string;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  note: string;
  actorEmail: string;
}): Promise<void> {
  const {
    order,
    newStatus,
    paymentStatus,
    carrier,
    trackingNumber,
    trackingUrl,
    note,
    actorEmail,
  } = params;
  const nowIso = new Date().toISOString();
  const eventId = `evt-${Date.now()}`;
  const event = {
    at: nowIso,
    from: order.status,
    to: newStatus,
    actor: actorEmail,
    note: note.trim() || `Status updated to ${newStatus}`,
  };

  const phoneLast4 =
    order.phoneLast4 || extractPhoneLast4(order.customer.phone || '');
  const trackingLookupId = order.trackingToken
    ? `${order.orderNumber}_${order.trackingToken}`
    : `${order.orderNumber}_${phoneLast4}`;

  try {
    const trackingRef = doc(db, 'order_tracking', trackingLookupId);
    const trackingSnap = await getDoc(trackingRef);
    const prevEvents = trackingSnap.exists()
      ? ((trackingSnap.data().events as OrderTrackingProjection['events']) ?? [])
      : [];

    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', order.id), {
      status: newStatus,
      paymentStatus,
      tracking: {
        carrier: carrier.trim(),
        number: trackingNumber.trim(),
        url: trackingUrl.trim(),
      },
    });
    batch.set(doc(db, 'orders', order.id, 'events', eventId), event);

    const updatedTracking: OrderTrackingProjection = {
      orderNumber: order.orderNumber,
      orderId: order.id,
      ...(order.trackingToken ? { trackingToken: order.trackingToken } : {}),
      status: newStatus,
      paymentStatus,
      paymentMethod: order.paymentMethod,
      promisedDeliveryDate: order.promisedDeliveryDate,
      destinationCountry: order.destinationCountry ?? 'EG_CAIRO',
      shippingMethod: order.shippingMethod ?? 'standard',
      carrier: carrier.trim(),
      trackingNumber: trackingNumber.trim(),
      trackingUrl: trackingUrl.trim(),
      createdAt: order.createdAt,
      updatedAt: nowIso,
      events: [...prevEvents, event].slice(-50),
    };
    batch.set(trackingRef, updatedTracking);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function adminListDemands(): Promise<DemandRequest[]> {
  try {
    const q = query(
      collection(db, 'demands'),
      orderBy('createdAt', 'desc'),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const title = String(data.title ?? '');
      const category = String(data.category ?? '');
      return {
        id: d.id,
        requesterName: data.requesterName ? String(data.requesterName) : undefined,
        title,
        normalizedKey: data.normalizedKey
          ? String(data.normalizedKey)
          : normalizeDemandKey(title, category),
        category,
        notes: String(data.notes ?? ''),
        destinationCountry:
          (data.destinationCountry as DestinationCountry) ?? 'EG_CAIRO',
        budgetEgp: Number(data.budgetEgp ?? 0),
        budgetRange: data.budgetRange ? String(data.budgetRange) : undefined,
        contact: String(data.contact ?? ''),
        referenceUrl: data.referenceUrl ? String(data.referenceUrl) : undefined,
        referenceImage: data.referenceImage
          ? String(data.referenceImage)
          : undefined,
        locale: (data.locale as Locale) ?? 'ar',
        status: (data.status as DemandRequest['status']) ?? 'open',
        createdAt: serializeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'demands');
  }
}

export function rankDemandRequests(
  demands: DemandRequest[],
): RankedDemandGroup[] {
  const groups = new Map<string, RankedDemandGroup>();
  for (const d of demands) {
    const key = d.normalizedKey || normalizeDemandKey(d.title, d.category);
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        normalizedKey: key,
        title: d.title,
        category: d.category,
        count: 1,
        latestAt: d.createdAt,
        requests: [d],
      });
    } else {
      existing.count += 1;
      existing.requests.push(d);
      if (d.createdAt > existing.latestAt) {
        existing.latestAt = d.createdAt;
      }
    }
  }
  return Array.from(groups.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.latestAt.localeCompare(a.latestAt);
  });
}

export async function adminUpdateDemandStatus(
  demandId: string,
  status: DemandRequest['status'],
): Promise<void> {
  try {
    const ref = doc(db, 'demands', demandId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await setDoc(ref, { ...snap.data(), status }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `demands/${demandId}`);
  }
}

export async function adminGetGuardrails(): Promise<GuardrailsSettings> {
  const defaults: GuardrailsSettings = {
    dailyCapUsd: DEFAULT_DAILY_CAP_USD,
    perOrderCapUsd: 50,
    autoRefundMaxEgp: 1000,
    marginFloorPct: 35,
    adTestDailyUsd: 50,
    killWindowDays: [3, 5],
    scaleStepPct: [15, 20],
    mode: 'supervised',
    halt: false,
    updatedAt: new Date().toISOString(),
  };
  try {
    const snap = await getDoc(doc(db, 'settings', 'guardrails'));
    if (!snap.exists()) return defaults;
    const data = snap.data() as Partial<GuardrailsSettings>;
    return {
      ...defaults,
      ...data,
      dailyCapUsd:
        typeof data.dailyCapUsd === 'number'
          ? data.dailyCapUsd
          : DEFAULT_DAILY_CAP_USD,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/guardrails');
  }
}

export async function adminSaveDailyCapUsd(
  dailyCapUsd: number,
  halt?: boolean,
): Promise<void> {
  const cleanCap = Math.max(0, Math.min(100000, Number(dailyCapUsd) || 0));
  try {
    const ref = doc(db, 'settings', 'guardrails');
    const existing = await adminGetGuardrails();
    const { dailyCapUsd: _prevCap, ...rest } = existing;
    void _prevCap;
    await setDoc(ref, {
      ...rest,
      dailyCapUsd: cleanCap,
      halt: typeof halt === 'boolean' ? halt : existing.halt,
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/guardrails');
  }
}

export async function adminListSuppliers(): Promise<Supplier[]> {
  try {
    const snap = await getDocs(query(collection(db, 'suppliers'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(data.name ?? ''),
        country: String(data.country ?? 'Egypt'),
        phone: String(data.phone ?? ''),
        whitelisted: Boolean(data.whitelisted ?? true),
        leadTimeDays: Number(data.leadTimeDays ?? 3),
        returnWindowDays: Number(data.returnWindowDays ?? 14),
        paymentTerms: String(data.paymentTerms ?? 'Prepaid USD'),
        createdAt: serializeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'suppliers');
  }
}

export async function adminSaveSupplier(
  supplier: Omit<Supplier, 'id' | 'createdAt'> & { id?: string },
): Promise<string> {
  const id =
    supplier.id?.trim() ||
    supplier.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) ||
    `sup-${Date.now()}`;
  try {
    await setDoc(doc(db, 'suppliers', id), {
      name: supplier.name.trim(),
      country: supplier.country.trim(),
      phone: supplier.phone.trim(),
      whitelisted: supplier.whitelisted,
      leadTimeDays: Number(supplier.leadTimeDays) || 3,
      returnWindowDays: Number(supplier.returnWindowDays) || 14,
      paymentTerms: supplier.paymentTerms.trim() || 'Prepaid USD',
      createdAt: new Date().toISOString(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `suppliers/${id}`);
  }
}

export async function adminListAgentSpends(): Promise<AgentSpend[]> {
  try {
    const q = query(
      collection(db, 'agent_spends'),
      orderBy('at', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AgentSpend, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'agent_spends');
  }
}

export async function adminListPurchaseOutcomes(): Promise<PurchaseOutcome[]> {
  try {
    const q = query(
      collection(db, 'purchase_outcomes'),
      orderBy('at', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<PurchaseOutcome, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'purchase_outcomes');
  }
}

export async function adminListSupplierRules(): Promise<SupplierRule[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'supplier_rules'), limit(100)),
    );
    return snap.docs.map((d) => d.data() as SupplierRule);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'supplier_rules');
  }
}

export async function adminListRuleChanges(): Promise<RuleChange[]> {
  try {
    const q = query(
      collection(db, 'rule_changes'),
      orderBy('at', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RuleChange, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'rule_changes');
  }
}

export interface CustomerProfile {
  uid: string;
  email: string;
  name: string;
  phone: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerAddress {
  id: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  isDefault: boolean;
  createdAt?: string;
}

export async function getCustomerProfile(
  uid: string,
): Promise<CustomerProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'customers', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid,
      email: String(d.email ?? ''),
      name: String(d.name ?? ''),
      phone: String(d.phone ?? ''),
      createdAt: serializeTimestamp(d.createdAt),
      updatedAt: serializeTimestamp(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `customers/${uid}`);
  }
}

export async function saveCustomerProfile(
  uid: string,
  data: { email: string; name: string; phone: string },
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'customers', uid),
      {
        uid,
        email: data.email.trim(),
        name: data.name.trim(),
        phone: data.phone.trim(),
        updatedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `customers/${uid}`);
  }
}

export async function listCustomerAddresses(
  uid: string,
): Promise<CustomerAddress[]> {
  try {
    const snap = await getDocs(collection(db, 'customers', uid, 'addresses'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? ''),
        phone: String(data.phone ?? ''),
        address: String(data.address ?? ''),
        city: String(data.city ?? ''),
        governorate: String(data.governorate ?? ''),
        isDefault: Boolean(data.isDefault ?? false),
        createdAt: serializeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `customers/${uid}/addresses`,
    );
  }
}

export async function saveCustomerAddress(
  uid: string,
  addr: Omit<CustomerAddress, 'id' | 'createdAt'> & { id?: string },
): Promise<string> {
  const addressId = addr.id?.trim() || `addr-${Date.now()}`;
  try {
    if (addr.isDefault) {
      const existing = await listCustomerAddresses(uid);
      for (const ex of existing) {
        if (ex.isDefault && ex.id !== addressId) {
          await setDoc(
            doc(db, 'customers', uid, 'addresses', ex.id),
            { isDefault: false },
            { merge: true },
          );
        }
      }
    }
    await setDoc(
      doc(db, 'customers', uid, 'addresses', addressId),
      {
        name: addr.name.trim(),
        phone: addr.phone.trim(),
        address: addr.address.trim(),
        city: addr.city.trim(),
        governorate: addr.governorate.trim(),
        isDefault: Boolean(addr.isDefault),
        createdAt: addr.id ? undefined : serverTimestamp(),
      },
      { merge: true },
    );
    return addressId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `customers/${uid}/addresses/${addressId}`,
    );
  }
}

export async function deleteCustomerAddress(
  uid: string,
  addressId: string,
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'customers', uid, 'addresses', addressId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `customers/${uid}/addresses/${addressId}`,
    );
  }
}

export async function listCustomerOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(
      collection(db, 'orders'),
      where('customerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const customer = (data.customer as OrderCustomer) ?? {
        name: '',
        phone: '',
        address: '',
        city: '',
        governorate: '',
      };
      return {
        id: d.id,
        orderNumber: String(data.orderNumber ?? d.id),
        trackingToken:
          typeof data.trackingToken === 'string'
            ? data.trackingToken
            : undefined,
        createdAt: serializeTimestamp(data.createdAt),
        locale: (data.locale as Locale) ?? 'ar',
        currency: 'EGP',
        displayCurrency: data.displayCurrency as CurrencyCode | undefined,
        displayTotal:
          typeof data.displayTotal === 'number' ? data.displayTotal : undefined,
        destinationCountry: data.destinationCountry as
          | DestinationCountry
          | undefined,
        shippingMethod: (data.shippingMethod as ShippingMethod) ?? 'standard',
        phoneLast4:
          typeof data.phoneLast4 === 'string'
            ? data.phoneLast4
            : extractPhoneLast4(customer.phone || ''),
        items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
        subtotal: Number(data.subtotal ?? 0),
        shipping: Number(data.shipping ?? 0),
        codFee: Number(data.codFee ?? 0),
        total: Number(data.total ?? 0),
        paymentMethod:
          (data.paymentMethod as Order['paymentMethod']) ?? 'cod',
        paymentStatus: String(data.paymentStatus ?? 'pending'),
        transferReceipt:
          typeof data.transferReceipt === 'string' && data.transferReceipt.length > 0
            ? data.transferReceipt
            : undefined,
        transferRef:
          typeof data.transferRef === 'string' && data.transferRef.length > 0
            ? data.transferRef
            : undefined,
        customer,
        promisedDeliveryDate: String(data.promisedDeliveryDate ?? ''),
        status: (data.status as OrderStatus) ?? 'placed',
        idempotencyKey: String(data.idempotencyKey ?? d.id),
        supplierOrderIds: Array.isArray(data.supplierOrderIds)
          ? data.supplierOrderIds.map(String)
          : [],
        tracking: (data.tracking as Order['tracking']) ?? {
          carrier: '',
          number: '',
          url: '',
        },
        costSnapshot: (data.costSnapshot as Order['costSnapshot']) ?? {
          unitCostUsd: 0,
          shipCostUsd: 0,
          gatewayFeeEgp: 0,
          codFeeEgp: 0,
        },
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function submitNewsletterSubscription(
  email: string,
  locale: Locale,
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Invalid email address');
  }
  await enforceClientRateLimit('newsletter');
  const id = `sub-${Date.now()}-${generateCryptoToken(6)}`;
  try {
    await setDoc(doc(db, 'newsletter', id), {
      email: cleanEmail,
      locale,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `newsletter/${id}`);
  }
}

export async function adminGetStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    const d = snap.data() as Record<string, unknown>;
    return {
      supportEmail: String(d.supportEmail ?? DEFAULT_STORE_SETTINGS.supportEmail),
      whatsappNumber: String(d.whatsappNumber ?? DEFAULT_STORE_SETTINGS.whatsappNumber),
      phone: String(d.phone ?? DEFAULT_STORE_SETTINGS.phone),
      addressAr: String(d.addressAr ?? DEFAULT_STORE_SETTINGS.addressAr),
      addressEn: String(d.addressEn ?? DEFAULT_STORE_SETTINGS.addressEn),
      workingHoursAr: String(d.workingHoursAr ?? DEFAULT_STORE_SETTINGS.workingHoursAr),
      workingHoursEn: String(d.workingHoursEn ?? DEFAULT_STORE_SETTINGS.workingHoursEn),
      legalNameAr: String(d.legalNameAr ?? DEFAULT_STORE_SETTINGS.legalNameAr),
      legalNameEn: String(d.legalNameEn ?? DEFAULT_STORE_SETTINGS.legalNameEn),
      commercialRegister: String(
        d.commercialRegister ?? DEFAULT_STORE_SETTINGS.commercialRegister,
      ),
      taxId: String(d.taxId ?? DEFAULT_STORE_SETTINGS.taxId),
      freeShippingThresholdEgp:
        typeof d.freeShippingThresholdEgp === 'number'
          ? d.freeShippingThresholdEgp
          : DEFAULT_STORE_SETTINGS.freeShippingThresholdEgp,
      codFeeEgp:
        typeof d.codFeeEgp === 'number'
          ? d.codFeeEgp
          : DEFAULT_STORE_SETTINGS.codFeeEgp,
      codMaxOrderEgp:
        typeof d.codMaxOrderEgp === 'number' && d.codMaxOrderEgp >= 0
          ? d.codMaxOrderEgp
          : DEFAULT_STORE_SETTINGS.codMaxOrderEgp,
      orderCutoffHourCairo:
        typeof d.orderCutoffHourCairo === 'number' &&
        d.orderCutoffHourCairo >= 0 &&
        d.orderCutoffHourCairo <= 23
          ? d.orderCutoffHourCairo
          : DEFAULT_STORE_SETTINGS.orderCutoffHourCairo,
      shippingRatesEgp: {
        ...DEFAULT_STORE_SETTINGS.shippingRatesEgp!,
        ...((d.shippingRatesEgp && typeof d.shippingRatesEgp === 'object'
          ? d.shippingRatesEgp
          : {}) as Partial<Record<DestinationCountry, number>>),
      },
      expressSurchargeEgp: {
        ...DEFAULT_STORE_SETTINGS.expressSurchargeEgp!,
        ...((d.expressSurchargeEgp && typeof d.expressSurchargeEgp === 'object'
          ? d.expressSurchargeEgp
          : {}) as Partial<Record<DestinationCountry, number>>),
      },
      instaPayHandle: String(d.instaPayHandle ?? DEFAULT_STORE_SETTINGS.instaPayHandle),
      walletNumber: String(d.walletNumber ?? DEFAULT_STORE_SETTINGS.walletNumber),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/store');
  }
}

export async function adminSaveStoreSettings(
  settings: StoreSettings,
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'store'), {
      ...settings,
      freeShippingThresholdEgp: Number(settings.freeShippingThresholdEgp) || 0,
      codFeeEgp: Number(settings.codFeeEgp) || 0,
      codMaxOrderEgp: Number(settings.codMaxOrderEgp ?? 15000) || 0,
      orderCutoffHourCairo: Math.max(
        0,
        Math.min(23, Math.round(Number(settings.orderCutoffHourCairo ?? 15) || 15)),
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

function mapVerifiedReviewDoc(
  id: string,
  data: Record<string, unknown>,
): VerifiedReview {
  const statusRaw = String(data.status ?? 'pending');
  const status: VerifiedReview['status'] =
    statusRaw === 'approved' || statusRaw === 'rejected'
      ? statusRaw
      : 'pending';
  return {
    id,
    orderId: String(data.orderId ?? ''),
    orderNumber: String(data.orderNumber ?? ''),
    productId: String(data.productId ?? ''),
    variantId: String(data.variantId ?? ''),
    customerId: String(data.customerId ?? ''),
    authorName: String(data.authorName ?? ''),
    rating: Math.max(1, Math.min(5, Math.round(Number(data.rating ?? 5)))),
    comment: String(data.comment ?? ''),
    photoDataUrl:
      typeof data.photoDataUrl === 'string' && data.photoDataUrl.length > 0
        ? data.photoDataUrl
        : undefined,
    verifiedPurchase: true,
    status,
    createdAt: serializeTimestamp(data.createdAt),
  };
}

export async function submitVerifiedReview(params: {
  orderId: string;
  orderNumber: string;
  productId: string;
  variantId: string;
  customerId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoDataUrl?: string;
}): Promise<string> {
  const reviewId = `${params.orderId}_${params.productId}_${params.variantId}`
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 180);
  const payload: Record<string, unknown> = {
    orderId: params.orderId,
    orderNumber: params.orderNumber,
    productId: params.productId,
    variantId: params.variantId,
    customerId: params.customerId,
    authorName: params.authorName.trim().slice(0, 80),
    rating: Math.max(1, Math.min(5, Math.round(params.rating))),
    comment: params.comment.trim().slice(0, 1200),
    verifiedPurchase: true,
    status: 'pending',
    createdAt: serverTimestamp(),
  };
  if (params.photoDataUrl && params.photoDataUrl.startsWith('data:image/')) {
    payload.photoDataUrl = params.photoDataUrl;
  }
  try {
    await setDoc(doc(db, 'reviews', reviewId), payload);
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function listApprovedProductReviews(
  productId: string,
): Promise<VerifiedReview[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('productId', '==', productId),
      where('status', '==', 'approved'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      mapVerifiedReviewDoc(d.id, d.data() as Record<string, unknown>),
    );
  } catch (error) {
    console.warn('Could not load approved reviews:', error);
    return [];
  }
}

export async function adminListReviews(): Promise<VerifiedReview[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc'),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      mapVerifiedReviewDoc(d.id, d.data() as Record<string, unknown>),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }
}

export async function adminUpdateReviewStatus(
  reviewId: string,
  status: 'pending' | 'approved' | 'rejected',
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'reviews', reviewId),
      { status, moderatedAt: serverTimestamp() },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

