'use client';

import { useEffect, useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import {
  onAuthStateChanged,
  signInWithPopup,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import {
  getCustomerProfile,
  saveCustomerProfile,
  listCustomerAddresses,
  saveCustomerAddress,
  deleteCustomerAddress,
  listCustomerOrders,
  type CustomerAddress,
} from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import { useStore } from '@/components/StoreProvider';
import type { Order, DestinationCountry } from '@/types/maat';
import { SHORTEST_MARKETS_FIRST } from '@/lib/delivery';

export default function AccountPage() {
  const t = useTranslations('account');
  const tAuth = useTranslations('auth');
  const tDest = useTranslations('destinations');
  const tTrack = useTranslations('tracking');
  const { locale, currency, rates } = useStore();

  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth form states
  const [emailInput, setEmailInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [sendingLink, setSendingLink] = useState(false);

  // Profile & Data states
  const [phoneInput, setPhoneInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [phoneSavedMsg, setPhoneSavedMsg] = useState(false);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Address modal/form state
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine, setAddrLine] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrGov, setAddrGov] = useState<DestinationCountry>('EG_CAIRO');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [, startTransition] = useTransition();

  // Handle email link sign-in on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && isSignInWithEmailLink(auth, window.location.href)) {
      let email = window.localStorage.getItem('emailForSignIn');
      if (!email) {
        email = window.prompt(t('emailConfirmPrompt')) || '';
      }
      if (email) {
        signInWithEmailLink(auth, email, window.location.href)
          .then(() => {
            window.localStorage.removeItem('emailForSignIn');
            window.history.replaceState({}, document.title, window.location.pathname);
          })
          .catch((err) => {
            setAuthError(err instanceof Error ? err.message : tAuth('invalidEmail'));
          });
      }
    }
  }, [t, tAuth]);

  // Auth state observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setLoadingAuth(false);
      if (u) {
        setDataLoading(true);
        try {
          const profile = await getCustomerProfile(u.uid);
          const initialName = profile?.name || u.displayName || '';
          const initialPhone = profile?.phone || u.phoneNumber || '';
          setNameInput(initialName);
          setPhoneInput(initialPhone);

          // If no profile yet, save initial
          if (!profile && u.email) {
            await saveCustomerProfile(u.uid, {
              email: u.email,
              name: initialName,
              phone: initialPhone,
            });
          }

          const [addrs, custOrders] = await Promise.all([
            listCustomerAddresses(u.uid),
            listCustomerOrders(u.uid),
          ]);
          setAddresses(addrs);
          setOrders(custOrders);
        } catch (err) {
          console.error(err);
        } finally {
          setDataLoading(false);
        }
      } else {
        setAddresses([]);
        setOrders([]);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
      setAuthError(tAuth('invalidEmail'));
    }
  };

  const handleEmailLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailInput.trim())) {
      setAuthError(tAuth('invalidEmail'));
      return;
    }

    setSendingLink(true);
    try {
      const actionCodeSettings = {
        url: window.location.origin + window.location.pathname,
        handleCodeInApp: true,
      };
      await sendSignInLinkToEmail(auth, emailInput.trim(), actionCodeSettings);
      window.localStorage.setItem('emailForSignIn', emailInput.trim());
      setAuthSuccess(tAuth('linkSent'));
    } catch (err) {
      console.error(err);
      setAuthError(tAuth('invalidEmail'));
    } finally {
      setSendingLink(false);
    }
  };

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await saveCustomerProfile(user.uid, {
        email: user.email || '',
        name: nameInput || user.displayName || '',
        phone: phoneInput,
      });
      setPhoneSavedMsg(true);
      setTimeout(() => setPhoneSavedMsg(false), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await saveCustomerAddress(user.uid, {
        id: editingAddressId || undefined,
        name: addrName,
        phone: addrPhone,
        address: addrLine,
        city: addrCity,
        governorate: addrGov,
        isDefault: addrIsDefault,
      });
      const updated = await listCustomerAddresses(user.uid);
      setAddresses(updated);
      setShowAddressForm(false);
      setEditingAddressId(null);
      setAddrName('');
      setAddrPhone('');
      setAddrLine('');
      setAddrCity('');
      setAddrGov('EG_CAIRO');
      setAddrIsDefault(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!user) return;
    try {
      await deleteCustomerAddress(user.uid, addressId);
      const updated = await listCustomerAddresses(user.uid);
      setAddresses(updated);
    } catch (err) {
      console.error(err);
    }
  };

  if (!mounted || loadingAuth) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-20 text-center text-[14px] text-[#5A554C]">
        {t('loading')}
      </div>
    );
  }

  // SIGNED OUT STATE: Exactly one card with Google sign-in and email link
  if (!user) {
    return (
      <div className="mx-auto max-w-[560px] px-4 sm:px-8 py-16 sm:py-24">
        <div className="border border-[rgba(23,22,20,0.18)] bg-[#F6F2EA] p-8 sm:p-10 space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="font-display text-[28px] font-normal text-[#171614]">
              {t('title')}
            </h1>
            <p className="text-[14px] text-[#5A554C]">
              {tAuth('emailPrompt')}
            </p>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="w-full h-13 border border-[#171614] bg-[#171614] text-[#F6F2EA] text-[15px] font-normal flex items-center justify-center gap-3 maat-transition hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#785A32]"
            >
              <span>{tAuth('googleBtn')}</span>
            </button>

            <div className="flex items-center gap-4 text-[13px] text-[#5A554C] py-2">
              <div className="flex-1 h-px bg-[rgba(23,22,20,0.15)]" />
              <span>{t('or')}</span>
              <div className="flex-1 h-px bg-[rgba(23,22,20,0.15)]" />
            </div>

            <form onSubmit={handleEmailLinkSubmit} className="space-y-4">
              <label className="block space-y-1.5 text-[13px]">
                <span className="text-[#5A554C]">{tAuth('emailTitle')}</span>
                <input
                  type="email"
                  required
                  placeholder={tAuth('emailPlaceholder')}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614] focus-visible:outline-2 focus-visible:outline-[#785A32]"
                />
              </label>

              {authError && (
                <p role="alert" className="text-[13px] text-[#8B2E2E]">
                  {authError}
                </p>
              )}

              {authSuccess && (
                <p role="status" className="text-[13px] text-[#2E6B4E]">
                  {authSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={sendingLink}
                className="w-full h-12 border border-[rgba(23,22,20,0.22)] text-[#171614] text-[14px] font-normal hover:border-[#171614] maat-transition cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#785A32]"
              >
                {sendingLink ? '...' : tAuth('sendLink')}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // SIGNED IN STATE
  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[rgba(23,22,20,0.14)] pb-6">
        <div>
          <h1 className="font-display text-[32px] font-normal text-[#171614]">
            {t('title')}
          </h1>
          <p className="text-[14px] text-[#5A554C] mt-1">
            {t('signedInAs')}: <strong className="text-[#171614]">{user.email || user.uid}</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="self-start sm:self-auto min-h-[40px] px-4 border border-[rgba(23,22,20,0.22)] text-[13px] text-[#171614] hover:border-[#171614] maat-transition cursor-pointer"
        >
          {t('signOut')}
        </button>
      </div>

      {/* Editable Phone Number Profile */}
      <section className="border border-[rgba(23,22,20,0.14)] p-6 space-y-4">
        <h2 className="text-[16px] font-normal text-[#171614]">{t('profileTitle')}</h2>
        <form onSubmit={handleSavePhone} className="space-y-4 max-w-md">
          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('phone')}</span>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+20 100 000 0000"
              className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
            />
          </label>
          <div className="flex items-center gap-4">
            <button
              type="submit"
              className="h-11 px-6 bg-[#171614] text-[#F6F2EA] text-[13px] hover:opacity-90 maat-transition cursor-pointer"
            >
              {t('savePhone')}
            </button>
            {phoneSavedMsg && (
              <span className="text-[13px] text-[#2E6B4E]">{t('phoneSaved')}</span>
            )}
          </div>
        </form>
      </section>

      {/* Saved Delivery Addresses */}
      <section className="border border-[rgba(23,22,20,0.14)] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-normal text-[#171614]">{t('addressesTitle')}</h2>
          <button
            type="button"
            onClick={() => {
              setEditingAddressId(null);
              setAddrName(nameInput || user.displayName || '');
              setAddrPhone(phoneInput);
              setAddrLine('');
              setAddrCity('');
              setAddrGov('EG_CAIRO');
              setAddrIsDefault(addresses.length === 0);
              setShowAddressForm(true);
            }}
            className="min-h-[40px] px-3 border border-[#171614] text-[13px] text-[#171614] hover:bg-[#171614] hover:text-[#F6F2EA] maat-transition cursor-pointer"
          >
            {t('addAddress')}
          </button>
        </div>

        {showAddressForm && (
          <form onSubmit={handleSaveAddress} className="border border-[rgba(23,22,20,0.2)] p-5 space-y-4 bg-[#EFEAE0]/30">
            <h3 className="text-[14px] font-semibold text-[#171614]">
              {editingAddressId ? t('editAddress') : t('addAddress')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1 text-[13px]">
                <span className="text-[#5A554C]">{t('fullName')}</span>
                <input
                  type="text"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px]"
                />
              </label>
              <label className="block space-y-1 text-[13px]">
                <span className="text-[#5A554C]">{t('phone')}</span>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px]"
                />
              </label>
            </div>
            <label className="block space-y-1 text-[13px]">
              <span className="text-[#5A554C]">{t('addressLine')}</span>
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px]"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1 text-[13px]">
                <span className="text-[#5A554C]">{t('city')}</span>
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px]"
                />
              </label>
              <label className="block space-y-1 text-[13px]">
                <span className="text-[#5A554C]">{t('governorate')}</span>
                <select
                  value={addrGov}
                  onChange={(e) => setAddrGov(e.target.value as DestinationCountry)}
                  className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px]"
                >
                  {SHORTEST_MARKETS_FIRST.map((d) => (
                    <option key={d} value={d}>
                      {tDest(d)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center pt-5">
                <label className="flex items-center gap-2 text-[13px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrIsDefault}
                    onChange={(e) => setAddrIsDefault(e.target.checked)}
                  />
                  <span>{t('setDefault')}</span>
                </label>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="h-10 px-5 bg-[#171614] text-[#F6F2EA] text-[13px] hover:opacity-90 cursor-pointer"
              >
                {t('saveAddress')}
              </button>
              <button
                type="button"
                onClick={() => setShowAddressForm(false)}
                className="h-10 px-4 border border-[rgba(23,22,20,0.2)] text-[13px] cursor-pointer"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p className="text-[14px] text-[#5A554C]">{t('noAddresses')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="border border-[rgba(23,22,20,0.14)] p-4 space-y-2 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#171614]">{addr.name}</span>
                  {addr.isDefault && (
                    <span className="text-[11px] bg-[#171614] text-[#F6F2EA] px-2 py-0.5">
                      {t('defaultLabel')}
                    </span>
                  )}
                </div>
                <p className="text-[#5A554C]">{addr.address}, {addr.city}</p>
                <p className="text-[#5A554C]">{tDest(addr.governorate as DestinationCountry)} · {addr.phone}</p>
                <div className="flex items-center gap-3 pt-2 border-t border-[rgba(23,22,20,0.08)]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAddressId(addr.id);
                      setAddrName(addr.name);
                      setAddrPhone(addr.phone);
                      setAddrLine(addr.address);
                      setAddrCity(addr.city);
                      setAddrGov(addr.governorate as DestinationCountry);
                      setAddrIsDefault(addr.isDefault);
                      setShowAddressForm(true);
                    }}
                    className="text-[#171614] underline cursor-pointer"
                  >
                    {t('editAddress')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="text-[#8B2E2E] underline cursor-pointer"
                  >
                    {t('deleteAddress')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Customer Order History (Read-only) */}
      <section className="border border-[rgba(23,22,20,0.14)] p-6 space-y-6">
        <h2 className="text-[16px] font-normal text-[#171614]">{t('ordersTitle')}</h2>
        {dataLoading ? (
          <p className="text-[14px] text-[#5A554C]">{t('loadingOrders')}</p>
        ) : orders.length === 0 ? (
          <p className="text-[14px] text-[#5A554C]">{t('noOrders')}</p>
        ) : (
          <div className="divide-y divide-[rgba(23,22,20,0.14)]">
            {orders.map((ord) => (
              <div key={ord.id} className="py-4 space-y-2 text-[13px]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#171614] tabular-nums">{ord.orderNumber}</span>
                    <span className="text-[#5A554C]">
                      ({new Date(ord.createdAt).toLocaleDateString(
                        locale === 'ar' ? 'ar-EG' : 'en-GB',
                      )})
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 border border-[rgba(23,22,20,0.2)] text-[12px]">
                      {tTrack(`status.${ord.status}` as never)}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatMoney(ord.total, currency, locale, rates)}
                    </span>
                  </div>
                </div>
                <p className="text-[#5A554C]">
                  {ord.customer.name} · {ord.customer.address}, {ord.customer.city} ({ord.customer.phone})
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
