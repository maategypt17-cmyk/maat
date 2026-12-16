export type Locale = 'ar' | 'en';

export type CurrencyCode = 'EGP' | 'USD' | 'SAR' | 'AED';

export type DestinationCountry =
  | 'EG_CAIRO'
  | 'EG_OTHER'
  | 'SA'
  | 'AE'
  | 'INTL';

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

export interface Product {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  category: string;
  priceEgp: number;
  images: string[];
  variants: ProductVariant[];
  deliveryMinDays: number;
  deliveryMaxDays: number;
  material?: LocalizedText;
  dimensions?: LocalizedText;
  boxContents?: LocalizedText;
  reviews?: ProductReview[];
  offerId: string;
  featuredRank?: number;
  status: 'draft' | 'live' | 'archived';
  createdAt?: string;
  updatedAt?: string;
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
  phone: string;
  address: string;
  city: string;
  governorate: string;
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
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  codFee: number;
  total: number;
  paymentMethod: 'cod' | 'card';
  paymentStatus: string;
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

export interface OrderTrackingProjection {
  orderNumber: string;
  orderId: string;
  status: OrderStatus;
  paymentStatus: string;
  paymentMethod: 'cod' | 'card';
  promisedDeliveryDate: string;
  destinationCountry: DestinationCountry;
  carrier: string;
  trackingNumber: string;
  trackingUrl: string;
  createdAt: string;
  updatedAt: string;
  events: OrderEvent[];
}

export interface DemandRequest {
  id: string;
  title: string;
  category: string;
  notes: string;
  destinationCountry: DestinationCountry;
  budgetEgp: number;
  contact: string;
  referenceUrl?: string;
  locale: Locale;
  status: 'open' | 'reviewing' | 'sourced' | 'closed';
  createdAt: string;
}
