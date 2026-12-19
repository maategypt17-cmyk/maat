import {
  calculateCodFeeEgp,
  calculateEffectiveShippingEgp,
  isCodEligible,
} from '@/lib/delivery';
import type {
  DestinationCountry,
  Order,
  ShippingMethod,
} from '@/types/maat';

export const MAX_CHECKOUT_LINE_ITEMS = 8;

export type PaymentDisplayStatusKey =
  | 'pending'
  | 'card_paid'
  | 'card_failed'
  | 'card_pending'
  | 'instapay_pending'
  | 'wallet_pending'
  | 'cod_pending';

export class InsufficientStockError extends Error {
  readonly productId: string;
  readonly variantId: string;
  readonly available: number;
  readonly requested: number;

  constructor(params: {
    productId: string;
    variantId: string;
    available: number;
    requested: number;
  }) {
    super(
      `Insufficient stock for ${params.productId}/${params.variantId}: requested ${params.requested}, available ${params.available}`,
    );
    this.name = 'InsufficientStockError';
    this.productId = params.productId;
    this.variantId = params.variantId;
    this.available = params.available;
    this.requested = params.requested;
  }
}

export class CheckoutIntegrityError extends Error {
  readonly code:
    | 'empty_cart'
    | 'too_many_items'
    | 'product_unavailable'
    | 'variant_unavailable'
    | 'invalid_quantity'
    | 'cod_ineligible';

  constructor(
    code:
      | 'empty_cart'
      | 'too_many_items'
      | 'product_unavailable'
      | 'variant_unavailable'
      | 'invalid_quantity'
      | 'cod_ineligible',
    message: string,
  ) {
    super(message);
    this.name = 'CheckoutIntegrityError';
    this.code = code;
  }
}

export interface AuthoritativeItemInput {
  productId: string;
  variantId: string;
  qty: number;
  unitPriceEgp: number;
}

export interface AuthoritativeOrderAmounts {
  subtotal: number;
  shipping: number;
  codFee: number;
  total: number;
}

export function computeAuthoritativeOrderAmounts(params: {
  items: AuthoritativeItemInput[];
  destinationCountry: DestinationCountry;
  shippingMethod: ShippingMethod;
  paymentMethod: Order['paymentMethod'];
  freeShippingThresholdEgp: number;
  codFeeOverrideEgp: number;
  shippingRatesEgp?: Partial<Record<DestinationCountry, number>>;
  expressSurchargeEgp?: Partial<Record<DestinationCountry, number>>;
}): AuthoritativeOrderAmounts {
  const {
    items,
    destinationCountry,
    shippingMethod,
    paymentMethod,
    freeShippingThresholdEgp,
    codFeeOverrideEgp,
    shippingRatesEgp,
    expressSurchargeEgp,
  } = params;

  if (items.length === 0) {
    throw new CheckoutIntegrityError('empty_cart', 'Cart cannot be empty');
  }
  if (items.length > MAX_CHECKOUT_LINE_ITEMS) {
    throw new CheckoutIntegrityError(
      'too_many_items',
      `Checkout supports up to ${MAX_CHECKOUT_LINE_ITEMS} line items`,
    );
  }
  if (paymentMethod === 'cod' && !isCodEligible(destinationCountry)) {
    throw new CheckoutIntegrityError(
      'cod_ineligible',
      'Cash on delivery is only available within Egypt',
    );
  }

  let subtotal = 0;
  for (const item of items) {
    const qty = Math.round(item.qty);
    if (!Number.isFinite(qty) || qty < 1 || qty > 50 || qty !== item.qty) {
      throw new CheckoutIntegrityError(
        'invalid_quantity',
        `Invalid quantity for ${item.productId}`,
      );
    }
    if (!Number.isFinite(item.unitPriceEgp) || item.unitPriceEgp <= 0) {
      throw new CheckoutIntegrityError(
        'product_unavailable',
        `Invalid unit price for ${item.productId}`,
      );
    }
    subtotal += item.unitPriceEgp * qty;
  }

  const shipping = calculateEffectiveShippingEgp(
    destinationCountry,
    shippingMethod,
    subtotal,
    freeShippingThresholdEgp,
    shippingRatesEgp,
    expressSurchargeEgp,
  );
  const codFee = calculateCodFeeEgp(
    destinationCountry,
    paymentMethod,
    codFeeOverrideEgp,
  );
  const total = subtotal + shipping + codFee;

  return {
    subtotal,
    shipping,
    codFee,
    total,
  };
}

export function resolvePaymentStatusKey(
  paymentMethod: Order['paymentMethod'],
  paymentStatus: string,
): PaymentDisplayStatusKey {
  const normalized = paymentStatus.trim().toLowerCase();

  if (normalized === 'paid' || normalized === 'card_paid') {
    return 'card_paid';
  }
  if (normalized === 'failed' || normalized === 'card_failed') {
    return 'card_failed';
  }
  if (normalized === 'card_pending') {
    return 'card_pending';
  }
  if (normalized === 'instapay_pending') {
    return 'instapay_pending';
  }
  if (normalized === 'wallet_pending') {
    return 'wallet_pending';
  }
  if (normalized === 'cod_pending') {
    return 'cod_pending';
  }

  switch (paymentMethod) {
    case 'card':
      return 'card_pending';
    case 'instapay':
      return 'instapay_pending';
    case 'wallet':
      return 'wallet_pending';
    case 'cod':
    default:
      return 'cod_pending';
  }
}

export function isValidOrderNumberFormat(orderNumber: string): boolean {
  return /^MAAT-\d{8}-[A-Z0-9]{10}$/.test(orderNumber.trim());
}

export function isValidTrackingTokenFormat(token: string): boolean {
  return /^[A-Za-z0-9]{16,40}$/.test(token.trim());
}
