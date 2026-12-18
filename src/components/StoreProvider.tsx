'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  CURRENCY_RATES_FROM_EGP,
  type LiveRatesPayload,
} from '@/lib/currency';
import { ServiceWorkerRegistrar } from './ServiceWorkerRegistrar';
import { DEFAULT_STORE_SETTINGS } from '@/lib/store-settings';
import type {
  CartItem,
  CurrencyCode,
  DestinationCountry,
  Locale,
  ShippingMethod,
  StoreSettings,
} from '@/types/maat';

interface StoreContextValue {
  locale: Locale;
  currency: CurrencyCode;
  currencyReady: boolean;
  setCurrency: (currency: CurrencyCode) => void;
  rates: Record<CurrencyCode, number>;
  rateSource: 'live_fx' | 'fallback';
  paymobConnected: boolean;
  destination: DestinationCountry;
  setDestination: (destination: DestinationCountry) => void;
  shippingMethod: ShippingMethod;
  setShippingMethod: (method: ShippingMethod) => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  updateCartQty: (productId: string, variantId: string, qty: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  bagCount: number;
  authReady: boolean;
  user: User | null;
  settings: StoreSettings;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'maat_bag_v1';
const CURRENCY_STORAGE_KEY = 'maat_currency_v1';
const DESTINATION_STORAGE_KEY = 'maat_destination_v1';
const SHIPPING_METHOD_STORAGE_KEY = 'maat_ship_method_v1';

export function StoreProvider({
  children,
  locale,
  initialSettings,
}: {
  children: React.ReactNode;
  locale: Locale;
  initialSettings?: StoreSettings;
}) {
  const settings = initialSettings ?? DEFAULT_STORE_SETTINGS;
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currency, setCurrencyState] = useState<CurrencyCode>('EGP');
  const [currencyReady, setCurrencyReady] = useState(false);
  const [rates, setRates] = useState<Record<CurrencyCode, number>>(
    CURRENCY_RATES_FROM_EGP,
  );
  const [rateSource, setRateSource] = useState<'live_fx' | 'fallback'>(
    'fallback',
  );
  const [paymobConnected, setPaymobConnected] = useState(false);
  const [destination, setDestinationState] =
    useState<DestinationCountry>('EG_CAIRO');
  const [shippingMethod, setShippingMethodState] =
    useState<ShippingMethod>('standard');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      }
      const savedCurrency = localStorage.getItem(
        CURRENCY_STORAGE_KEY,
      ) as CurrencyCode | null;
      if (
        savedCurrency &&
        ['EGP', 'USD', 'SAR', 'AED'].includes(savedCurrency)
      ) {
        setCurrencyState(savedCurrency);
      }
      const savedDestination = localStorage.getItem(
        DESTINATION_STORAGE_KEY,
      ) as DestinationCountry | null;
      if (
        savedDestination &&
        ['EG_CAIRO', 'EG_OTHER', 'AE', 'SA', 'INTL'].includes(savedDestination)
      ) {
        setDestinationState(savedDestination);
      }
      const savedMethod = localStorage.getItem(
        SHIPPING_METHOD_STORAGE_KEY,
      ) as ShippingMethod | null;
      if (savedMethod && ['standard', 'express'].includes(savedMethod)) {
        setShippingMethodState(savedMethod);
      }
    } catch {
      // Ignore storage access failures
    } finally {
      setCurrencyReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/rates')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveRatesPayload | null) => {
        if (active && data?.rates) {
          setRates(data.rates);
          setRateSource(data.source);
        }
      })
      .catch(() => {
        // Keep fallback rates
      });

    fetch('/api/payment/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { paymobConnected?: boolean } | null) => {
        if (active && typeof data?.paymobConnected === 'boolean') {
          setPaymobConnected(data.paymobConnected);
        }
      })
      .catch(() => {
        // Keep disconnected default
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const setCurrency = (next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const setDestination = (next: DestinationCountry) => {
    setDestinationState(next);
    try {
      localStorage.setItem(DESTINATION_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const setShippingMethod = (next: ShippingMethod) => {
    setShippingMethodState(next);
    try {
      localStorage.setItem(SHIPPING_METHOD_STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  };

  const addToCart = (incoming: CartItem) => {
    const idx = cart.findIndex(
      (i) =>
        i.productId === incoming.productId && i.variantId === incoming.variantId,
    );
    if (idx >= 0) {
      const updated = cart.map((item, index) =>
        index === idx
          ? {
              ...item,
              qty: Math.min(item.qty + incoming.qty, Math.max(1, item.maxStock)),
            }
          : item,
      );
      persistCart(updated);
    } else {
      persistCart([...cart, incoming]);
    }
  };

  const updateCartQty = (productId: string, variantId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId, variantId);
      return;
    }
    persistCart(
      cart.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, qty: Math.min(qty, Math.max(1, item.maxStock)) }
          : item,
      ),
    );
  };

  const removeFromCart = (productId: string, variantId: string) => {
    persistCart(
      cart.filter(
        (item) => !(item.productId === productId && item.variantId === variantId),
      ),
    );
  };

  const clearCart = () => persistCart([]);

  const bagCount = cart.reduce((acc, item) => acc + item.qty, 0);

  return (
    <StoreContext.Provider
      value={{
        locale,
        currency,
        currencyReady,
        setCurrency,
        rates,
        rateSource,
        paymobConnected,
        destination,
        setDestination,
        shippingMethod,
        setShippingMethod,
        cart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        bagCount,
        authReady,
        user,
        settings,
      }}
    >
      <ServiceWorkerRegistrar />
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
