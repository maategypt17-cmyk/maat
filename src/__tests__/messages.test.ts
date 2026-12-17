import { describe, expect, it } from 'vitest';
import arMessages from '../../messages/ar.json';
import enMessages from '../../messages/en.json';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

function collectValues(obj: Record<string, unknown>): string[] {
  const vals: string[] = [];
  for (const v of Object.values(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      vals.push(...collectValues(v as Record<string, unknown>));
    } else if (typeof v === 'string') {
      vals.push(v);
    }
  }
  return vals;
}

describe('Bilingual message catalogs', () => {
  it('have identical keys in ar.json and en.json with non-empty values', () => {
    const arKeys = flattenKeys(arMessages as Record<string, unknown>);
    const enKeys = flattenKeys(enMessages as Record<string, unknown>);
    expect(arKeys).toEqual(enKeys);

    const arEmpty = collectValues(arMessages as Record<string, unknown>).filter(
      (v) => v.trim().length === 0,
    );
    const enEmpty = collectValues(enMessages as Record<string, unknown>).filter(
      (v) => v.trim().length === 0,
    );
    expect(arEmpty).toEqual([]);
    expect(enEmpty).toEqual([]);
  });

  it('enforce privacy policy parity across Arabic and English', () => {
    expect(arMessages.policies.privacyBody).toContain('لا تُباع');
    expect(enMessages.policies.privacyBody.toLowerCase()).toContain(
      'do not sell',
    );
  });

  it('contain no forbidden pre-order, lorem, or countdown strings', () => {
    const allText = [
      ...collectValues(arMessages as Record<string, unknown>),
      ...collectValues(enMessages as Record<string, unknown>),
    ]
      .join(' ')
      .toLowerCase();

    expect(allText).not.toContain('pre-order');
    expect(allText).not.toContain('notify me');
    expect(allText).not.toContain('ships in');
    expect(allText).not.toContain('lorem');
    expect(allText).not.toContain('coming soon');
  });
});
