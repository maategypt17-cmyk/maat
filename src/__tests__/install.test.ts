import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectIosBrowser, detectStandaloneMode } from '../hooks/usePWAInstall';

describe('PWA Install detection helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stays hidden (detects installed) when display-mode: standalone matches', () => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: true }),
      navigator: { userAgent: 'Mozilla/5.0', standalone: false },
    });
    expect(detectStandaloneMode()).toBe(true);
  });

  it('stays hidden (detects installed) when navigator.standalone is true on iOS', () => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: false }),
      navigator: {
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)',
        standalone: true,
      },
    });
    expect(detectStandaloneMode()).toBe(true);
  });

  it('returns false when not installed and detects iOS Safari correctly', () => {
    vi.stubGlobal('window', {
      matchMedia: vi.fn().mockReturnValue({ matches: false }),
      navigator: {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15',
        platform: 'iPhone',
        maxTouchPoints: 5,
        standalone: false,
      },
    });
    expect(detectStandaloneMode()).toBe(false);
    expect(detectIosBrowser()).toBe(true);
  });
});
