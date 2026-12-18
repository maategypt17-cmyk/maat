import { NextResponse } from 'next/server';
import {
  checkSlidingWindowRateLimit,
  extractClientIp,
  type RateLimitScope,
} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: { scope?: unknown } = {};
  try {
    body = (await request.json()) as { scope?: unknown };
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const scope = body.scope;
  if (scope !== 'demands' && scope !== 'newsletter') {
    return NextResponse.json({ error: 'INVALID_SCOPE' }, { status: 400 });
  }

  const ip = extractClientIp(request);
  const result = checkSlidingWindowRateLimit(scope as RateLimitScope, ip);

  if (!result.allowed) {
    return NextResponse.json(
      {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: result.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Retry-After': String(result.retryAfterSeconds),
        },
      },
    );
  }

  return NextResponse.json({
    allowed: true,
    remaining: result.remaining,
    retryAfterSeconds: 0,
  });
}
