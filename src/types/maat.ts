export type Locale = 'ar' | 'en';

export type CurrencyCode = 'EGP' | 'USD' | 'SAR' | 'AED';

export type DestinationCountry =
  | 'EG_CAIRO'
  | 'EG_OTHER'
  | 'AE'
  | 'SA'
  | 'INTL';

export type ShippingMethod = 'standard' | 'express';

export type OrderStatus =
  | 'placed'
  | 'sourcing'
  | 'ordered'
  | 'shipped'
  | 'delivered'
  | 'rto'
  | 'cancelled'
  | 'refunded'
  | 'disputed';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface ProductVariant {
  id: string;
  labelAr: string;
  labelEn: string;
  size: string;
  color: string;
  useCase?: string;
  stock: number;
  sku: string;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  date: string;
  textAr: string;
  textEn: string;
}

export interface VerifiedReview {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  variantId: string;
  customerId: string;
  authorName: string;
  rating: number;
  comment: string;
  photoDataUrl?: string;
  verifiedPurchase: true;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  category: string;
  priceEgp: number;
  salePriceEgp?: number;
  images: string[];
  variants: ProductVariant[];
  deliveryMinDays: number;
  deliveryMaxDays: number;
  material?: LocalizedText;
  materialGroup?: string;
  room?: LocalizedText;
  dimensions?: LocalizedText;
  boxContents?: LocalizedText;
  story?: LocalizedText;
  care?: LocalizedText;
  origin?: string;
  weightGrams?: number;
  seo?: {
    title?: LocalizedText;
    description?: LocalizedText;
  };
  reviews?: ProductReview[];
  offerId: string;
  seedSource?: string;
  lastOrderId?: string;
  featuredRank?: number;
  status: 'draft' | 'live' | 'archived';
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreSettings {
  supportEmail: string;
  whatsappNumber: string;
  phone: string;
  addressAr: string;
  addressEn: string;
  workingHoursAr: string;
  workingHoursEn: string;
  legalNameAr: string;
  legalNameEn: string;
  commercialRegister: string;
  taxId: string;
  freeShippingThresholdEgp: number;
  codFeeEgp: number;
  codMaxOrderEgp?: number;
  orderCutoffHourCairo?: number;
  shippingRatesEgp?: Record<DestinationCountry, number>;
  expressSurchargeEgp?: Record<DestinationCountry, number>;
  instaPayHandle: string;
  walletNumber: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  title: LocalizedText;
  image: string;
  variantId: string;
  variantLabel: LocalizedText;
  qty: number;
  unitPrice: number;
  deliveryMinDays: number;
  deliveryMaxDays: number;
  maxStock: number;
}

export interface OrderCustomer {
  name: string;
  email?: string;
  phone: string;
  address: string;
  city: string;
  governorate: string;
  deliveryNotes?: string;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  qty: number;
  unitPrice: number;
}

export interface OrderEvent {
  at: string;
  from: string;
  to: string;
  actor: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  locale: Locale;
  currency: 'EGP';
  displayCurrency?: CurrencyCode;
  displayTotal?: number;
  destinationCountry?: DestinationCountry;
  shippingMethod?: ShippingMethod;
  phoneLast4?: string;
  trackingToken?: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  codFee: number;
  total: number;
  paymentMethod: 'cod' | 'card' | 'instapay' | 'wallet';
  paymentStatus: string;
  transferReceipt?: string;
  transferRef?: string;
  customer: OrderCustomer;
  promisedDeliveryDate: string;
  status: OrderStatus;
  idempotencyKey: string;
  supplierOrderIds: string[];
  tracking: {
    carrier: string;
    number: string;
    url: string;
  };
  costSnapshot: {
    unitCostUsd: number;
    shipCostUsd: number;
    gatewayFeeEgp: number;
    codFeeEgp: number;
  };
}

export type PaymentDisplayStatusKey =
  | 'card_paid'
  | 'card_failed'
  | 'card_pending'
  | 'instapay_pending'
  | 'wallet_pending'
  | 'cod_pending'
  | 'pending'
  | 'paid'
  | 'failed';

export interface OrderTrackingProjection {
  orderNumber: string;
  orderId: string;
  trackingToken?: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: 'cod' | 'card' | 'instapay' | 'wallet';
  promisedDeliveryDate: string;
  destinationCountry: DestinationCountry;
  shippingMethod?: ShippingMethod;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
}

export interface DemandRequest {
  id: string;
  requesterName?: string;
  title: string;
  normalizedKey?: string;
  category: string;
  notes: string;
  destinationCountry: DestinationCountry;
  budgetEgp: number;
  budgetRange?: string;
  contact: string;
  referenceUrl?: string;
  referenceImage?: string;
  locale: Locale;
  status: 'open' | 'reviewing' | 'sourced' | 'closed';
  createdAt: string;
}

export interface RankedDemandGroup {
  normalizedKey: string;
  title: string;
  category: string;
  count: number;
  latestAt: string;
  requests: DemandRequest[];
}

export interface Supplier {
  id: string;
  name: string;
  country: string;
  phone: string;
  whitelisted: boolean;
  leadTimeDays: number;
  returnWindowDays: number;
  paymentTerms: string;
  createdAt: string;
}

export interface GuardrailsSettings {
  dailyCapUsd: number;
  perOrderCapUsd: number;
  autoRefundMaxEgp: number;
  marginFloorPct: number;
  adTestDailyUsd: number;
  killWindowDays: [number, number];
  scaleStepPct: [number, number];
  mode: 'dry_run' | 'supervised' | 'autonomous';
  halt: boolean;
  updatedAt: string;
}

export interface AgentCandidate {
  supplierId: string;
  supplierName: string;
  country: string;
  productTitle: string;
  unitCostUsd: number;
  shipCostUsd: number;
  totalCostUsd: number;
  estimatedShippingDays: number;
  source: 'whitelisted_catalog' | 'gemini_research';
  url?: string;
  notes: string;
}

export interface AgentSpend {
  id: string;
  at: string;
  dayKey: string;
  itemTitle: string;
  demandId?: string;
  orderNumber?: string;
  supplierId: string;
  supplierName: string;
  unitCostUsd: number;
  shipCostUsd: number;
  totalUsd: number;
  estimatedShippingDays: number;
  destinationCountry: DestinationCountry;
  reason: string;
  status: 'completed' | 'rejected_cap' | 'failed';
  actorEmail: string;
}

export interface PurchaseOutcome {
  id: string;
  at: string;
  spendId: string;
  supplierId: string;
  supplierName: string;
  itemTitle: string;
  arrived: boolean;
  promisedDays: number;
  actualDays: number;
  qualityAcceptable: boolean;
  customerComplained: boolean;
  notes: string;
  actorEmail: string;
}

export interface SupplierRule {
  supplierId: string;
  supplierName: string;
  score: number;
  priorityWeight: number;
  blocked: boolean;
  reason: string;
  updatedAt: string;
}

export interface RuleChange {
  id: string;
  at: string;
  supplierId: string;
  supplierName: string;
  ruleSummary: string;
  before: SupplierRule | null;
  after: SupplierRule;
  reverted: boolean;
  revertedAt?: string;
  actorEmail: string;
}
