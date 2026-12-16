'use client';

import { useEffect, useState } from 'react';
import {
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ADMIN_ALLOWLIST_EMAIL,
  auth,
  googleProvider,
} from '@/lib/firebase';
import {
  adminDeleteProduct,
  adminListAllProducts,
  adminListDemands,
  adminListOrders,
  adminSaveProduct,
  adminUpdateDemandStatus,
  adminUpdateOrderStatus,
} from '@/lib/store-service';
import { formatMoney } from '@/lib/currency';
import { formatFullDate } from '@/lib/delivery';
import type {
  DemandRequest,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
} from '@/types/maat';

type AdminTab = 'products' | 'orders' | 'demands';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'sourcing',
  'ordered',
  'shipped',
  'delivered',
  'rto',
  'cancelled',
  'refunded',
  'disputed',
];

const EMPTY_VARIANT: ProductVariant = {
  id: 'default',
  labelAr: 'قياسي',
  labelEn: 'Standard',
  size: 'One Size',
  color: 'Sand',
  stock: 5,
  sku: 'MAAT-001',
};

export default function AdminPage() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [emailInput, setEmailInput] = useState(ADMIN_ALLOWLIST_EMAIL);
  const [linkSent, setLinkSent] = useState(false);

  const [tab, setTab] = useState<AdminTab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [demands, setDemands] = useState<DemandRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Product editor state
  const [editingId, setEditingId] = useState<string>('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Objects');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descAr, setDescAr] = useState('');
  const [descEn, setDescEn] = useState('');
  const [priceEgp, setPriceEgp] = useState('2400');
  const [deliveryMinDays, setDeliveryMinDays] = useState('3');
  const [deliveryMaxDays, setDeliveryMaxDays] = useState('5');
  const [offerId, setOfferId] = useState('direct');
  const [status, setStatus] = useState<'draft' | 'live' | 'archived'>('live');
  const [imagesText, setImagesText] = useState('/images/sand-study.jpg');
  const [materialAr, setMaterialAr] = useState('');
  const [materialEn, setMaterialEn] = useState('');
  const [dimensionsAr, setDimensionsAr] = useState('');
  const [dimensionsEn, setDimensionsEn] = useState('');
  const [boxAr, setBoxAr] = useState('');
  const [boxEn, setBoxEn] = useState('');
  const [variants, setVariants] = useState<ProductVariant[]>([EMPTY_VARIANT]);

  // Order editor state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('placed');
  const [orderPaymentStatus, setOrderPaymentStatus] = useState('pending');
  const [orderCarrier, setOrderCarrier] = useState('Bosta');
  const [orderTrackingNumber, setOrderTrackingNumber] = useState('');
  const [orderTrackingUrl, setOrderTrackingUrl] = useState('');
  const [orderNote, setOrderNote] = useState('');

  const isAuthorizedAdmin =
    Boolean(user) &&
    user?.emailVerified === true &&
    user?.email?.toLowerCase() === ADMIN_ALLOWLIST_EMAIL.toLowerCase();

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      isSignInWithEmailLink(auth, window.location.href)
    ) {
      const savedEmail =
        window.localStorage.getItem('maat_admin_email') ||
        ADMIN_ALLOWLIST_EMAIL;
      signInWithEmailLink(auth, savedEmail, window.location.href)
        .then(() => {
          window.localStorage.removeItem('maat_admin_email');
          window.history.replaceState({}, document.title, '/admin');
        })
        .catch((err) => {
          setAuthError(err instanceof Error ? err.message : String(err));
        });
    }

    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshData = async () => {
    if (!isAuthorizedAdmin) return;
    setLoadingData(true);
    try {
      const [prods, ords, dems] = await Promise.all([
        adminListAllProducts(),
        adminListOrders(),
        adminListDemands(),
      ]);
      setProducts(prods);
      setOrders(ords);
      setDemands(dems);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAuthorizedAdmin) {
      void refreshData();
    }
  }, [authReady, isAuthorizedAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSendEmailLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      window.localStorage.setItem('maat_admin_email', emailInput.trim());
      await sendSignInLinkToEmail(auth, emailInput.trim(), {
        url: `${window.location.origin}/admin`,
        handleCodeInApp: true,
      });
      setLinkSent(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    }
  };

  const resetProductForm = () => {
    setEditingId('');
    setSlug('');
    setCategory('Objects');
    setTitleAr('');
    setTitleEn('');
    setDescAr('');
    setDescEn('');
    setPriceEgp('2400');
    setDeliveryMinDays('3');
    setDeliveryMaxDays('5');
    setOfferId('direct');
    setStatus('live');
    setImagesText('/images/sand-study.jpg');
    setMaterialAr('');
    setMaterialEn('');
    setDimensionsAr('');
    setDimensionsEn('');
    setBoxAr('');
    setBoxEn('');
    setVariants([EMPTY_VARIANT]);
  };

  const loadProductForEdit = (p: Product) => {
    setEditingId(p.id);
    setSlug(p.slug);
    setCategory(p.category);
    setTitleAr(p.title.ar);
    setTitleEn(p.title.en);
    setDescAr(p.description.ar);
    setDescEn(p.description.en);
    setPriceEgp(String(p.priceEgp));
    setDeliveryMinDays(String(p.deliveryMinDays));
    setDeliveryMaxDays(String(p.deliveryMaxDays));
    setOfferId(p.offerId);
    setStatus(p.status);
    setImagesText(p.images.join('\n'));
    setMaterialAr(p.material?.ar ?? '');
    setMaterialEn(p.material?.en ?? '');
    setDimensionsAr(p.dimensions?.ar ?? '');
    setDimensionsEn(p.dimensions?.en ?? '');
    setBoxAr(p.boxContents?.ar ?? '');
    setBoxEn(p.boxContents?.en ?? '');
    setVariants(p.variants.length > 0 ? p.variants : [EMPTY_VARIANT]);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const id = await adminSaveProduct({
        id: editingId || undefined,
        slug,
        category,
        title: { ar: titleAr, en: titleEn },
        description: { ar: descAr, en: descEn },
        priceEgp: Number(priceEgp),
        deliveryMinDays: Number(deliveryMinDays),
        deliveryMaxDays: Number(deliveryMaxDays),
        offerId,
        status,
        images: imagesText
          .split(/\n|,/)
          .map((s) => s.trim())
          .filter(Boolean),
        material: { ar: materialAr, en: materialEn },
        dimensions: { ar: dimensionsAr, en: dimensionsEn },
        boxContents: { ar: boxAr, en: boxEn },
        variants,
      });
      setFeedback(`Saved product ${id}`);
      resetProductForm();
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setFeedback('');
    try {
      await adminDeleteProduct(id);
      setFeedback(`Deleted product ${id}`);
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const openOrderEditor = (order: Order) => {
    setSelectedOrder(order);
    setOrderStatus(order.status);
    setOrderPaymentStatus(order.paymentStatus);
    setOrderCarrier(order.tracking.carrier || 'Bosta');
    setOrderTrackingNumber(order.tracking.number || '');
    setOrderTrackingUrl(order.tracking.url || '');
    setOrderNote('');
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setFeedback('');
    try {
      await adminUpdateOrderStatus({
        order: selectedOrder,
        newStatus: orderStatus,
        paymentStatus: orderPaymentStatus,
        carrier: orderCarrier,
        trackingNumber: orderTrackingNumber,
        trackingUrl: orderTrackingUrl,
        note: orderNote,
        actorEmail: user?.email ?? ADMIN_ALLOWLIST_EMAIL,
      });
      setFeedback(`Updated order ${selectedOrder.orderNumber}`);
      setSelectedOrder(null);
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-[14px] text-[#5A554C]">Checking session...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full border border-[rgba(23,22,20,0.16)] p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-[20px] font-normal tracking-[0.14em]">
              MAAT CONSOLE
            </h1>
            <p className="text-[13px] text-[#5A554C]">
              Restricted to allowlisted operator ({ADMIN_ALLOWLIST_EMAIL}).
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full h-12 bg-[#171614] text-[#F6F2EA] text-[14px] maat-transition hover:opacity-90 cursor-pointer"
          >
            Sign in with Google
          </button>

          <form
            onSubmit={handleSendEmailLink}
            className="border-t border-[rgba(23,22,20,0.14)] pt-5 space-y-3"
          >
            <label className="block space-y-1 text-[12px] text-[#5A554C]">
              <span>Or sign in via email link</span>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full h-11 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
              />
            </label>
            <button
              type="submit"
              className="w-full h-11 border border-[rgba(23,22,20,0.22)] text-[13px] text-[#171614] hover:border-[#171614] cursor-pointer"
            >
              Send sign-in link
            </button>
            {linkSent && (
              <p className="text-[12px] text-[#785A32]">
                Sign-in link dispatched to {emailInput}.
              </p>
            )}
          </form>

          {authError && (
            <p role="alert" className="text-[12px] text-[#8B2E2E]">
              {authError}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full border border-[rgba(23,22,20,0.16)] p-8 space-y-4">
          <h1 className="text-[18px] font-normal">Access Restricted</h1>
          <p className="text-[14px] text-[#5A554C]">
            Signed in as {user.email}. Only {ADMIN_ALLOWLIST_EMAIL} may access
            /admin.
          </p>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="h-11 px-6 bg-[#171614] text-[#F6F2EA] text-[13px] cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-[rgba(23,22,20,0.14)] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <a href="/ar" className="text-sm tracking-[0.2em]">
            MAAT · CONSOLE
          </a>
          <nav className="flex items-center gap-4 text-[13px]">
            {(['products', 'orders', 'demands'] as AdminTab[]).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setTab(tKey)}
                className={`py-1.5 px-3 border cursor-pointer capitalize ${
                  tab === tKey
                    ? 'border-[#171614] bg-[#171614] text-[#F6F2EA]'
                    : 'border-transparent text-[#5A554C] hover:text-[#171614]'
                }`}
              >
                {tKey} (
                {tKey === 'products'
                  ? products.length
                  : tKey === 'orders'
                    ? orders.length
                    : demands.length}
                )
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-[13px]">
          <span className="text-[#5A554C]">{user.email}</span>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="border border-[rgba(23,22,20,0.22)] px-4 h-9 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
        {feedback && (
          <div className="border border-[#785A32] p-3 text-[13px] text-[#785A32]">
            {feedback}
          </div>
        )}

        {loadingData && (
          <p className="text-[13px] text-[#5A554C]">Syncing Firestore...</p>
        )}

        {/* PRODUCTS TAB */}
        {tab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <form
              onSubmit={handleSaveProduct}
              className="lg:col-span-6 border border-[rgba(23,22,20,0.14)] p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[rgba(23,22,20,0.14)] pb-3">
                <h2 className="text-[17px] font-normal">
                  {editingId ? `Edit ${editingId}` : 'Add product'}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetProductForm}
                    className="text-[12px] text-[#5A554C] underline cursor-pointer"
                  >
                    New product
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Slug</span>
                  <input
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="limestone-vessel"
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Category</span>
                  <input
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Title (Arabic)</span>
                  <input
                    required
                    dir="rtl"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Title (English)</span>
                  <input
                    required
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Description (Arabic)</span>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={descAr}
                    onChange={(e) => setDescAr(e.target.value)}
                    className="w-full p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Description (English)</span>
                  <textarea
                    rows={3}
                    value={descEn}
                    onChange={(e) => setDescEn(e.target.value)}
                    className="w-full p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[13px]">
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Price (EGP)</span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={priceEgp}
                    onChange={(e) => setPriceEgp(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Min days</span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={deliveryMinDays}
                    onChange={(e) => setDeliveryMinDays(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Max days</span>
                  <input
                    type="number"
                    required
                    min={1}
                    value={deliveryMaxDays}
                    onChange={(e) => setDeliveryMaxDays(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#5A554C]">Status</span>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'draft' | 'live' | 'archived')
                    }
                    className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    <option value="draft">draft</option>
                    <option value="live">live</option>
                    <option value="archived">archived</option>
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-[13px]">
                <span className="text-[#5A554C]">
                  Image URLs (one per line)
                </span>
                <textarea
                  rows={2}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  className="w-full p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <input
                  placeholder="Material (AR)"
                  dir="rtl"
                  value={materialAr}
                  onChange={(e) => setMaterialAr(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="Material (EN)"
                  value={materialEn}
                  onChange={(e) => setMaterialEn(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="Dimensions (AR)"
                  dir="rtl"
                  value={dimensionsAr}
                  onChange={(e) => setDimensionsAr(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="Dimensions (EN)"
                  value={dimensionsEn}
                  onChange={(e) => setDimensionsEn(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="Box contents (AR)"
                  dir="rtl"
                  value={boxAr}
                  onChange={(e) => setBoxAr(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="Box contents (EN)"
                  value={boxEn}
                  onChange={(e) => setBoxEn(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </div>

              <div className="space-y-2 border-t border-[rgba(23,22,20,0.14)] pt-3">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="text-[#5A554C]">Variants</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((v) => [
                        ...v,
                        {
                          ...EMPTY_VARIANT,
                          id: `var-${v.length + 1}`,
                          sku: `SKU-${v.length + 1}`,
                        },
                      ])
                    }
                    className="underline cursor-pointer"
                  >
                    + Add variant
                  </button>
                </div>
                {variants.map((v, idx) => (
                  <div
                    key={`${v.id}-${idx}`}
                    className="grid grid-cols-5 gap-2 text-[12px]"
                  >
                    <input
                      placeholder="Label AR"
                      dir="rtl"
                      value={v.labelAr}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, labelAr: e.target.value } : item,
                          ),
                        )
                      }
                      className="h-9 px-2 bg-transparent border border-[rgba(23,22,20,0.2)]"
                    />
                    <input
                      placeholder="Label EN"
                      value={v.labelEn}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, labelEn: e.target.value } : item,
                          ),
                        )
                      }
                      className="h-9 px-2 bg-transparent border border-[rgba(23,22,20,0.2)]"
                    />
                    <input
                      placeholder="Size"
                      value={v.size}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, size: e.target.value } : item,
                          ),
                        )
                      }
                      className="h-9 px-2 bg-transparent border border-[rgba(23,22,20,0.2)]"
                    />
                    <input
                      placeholder="Color"
                      value={v.color}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, color: e.target.value } : item,
                          ),
                        )
                      }
                      className="h-9 px-2 bg-transparent border border-[rgba(23,22,20,0.2)]"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, stock: Number(e.target.value) }
                              : item,
                          ),
                        )
                      }
                      className="h-9 px-2 bg-transparent border border-[rgba(23,22,20,0.2)] tabular-nums"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                className="w-full h-12 bg-[#171614] text-[#F6F2EA] text-[14px] cursor-pointer"
              >
                Save product
              </button>
            </form>

            <div className="lg:col-span-6 space-y-3">
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                Catalogue ({products.length})
              </h2>
              {products.length === 0 ? (
                <p className="text-[14px] text-[#5A554C]">
                  No products in Firestore yet.
                </p>
              ) : (
                <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="py-4 flex items-center justify-between gap-4 text-[13px]"
                    >
                      <div className="space-y-1">
                        <p className="text-[15px] text-[#171614]">
                          {p.title.en} / {p.title.ar}
                        </p>
                        <p className="text-[#5A554C] tabular-nums">
                          {p.status} · {formatMoney(p.priceEgp, 'EGP', 'en')} ·{' '}
                          {p.deliveryMinDays}–{p.deliveryMaxDays} working days
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => loadProductForEdit(p)}
                          className="underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="text-[#8B2E2E] underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDERS TAB */}
        {tab === 'orders' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-3">
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                Incoming orders ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="text-[14px] text-[#5A554C]">
                  No orders recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                  {orders.map((o) => (
                    <div
                      key={o.id}
                      className="py-4 flex items-start justify-between gap-4 text-[13px]"
                    >
                      <div className="space-y-1">
                        <p className="text-[15px] font-semibold tabular-nums">
                          {o.orderNumber}
                        </p>
                        <p className="text-[#171614]">
                          {o.customer.name} · {o.customer.phone} ·{' '}
                          {o.customer.city}
                        </p>
                        <p className="text-[#5A554C] tabular-nums">
                          {o.status} · {o.paymentMethod.toUpperCase()} (
                          {o.paymentStatus}) ·{' '}
                          {formatMoney(o.total, 'EGP', 'en')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openOrderEditor(o)}
                        className="h-9 px-4 border border-[rgba(23,22,20,0.22)] cursor-pointer"
                      >
                        Manage
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedOrder && (
              <form
                onSubmit={handleUpdateOrder}
                className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-4 text-[13px]"
              >
                <h3 className="text-[16px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3 tabular-nums">
                  {selectedOrder.orderNumber}
                </h3>
                <p className="text-[#5A554C]">
                  {selectedOrder.customer.address},{' '}
                  {selectedOrder.customer.city},{' '}
                  {selectedOrder.customer.governorate}
                </p>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Order status</span>
                  <select
                    value={orderStatus}
                    onChange={(e) =>
                      setOrderStatus(e.target.value as OrderStatus)
                    }
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Payment status</span>
                  <select
                    value={orderPaymentStatus}
                    onChange={(e) => setOrderPaymentStatus(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    <option value="pending">pending</option>
                    <option value="paid">paid</option>
                    <option value="failed">failed</option>
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Carrier</span>
                  <input
                    value={orderCarrier}
                    onChange={(e) => setOrderCarrier(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Tracking number</span>
                  <input
                    value={orderTrackingNumber}
                    onChange={(e) => setOrderTrackingNumber(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Event note</span>
                  <input
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Dispatched via Bosta"
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="flex-1 h-11 bg-[#171614] text-[#F6F2EA] cursor-pointer"
                  >
                    Save status
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="h-11 px-4 border border-[rgba(23,22,20,0.22)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* DEMANDS TAB */}
        {tab === 'demands' && (
          <div className="space-y-4">
            <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
              Customer demand requests ({demands.length})
            </h2>
            {demands.length === 0 ? (
              <p className="text-[14px] text-[#5A554C]">
                No demand requests recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                {demands.map((d) => (
                  <div
                    key={d.id}
                    className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px]"
                  >
                    <div className="space-y-1">
                      <p className="text-[15px] text-[#171614]">
                        {d.title} ({d.category})
                      </p>
                      <p className="text-[#5A554C]">{d.notes}</p>
                      <p className="text-[#5A554C] tabular-nums">
                        {d.destinationCountry} · Budget:{' '}
                        {formatMoney(d.budgetEgp, 'EGP', 'en')} · Contact:{' '}
                        {d.contact} · {formatFullDate(d.createdAt, 'en')}
                      </p>
                    </div>
                    <select
                      value={d.status}
                      onChange={async (e) => {
                        await adminUpdateDemandStatus(
                          d.id,
                          e.target.value as DemandRequest['status'],
                        );
                        await refreshData();
                      }}
                      className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      <option value="open">open</option>
                      <option value="reviewing">reviewing</option>
                      <option value="sourced">sourced</option>
                      <option value="closed">closed</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
