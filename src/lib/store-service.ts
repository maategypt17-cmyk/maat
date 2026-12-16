'use client';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  deleteDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  calculateCodFeeEgp,
  calculatePromisedDeliveryDate,
  calculateShippingEgp,
} from './delivery';
import type {
  CartItem,
  CurrencyCode,
  DemandRequest,
  DestinationCountry,
  Locale,
  Order,
  OrderCustomer,
  OrderStatus,
  OrderTrackingProjection,
  Product,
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
    variants: Array.isArray(data.variants) ? (data.variants as Product['variants']) : [],
    deliveryMinDays: Number(data.deliveryMinDays ?? 3),
    deliveryMaxDays: Number(data.deliveryMaxDays ?? 5),
    material: data.material as Product['material'],
    dimensions: data.dimensions as Product['dimensions'],
    boxContents: data.boxContents as Product['boxContents'],
    reviews: Array.isArray(data.reviews) ? (data.reviews as Product['reviews']) : [],
    offerId: String(data.offerId ?? ''),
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
    const items = snap.docs.map((d) =>
      mapProductDoc(d.id, d.data() as Record<string, unknown>),
    );
    return items.sort(
      (a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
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
    return mapProductDoc(d.id, d.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `products/${slug}`);
  }
}

export function generateOrderNumber(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MAAT-${y}${m}${d}-${rand}`;
}

export interface PlaceOrderInput {
  idempotencyKey: string;
  locale: Locale;
  displayCurrency: CurrencyCode;
  displayTotal: number;
  destinationCountry: DestinationCountry;
  items: CartItem[];
  customer: OrderCustomer;
  paymentMethod: 'cod' | 'card';
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  promisedDeliveryDate: string;
  totalEgp: number;
}

export async function createOrderAtomic(
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  const orderId = input.idempotencyKey.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const orderNumber = generateOrderNumber();
  const nowIso = new Date().toISOString();

  const subtotal = input.items.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0,
  );
  const shipping = calculateShippingEgp(input.destinationCountry);
  const codFee = calculateCodFeeEgp(input.destinationCountry, input.paymentMethod);
  const total = subtotal + shipping + codFee;

  const maxMinDays = Math.max(...input.items.map((i) => i.deliveryMinDays), 1);
  const maxMaxDays = Math.max(...input.items.map((i) => i.deliveryMaxDays), 1);
  const promisedDate = calculatePromisedDeliveryDate(
    maxMinDays,
    maxMaxDays,
    input.destinationCountry,
  );
  const promisedDeliveryDate = promisedDate.toISOString();

  const orderDocPayload = {
    orderNumber,
    createdAt: serverTimestamp(),
    locale: input.locale,
    currency: 'EGP',
    displayCurrency: input.displayCurrency,
    displayTotal: input.displayTotal,
    destinationCountry: input.destinationCountry,
    items: input.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      qty: item.qty,
      unitPrice: item.unitPrice,
    })),
    subtotal,
    shipping,
    codFee,
    total,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pending',
    customer: {
      name: input.customer.name.trim(),
      phone: input.customer.phone.trim(),
      address: input.customer.address.trim(),
      city: input.customer.city.trim(),
      governorate: input.customer.governorate.trim(),
    },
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
      gatewayFeeEgp: input.paymentMethod === 'card' ? Math.round(total * 0.025) : 0,
      codFeeEgp: codFee,
    },
  };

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

  const trackingPayload: OrderTrackingProjection = {
    orderNumber,
    orderId,
    status: 'placed',
    paymentStatus: 'pending',
    paymentMethod: input.paymentMethod,
    promisedDeliveryDate,
    destinationCountry: input.destinationCountry,
    carrier: orderDocPayload.tracking.carrier,
    trackingNumber: '',
    trackingUrl: '',
    createdAt: nowIso,
    updatedAt: nowIso,
    events: [initialEvent],
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), orderDocPayload);
    batch.set(doc(db, 'orders', orderId, 'events', 'placed'), initialEvent);
    batch.set(doc(db, 'order_tracking', orderNumber), trackingPayload);
    await batch.commit();
    return {
      orderId,
      orderNumber,
      promisedDeliveryDate,
      totalEgp: total,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function getOrderTrackingByNumber(
  orderNumber: string,
): Promise<OrderTrackingProjection | null> {
  const clean = orderNumber.trim().toUpperCase();
  if (!clean || !/^[a-zA-Z0-9_-]{4,60}$/.test(clean)) return null;
  try {
    const snap = await getDoc(doc(db, 'order_tracking', clean));
    if (!snap.exists()) return null;
    return snap.data() as OrderTrackingProjection;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `order_tracking/${clean}`);
  }
}

export interface SubmitDemandInput {
  title: string;
  category: string;
  notes: string;
  destinationCountry: DestinationCountry;
  budgetEgp: number;
  contact: string;
  referenceUrl?: string;
  locale: Locale;
}

export async function submitDemandRequest(
  input: SubmitDemandInput,
): Promise<string> {
  const demandId = `DEM-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const payload: Record<string, unknown> = {
    title: input.title.trim(),
    category: input.category.trim(),
    notes: input.notes.trim(),
    destinationCountry: input.destinationCountry,
    budgetEgp: Number(input.budgetEgp) || 0,
    contact: input.contact.trim(),
    locale: input.locale,
    status: 'open',
    createdAt: serverTimestamp(),
  };
  if (input.referenceUrl?.trim()) {
    payload.referenceUrl = input.referenceUrl.trim();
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

export async function adminSaveProduct(product: Omit<Product, 'id'> & { id?: string }): Promise<string> {
  const id =
    product.id?.trim() ||
    product.slug.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80) ||
    `prod-${Date.now()}`;

  if (
    product.status === 'live' &&
    (!product.deliveryMinDays || !product.deliveryMaxDays || product.deliveryMaxDays < product.deliveryMinDays)
  ) {
    throw new Error('Live products require valid deliveryMinDays and deliveryMaxDays.');
  }

  const payload = {
    slug: product.slug.trim().toLowerCase(),
    title: product.title,
    description: product.description,
    category: product.category.trim() || 'objects',
    priceEgp: Number(product.priceEgp),
    images: product.images.filter(Boolean),
    variants: product.variants,
    deliveryMinDays: Number(product.deliveryMinDays),
    deliveryMaxDays: Number(product.deliveryMaxDays),
    material: product.material ?? { ar: '', en: '' },
    dimensions: product.dimensions ?? { ar: '', en: '' },
    boxContents: product.boxContents ?? { ar: '', en: '' },
    reviews: product.reviews ?? [],
    offerId: product.offerId || 'direct',
    featuredRank: product.featuredRank ?? 10,
    status: product.status,
    createdAt: product.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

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
      return {
        id: d.id,
        orderNumber: String(data.orderNumber ?? d.id),
        createdAt: serializeTimestamp(data.createdAt),
        locale: (data.locale as Locale) ?? 'ar',
        currency: 'EGP',
        displayCurrency: data.displayCurrency as CurrencyCode | undefined,
        displayTotal:
          typeof data.displayTotal === 'number' ? data.displayTotal : undefined,
        destinationCountry: data.destinationCountry as DestinationCountry | undefined,
        items: Array.isArray(data.items) ? (data.items as Order['items']) : [],
        subtotal: Number(data.subtotal ?? 0),
        shipping: Number(data.shipping ?? 0),
        codFee: Number(data.codFee ?? 0),
        total: Number(data.total ?? 0),
        paymentMethod: (data.paymentMethod as 'cod' | 'card') ?? 'cod',
        paymentStatus: String(data.paymentStatus ?? 'pending'),
        customer: (data.customer as OrderCustomer) ?? {
          name: '',
          phone: '',
          address: '',
          city: '',
          governorate: '',
        },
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
  const { order, newStatus, paymentStatus, carrier, trackingNumber, trackingUrl, note, actorEmail } = params;
  const nowIso = new Date().toISOString();
  const eventId = `evt-${Date.now()}`;
  const event = {
    at: nowIso,
    from: order.status,
    to: newStatus,
    actor: actorEmail,
    note: note.trim() || `Status updated to ${newStatus}`,
  };

  try {
    const trackingRef = doc(db, 'order_tracking', order.orderNumber);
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
      status: newStatus,
      paymentStatus,
      paymentMethod: order.paymentMethod,
      promisedDeliveryDate: order.promisedDeliveryDate,
      destinationCountry: order.destinationCountry ?? 'EG_CAIRO',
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
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        title: String(data.title ?? ''),
        category: String(data.category ?? ''),
        notes: String(data.notes ?? ''),
        destinationCountry:
          (data.destinationCountry as DestinationCountry) ?? 'EG_CAIRO',
        budgetEgp: Number(data.budgetEgp ?? 0),
        contact: String(data.contact ?? ''),
        referenceUrl: data.referenceUrl ? String(data.referenceUrl) : undefined,
        locale: (data.locale as Locale) ?? 'ar',
        status: (data.status as DemandRequest['status']) ?? 'open',
        createdAt: serializeTimestamp(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'demands');
  }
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
