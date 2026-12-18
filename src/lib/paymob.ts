import crypto from 'node:crypto';

export const PAYMOB_HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

export function hasPaymobConfig(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return Boolean(
    env.PAYMOB_API_KEY?.trim() &&
      env.PAYMOB_INTEGRATION_ID?.trim() &&
      env.PAYMOB_IFRAME_ID?.trim() &&
      env.PAYMOB_HMAC_SECRET?.trim(),
  );
}

export function buildPaymobIframeUrl(
  iframeId: string,
  paymentToken: string,
): string {
  return `https://accept.paymob.com/api/acceptance/iframes/${encodeURIComponent(iframeId)}?payment_token=${encodeURIComponent(paymentToken)}`;
}

export function computePaymobHmac(
  params: Record<string, string>,
  hmacSecret: string,
): string {
  const concatenated = PAYMOB_HMAC_FIELDS.map((field) => {
    if (field === 'order') {
      return params['order'] ?? params['order.id'] ?? '';
    }
    return params[field] ?? '';
  }).join('');

  return crypto
    .createHmac('sha512', hmacSecret)
    .update(concatenated)
    .digest('hex');
}

export function verifyPaymobHmac(
  params: Record<string, string>,
  providedHmac: string,
  hmacSecret: string,
): boolean {
  const cleanProvided = providedHmac.trim().toLowerCase();
  if (!/^[a-f0-9]{128}$/.test(cleanProvided) || !hmacSecret) {
    return false;
  }
  const expected = computePaymobHmac(params, hmacSecret).toLowerCase();
  const a = Buffer.from(cleanProvided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
