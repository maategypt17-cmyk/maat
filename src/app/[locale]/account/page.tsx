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
  submitVerifiedReview,
  type CustomerAddress,
} from '@/lib/store-service';
import { formatMoney, formatNumber } from '@/lib/currency';
import { useStore } from '@/components/StoreProvider';
import type { Order, DestinationCountry } from '@/types/maat';
import { SHORTEST_MARKETS_FIRST, formatFullDate } from '@/lib/delivery';

export default function AccountPage() {
  const t = useTranslations('account');
  const tAuth = useTranslations('auth');
  const tDest = useTranslations('destinations');
  const tTrack = useTranslations('tracking');
  const tRev = useTranslations('reviews');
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

  // Verified review state (delivered orders only)
  const [activeReviewKey, setActiveReviewKey] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewPhoto, setReviewPhoto] = useState<string>('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [submittedReviews, setSubmittedReviews] = useState<Record<string, boolean>>({});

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

  const handleReviewPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setReviewError('');
    const file = e.target.files?.[0];
    if (!file) {
      setReviewPhoto('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        if (dataUrl.length > 72000) {
          const smaller = canvas.toDataURL('image/jpeg', 0.42);
          if (smaller.length > 72000) {
            setReviewError(tRev('photoTooLarge'));
            return;
          }
          setReviewPhoto(smaller);
          return;
        }
        setReviewPhoto(dataUrl);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitReview = async (
    e: React.FormEvent,
    order: Order,
    productId: string,
    variantId: string,
  ) => {
    e.preventDefault();
    if (!user || reviewBusy) return;
    const key = `${order.id}_${productId}_${variantId}`;
    if (reviewComment.trim().length < 5) {
      setReviewError(tRev('commentTooShort'));
      return;
    }
    setReviewBusy(true);
    setReviewError('');
    try {
      await submitVerifiedReview({
        orderId: order.id,
        orderNumber: order.orderNumber,
        productId,
        variantId,
        customerId: user.uid,
        authorName: nameInput || order.customer.name || user.displayName || 'Customer',
        rating: reviewRating,
        comment: reviewComment.trim(),
        photoDataUrl: reviewPhoto || undefined,
      });
      setSubmittedReviews((prev) => ({ ...prev, [key]: true }));
      setActiveReviewKey(null);
      setReviewComment('');
      setReviewPhoto('');
      setReviewRating(5);
    } catch (err) {
      console.error(err);
      setReviewError(tRev('submitError'));
    } finally {
      setReviewBusy(false);
    }
  };

  if (!mounted || loadingAuth) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-24 text-center text-[15px] text-muted">
        {t('loading')}
      </div>
    );
  }

  // SIGNED OUT STATE: Clean hairline panel with Google sign-in and email link
  if (!user) {
    return (
      <div className="mx-auto max-w-[540px] px-4 sm:px-8 py-20 sm:py-28">
        <div className="border-t border-b border-gold bg-ivory py-12 space-y-9">
          <div className="space-y-2.5 text-center">
            <h1 className="font-display text-[32px] sm:text-[38px] font-normal text-green leading-[1.15]">
              {t('title')}
            </h1>
            <p className="text-[15px] text-muted">
              {tAuth('emailPrompt')}
            </p>
          </div>

          <div className="space-y-5">
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="maat-btn-primary w-full text-[15px] flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>{tAuth('googleBtn')}</span>
            </button>

            <div className="flex items-center gap-4 text-[13px] text-muted py-1">
              <div className="flex-1 h-px bg-line" />
              <span>{t('or')}</span>
              <div className="flex-1 h-px bg-line" />
            </div>

            <form onSubmit={handleEmailLinkSubmit} className="space-y-5">
              <label className="block space-y-1.5 text-[14px]">
                <span className="text-muted">{tAuth('emailTitle')}</span>
                <input
                  type="email"
                  required
                  placeholder={tAuth('emailPlaceholder')}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="maat-input"
                />
              </label>

              {authError && (
                <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                  {authError}
                </p>
              )}

              {authSuccess && (
                <p role="status" className="text-[13px] text-green border-s-2 border-gold ps-3">
                  {authSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={sendingLink}
                className="maat-btn-secondary w-full text-[14px] cursor-pointer disabled:opacity-50"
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
    <div className="mx-auto max-w-[960px] px-4 sm:px-8 py-12 sm:py-20 space-y-14">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[34px] sm:text-[42px] font-normal text-green leading-[1.15]">
            {t('title')}
          </h1>
          <p className="text-[15px] text-muted mt-1">
            {t('signedInAs')}: <span className="text-green">{user.email || user.uid}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOut(auth)}
          className="maat-btn-secondary self-start sm:self-auto min-h-[42px] h-[42px] px-5 text-[14px] cursor-pointer"
        >
          {t('signOut')}
        </button>
      </div>

      {/* Editable Phone Number Profile */}
      <section className="border-b border-line pb-12 space-y-5">
        <h2 className="font-display text-[26px] font-normal text-green">{t('profileTitle')}</h2>
        <form onSubmit={handleSavePhone} className="space-y-5 max-w-md">
          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('phone')}</span>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+20 100 000 0000"
              className="maat-input"
            />
          </label>
          <div className="flex items-center gap-5">
            <button
              type="submit"
              className="maat-btn-primary px-7 text-[14px] cursor-pointer"
            >
              {t('savePhone')}
            </button>
            {phoneSavedMsg && (
              <span className="text-[14px] text-gold">{t('phoneSaved')}</span>
            )}
          </div>
        </form>
      </section>

      {/* Saved Delivery Addresses */}
      <section className="border-b border-line pb-12 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-[26px] font-normal text-green">{t('addressesTitle')}</h2>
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
            className="maat-btn-secondary min-h-[42px] h-[42px] px-5 text-[14px] cursor-pointer"
          >
            {t('addAddress')}
          </button>
        </div>

        {showAddressForm && (
          <form onSubmit={handleSaveAddress} className="border-t border-b border-gold py-6 space-y-5">
            <h3 className="font-display text-[22px] font-normal text-green">
              {editingAddressId ? t('editAddress') : t('addAddress')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <label className="block space-y-1.5 text-[14px]">
                <span className="text-muted">{t('fullName')}</span>
                <input
                  type="text"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="maat-input"
                />
              </label>
              <label className="block space-y-1.5 text-[14px]">
                <span className="text-muted">{t('phone')}</span>
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  className="maat-input"
                />
              </label>
            </div>
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('addressLine')}</span>
              <input
                type="text"
                required
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                className="maat-input"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <label className="block space-y-1.5 text-[14px]">
                <span className="text-muted">{t('city')}</span>
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="maat-input"
                />
              </label>
              <label className="block space-y-1.5 text-[14px]">
                <span className="text-muted">{t('governorate')}</span>
                <select
                  value={addrGov}
                  onChange={(e) => setAddrGov(e.target.value as DestinationCountry)}
                  className="maat-input bg-ivory text-ink"
                >
                  {SHORTEST_MARKETS_FIRST.map((d) => (
                    <option key={d} value={d}>
                      {tDest(d)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-end pb-3">
                <label className="flex items-center gap-2.5 text-[14px] text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addrIsDefault}
                    onChange={(e) => setAddrIsDefault(e.target.checked)}
                    className="accent-green"
                  />
                  <span>{t('setDefault')}</span>
                </label>
              </div>
            </div>
            <div className="flex items-center gap-4 pt-2">
              <button
                type="submit"
                className="maat-btn-primary px-7 text-[14px] cursor-pointer"
              >
                {t('saveAddress')}
              </button>
              <button
                type="button"
                onClick={() => setShowAddressForm(false)}
                className="maat-btn-secondary px-6 text-[14px] cursor-pointer"
              >
                {t('cancel')}
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <p className="text-[15px] text-muted">{t('noAddresses')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-2 divide-y divide-line md:divide-y-0">
            {addresses.map((addr) => (
              <div key={addr.id} className="py-5 md:border-b md:border-line space-y-2 text-[14px]">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-display text-[19px] text-green">{addr.name}</span>
                  {addr.isDefault && (
                    <span className="text-[12px] text-gold tracking-[0.06em]">
                      {t('defaultLabel')}
                    </span>
                  )}
                </div>
                <p className="text-muted">{addr.address}, {addr.city}</p>
                <p className="text-muted">{tDest(addr.governorate as DestinationCountry)} · {addr.phone}</p>
                <div className="flex items-center gap-5 pt-2">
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
                    className="text-green hover:text-gold underline maat-transition cursor-pointer"
                  >
                    {t('editAddress')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    className="text-muted hover:text-ink underline maat-transition cursor-pointer"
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
      <section className="space-y-6">
        <h2 className="font-display text-[26px] font-normal text-green">{t('ordersTitle')}</h2>
        {dataLoading ? (
          <p className="text-[15px] text-muted">{t('loadingOrders')}</p>
        ) : orders.length === 0 ? (
          <p className="text-[15px] text-muted">{t('noOrders')}</p>
        ) : (
          <div className="divide-y divide-line border-t border-b border-line">
            {orders.map((ord) => (
              <div key={ord.id} className="py-5 space-y-2 text-[14px]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-green tabular-nums">{ord.orderNumber}</span>
                    <span className="text-muted" suppressHydrationWarning>
                      ({formatFullDate(ord.createdAt, locale)})
                    </span>
                  </div>
                  <div className="flex items-center gap-5">
                    <span className="text-[13px] text-gold">
                      {tTrack(`status.${ord.status}` as never)}
                    </span>
                    <span className="text-green tabular-nums whitespace-nowrap" suppressHydrationWarning>
                      {formatMoney(ord.total, currency, locale, rates)}
                    </span>
                  </div>
                </div>
                <p className="text-muted">
                  {ord.customer.name} · {ord.customer.address}, {ord.customer.city} ({ord.customer.phone})
                </p>
                {ord.status === 'delivered' && ord.items.length > 0 && (
                  <div className="pt-3 border-t border-line/60 space-y-3">
                    {ord.items.map((item) => {
                      const itemKey = `${ord.id}_${item.productId}_${item.variantId}`;
                      const done = Boolean(submittedReviews[itemKey]);
                      const isOpen = activeReviewKey === itemKey;
                      return (
                        <div key={itemKey} className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                            <span className="text-ink">
                              {item.productId} ({item.variantId}) × {formatNumber(item.qty, locale)}
                            </span>
                            {done ? (
                              <span className="text-gold">{tRev('submittedNotice')}</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveReviewKey(isOpen ? null : itemKey);
                                  setReviewError('');
                                }}
                                className="text-green border-b border-green hover:text-gold hover:border-gold maat-transition cursor-pointer"
                              >
                                {isOpen ? t('cancel') : tRev('writeReview')}
                              </button>
                            )}
                          </div>
                          {isOpen && !done && (
                            <form
                              onSubmit={(e) =>
                                void handleSubmitReview(e, ord, item.productId, item.variantId)
                              }
                              className="border-t border-b border-gold py-4 space-y-3"
                            >
                              <label className="block space-y-1 text-[13px]">
                                <span className="text-muted">{tRev('ratingLabel')}</span>
                                <select
                                  value={reviewRating}
                                  onChange={(e) => setReviewRating(Number(e.target.value))}
                                  className="maat-input bg-ivory text-ink max-w-[160px]"
                                >
                                  {[5, 4, 3, 2, 1].map((n) => (
                                    <option key={n} value={n}>
                                      {formatNumber(n, locale)} / {formatNumber(5, locale)}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="block space-y-1 text-[13px]">
                                <span className="text-muted">{tRev('commentLabel')}</span>
                                <textarea
                                  required
                                  minLength={5}
                                  maxLength={1200}
                                  rows={3}
                                  value={reviewComment}
                                  onChange={(e) => setReviewComment(e.target.value)}
                                  className="maat-input h-auto py-2"
                                />
                              </label>
                              <label className="block space-y-1 text-[13px]">
                                <span className="text-muted">{tRev('photoOptional')}</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleReviewPhotoChange}
                                  className="w-full py-2 text-[13px] file:me-3 file:border file:border-green file:bg-transparent file:px-3 file:py-1 file:text-green file:cursor-pointer"
                                />
                              </label>
                              {reviewPhoto && (
                                <div className="flex items-center gap-3">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={reviewPhoto}
                                    alt={tRev('photoOptional')}
                                    className="w-16 h-16 object-cover border border-line"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setReviewPhoto('')}
                                    className="text-[12px] text-muted underline cursor-pointer"
                                  >
                                    {tRev('removePhoto')}
                                  </button>
                                </div>
                              )}
                              {reviewError && (
                                <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                                  {reviewError}
                                </p>
                              )}
                              <div className="flex items-center gap-3 pt-1">
                                <button
                                  type="submit"
                                  disabled={reviewBusy}
                                  className="maat-btn-primary px-6 text-[13px] cursor-pointer disabled:opacity-50"
                                >
                                  {reviewBusy ? tRev('submitting') : tRev('submitReview')}
                                </button>
                                <span className="text-[12px] text-muted">{tRev('moderationNote')}</span>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
