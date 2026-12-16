'use client';

import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function detectStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return Boolean(mediaStandalone || iosStandalone);
}

export function detectIosBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' &&
      window.navigator.maxTouchPoints > 1)
  );
}

interface PWAInstallStoreState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIos: boolean;
}

let storeState: PWAInstallStoreState = {
  deferredPrompt: null,
  isInstalled: false,
  isIos: false,
};

let listenersInitialized = false;
const subscribers = new Set<(state: PWAInstallStoreState) => void>();

function notifySubscribers() {
  for (const listener of subscribers) {
    listener(storeState);
  }
}

function updateStore(partial: Partial<PWAInstallStoreState>) {
  storeState = { ...storeState, ...partial };
  notifySubscribers();
}

function initWindowListeners() {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  storeState = {
    ...storeState,
    isInstalled: detectStandaloneMode(),
    isIos: detectIosBrowser(),
  };

  const mql =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)')
      : null;

  const handleDisplayModeChange = (e: MediaQueryListEvent) => {
    if (e.matches) {
      updateStore({ isInstalled: true, deferredPrompt: null });
    }
  };

  const handleBeforeInstallPrompt = (e: Event) => {
    e.preventDefault();
    if (detectStandaloneMode()) {
      updateStore({ isInstalled: true, deferredPrompt: null });
      return;
    }
    updateStore({ deferredPrompt: e as BeforeInstallPromptEvent });
  };

  const handleAppInstalled = () => {
    updateStore({ isInstalled: true, deferredPrompt: null });
  };

  mql?.addEventListener?.('change', handleDisplayModeChange);
  window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  window.addEventListener('appinstalled', handleAppInstalled);
}

export function usePWAInstall() {
  const [snapshot, setSnapshot] = useState<PWAInstallStoreState>({
    deferredPrompt: null,
    isInstalled: false,
    isIos: false,
  });
  const [iosSheetOpen, setIosSheetOpen] = useState(false);

  useEffect(() => {
    initWindowListeners();
    setSnapshot(storeState);

    const listener = (next: PWAInstallStoreState) => {
      setSnapshot(next);
      if (next.isInstalled) {
        setIosSheetOpen(false);
      }
    };
    subscribers.add(listener);
    return () => {
      subscribers.delete(listener);
    };
  }, []);

  const install = async () => {
    if (detectStandaloneMode()) {
      updateStore({ isInstalled: true, deferredPrompt: null });
      return false;
    }

    if (storeState.deferredPrompt) {
      try {
        await storeState.deferredPrompt.prompt();
        const { outcome } = await storeState.deferredPrompt.userChoice;
        if (outcome === 'accepted') {
          updateStore({ isInstalled: true, deferredPrompt: null });
          return true;
        }
      } catch {
        // Keep button visible if browser disallows re-prompting on dismissed event
      }
      return false;
    }

    if (storeState.isIos) {
      setIosSheetOpen(true);
    }
    return false;
  };

  return {
    isInstallable:
      !snapshot.isInstalled &&
      (Boolean(snapshot.deferredPrompt) || snapshot.isIos),
    isInstalled: snapshot.isInstalled,
    isIos: !snapshot.deferredPrompt && snapshot.isIos,
    iosSheetOpen,
    setIosSheetOpen,
    install,
  };
}
