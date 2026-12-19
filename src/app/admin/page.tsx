'use client';

import { useEffect, useMemo, useState } from 'react';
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
  adminGetGuardrails,
  adminGetStoreSettings,
  adminListAgentSpends,
  adminListAllProducts,
  adminListDemands,
  adminListOrders,
  adminListPurchaseOutcomes,
  adminListReviews,
  adminListRuleChanges,
  adminListSupplierRules,
  adminListSuppliers,
  adminSaveDailyCapUsd,
  adminSaveProduct,
  adminSaveStoreSettings,
  adminSaveSupplier,
  adminUpdateDemandStatus,
  adminUpdateOrderStatus,
  adminUpdateReviewStatus,
  rankDemandRequests,
} from '@/lib/store-service';
import { formatMoney, formatUsd } from '@/lib/currency';
import { SHORTEST_MARKETS_FIRST, formatFullDate } from '@/lib/delivery';
import {
  DEFAULT_DAILY_CAP_USD,
  computeRemainingDailyCapUsd,
  getCairoDayKey,
} from '@/lib/buying-agent';
import { STARTER_CATALOGUE_DRAFTS } from '@/lib/starter-catalogue';
import { FIRST_EDITION_PRODUCTS } from '@/lib/first-edition';
import { DEFAULT_STORE_SETTINGS } from '@/lib/store-settings';
import type {
  AgentCandidate,
  AgentSpend,
  DemandRequest,
  DestinationCountry,
  GuardrailsSettings,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  PurchaseOutcome,
  RuleChange,
  StoreSettings,
  Supplier,
  SupplierRule,
  VerifiedReview,
} from '@/types/maat';

type AdminTab =
  | 'products'
  | 'orders'
  | 'reviews'
  | 'demands'
  | 'agent'
  | 'learning'
  | 'settings';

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
  const [reviews, setReviews] = useState<VerifiedReview[]>([]);
  const [demands, setDemands] = useState<DemandRequest[]>([]);
  const [guardrails, setGuardrails] = useState<GuardrailsSettings | null>(null);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [spends, setSpends] = useState<AgentSpend[]>([]);
  const [outcomes, setOutcomes] = useState<PurchaseOutcome[]>([]);
  const [supplierRules, setSupplierRules] = useState<SupplierRule[]>([]);
  const [ruleChanges, setRuleChanges] = useState<RuleChange[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [publishingStarter, setPublishingStarter] = useState(false);
  const [publishingFirstEdition, setPublishingFirstEdition] = useState(false);
  const [previewDrafts, setPreviewDrafts] = useState(false);
  const [notifyChannelConfigured, setNotifyChannelConfigured] = useState<
    boolean | null
  >(null);

  // Product editor state
  const [editingId, setEditingId] = useState<string>('');
  const [editingSeedSource, setEditingSeedSource] = useState<string>('');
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
  const [storyAr, setStoryAr] = useState('');
  const [storyEn, setStoryEn] = useState('');
  const [careAr, setCareAr] = useState('');
  const [careEn, setCareEn] = useState('');
  const [origin, setOrigin] = useState('');
  const [weightGrams, setWeightGrams] = useState('');
  const [seoTitleAr, setSeoTitleAr] = useState('');
  const [seoTitleEn, setSeoTitleEn] = useState('');
  const [seoDescAr, setSeoDescAr] = useState('');
  const [seoDescEn, setSeoDescEn] = useState('');
  const [variants, setVariants] = useState<ProductVariant[]>([EMPTY_VARIANT]);
  const [alertConfigured, setAlertConfigured] = useState<boolean | null>(null);

  // Order editor state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('placed');
  const [orderPaymentStatus, setOrderPaymentStatus] = useState('pending');
  const [orderCarrier, setOrderCarrier] = useState('Bosta');
  const [orderTrackingNumber, setOrderTrackingNumber] = useState('');
  const [orderTrackingUrl, setOrderTrackingUrl] = useState('');
  const [orderNote, setOrderNote] = useState('');

  // Guardrails / Buying Agent state
  const [capInput, setCapInput] = useState(String(DEFAULT_DAILY_CAP_USD));
  const [agentItemTitle, setAgentItemTitle] = useState('');
  const [agentDemandId, setAgentDemandId] = useState('');
  const [agentDestination, setAgentDestination] =
    useState<DestinationCountry>('EG_CAIRO');
  const [agentBudgetUsd, setAgentBudgetUsd] = useState('35');
  const [agentNotes, setAgentNotes] = useState('');
  const [agentBusy, setAgentBusy] = useState(false);
  const [researchSummary, setResearchSummary] = useState('');
  const [candidates, setCandidates] = useState<AgentCandidate[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [purchaseUnitUsd, setPurchaseUnitUsd] = useState('25');
  const [purchaseShipUsd, setPurchaseShipUsd] = useState('6');
  const [purchaseShipDays, setPurchaseShipDays] = useState('3');
  const [purchaseReason, setPurchaseReason] = useState('');
  const [purchaseOrderRef, setPurchaseOrderRef] = useState('');

  // Supplier creation state
  const [supName, setSupName] = useState('');
  const [supCountry, setSupCountry] = useState('Egypt');
  const [supPhone, setSupPhone] = useState('');
  const [supLeadDays, setSupLeadDays] = useState('2');
  const [supReturnDays, setSupReturnDays] = useState('14');
  const [supTerms, setSupTerms] = useState('Prepaid USD');

  // Learning outcome state
  const [outcomeSpendId, setOutcomeSpendId] = useState('manual');
  const [outcomeSupplierId, setOutcomeSupplierId] = useState('');
  const [outcomeItemTitle, setOutcomeItemTitle] = useState('');
  const [outcomeArrived, setOutcomeArrived] = useState(true);
  const [outcomePromisedDays, setOutcomePromisedDays] = useState('3');
  const [outcomeActualDays, setOutcomeActualDays] = useState('3');
  const [outcomeQualityOk, setOutcomeQualityOk] = useState(true);
  const [outcomeComplained, setOutcomeComplained] = useState(false);
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [learningBusy, setLearningBusy] = useState(false);

  // Store settings state
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS,
  );
  const [savingSettings, setSavingSettings] = useState(false);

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

    try {
      const stored =
        window.localStorage.getItem('maat_preview_drafts') === '1' ||
        window.sessionStorage.getItem('maat_preview_drafts') === '1';
      setPreviewDrafts(stored);
    } catch {
      // Ignore storage error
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
      const [prods, ords, revs, dems, gr, sups, sp, outs, rules, changes, stg] =
        await Promise.all([
          adminListAllProducts(),
          adminListOrders(),
          adminListReviews(),
          adminListDemands(),
          adminGetGuardrails(),
          adminListSuppliers(),
          adminListAgentSpends(),
          adminListPurchaseOutcomes(),
          adminListSupplierRules(),
          adminListRuleChanges(),
          adminGetStoreSettings(),
        ]);
      setProducts(prods);
      setOrders(ords);
      setReviews(revs);
      setDemands(dems);
      setGuardrails(gr);
      setCapInput(String(gr.dailyCapUsd));
      setSuppliers(sups);
      if (sups.length > 0 && !selectedSupplierId) {
        setSelectedSupplierId(sups[0].id);
        setOutcomeSupplierId(sups[0].id);
      }
      setSpends(sp);
      setOutcomes(outs);
      setSupplierRules(rules);
      setRuleChanges(changes);
      setStoreSettings(stg);

      try {
        const notifyRes = await fetch('/api/orders/notify', { cache: 'no-store' });
        if (notifyRes.ok) {
          const notifyJson = (await notifyRes.json()) as { configured?: boolean };
          setAlertConfigured(Boolean(notifyJson.configured));
        }
      } catch {
        setAlertConfigured(false);
      }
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

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === 'placed' ||
          o.paymentStatus === 'pending' ||
          o.paymentStatus === 'awaiting_transfer_confirmation',
      ).length,
    [orders],
  );
  const rankedDemands = useMemo(() => rankDemandRequests(demands), [demands]);
  const todayKey = getCairoDayKey();
  const dailyCapUsd = guardrails?.dailyCapUsd ?? DEFAULT_DAILY_CAP_USD;
  const capSummary = useMemo(
    () =>
      computeRemainingDailyCapUsd(
        dailyCapUsd,
        spends.filter((s) => s.dayKey === todayKey),
      ),
    [dailyCapUsd, spends, todayKey],
  );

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
    setEditingSeedSource('');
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
    setStoryAr('');
    setStoryEn('');
    setCareAr('');
    setCareEn('');
    setOrigin('');
    setWeightGrams('');
    setSeoTitleAr('');
    setSeoTitleEn('');
    setSeoDescAr('');
    setSeoDescEn('');
    setEditingSeedSource('');
    setVariants([EMPTY_VARIANT]);
  };

  const loadProductForEdit = (p: Product) => {
    setEditingId(p.id);
    setEditingSeedSource(p.seedSource ?? '');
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
    setStoryAr(p.story?.ar ?? '');
    setStoryEn(p.story?.en ?? '');
    setCareAr(p.care?.ar ?? '');
    setCareEn(p.care?.en ?? '');
    setOrigin(p.origin ?? '');
    setWeightGrams(p.weightGrams ? String(p.weightGrams) : '');
    setSeoTitleAr(p.seo?.title?.ar ?? '');
    setSeoTitleEn(p.seo?.title?.en ?? '');
    setSeoDescAr(p.seo?.description?.ar ?? '');
    setSeoDescEn(p.seo?.description?.en ?? '');
    setEditingSeedSource(p.seedSource ?? '');
    setVariants(p.variants.length > 0 ? p.variants : [EMPTY_VARIANT]);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    if (
      status === 'live' &&
      (!titleAr.trim() || !titleEn.trim() || !descAr.trim() || !descEn.trim())
    ) {
      setFeedback(
        'Cannot publish live product: Arabic and English titles and descriptions are all required.',
      );
      return;
    }
    try {
      const parsedWeight = Number(weightGrams);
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
        story: { ar: storyAr, en: storyEn },
        care: { ar: careAr, en: careEn },
        origin: origin.trim() || undefined,
        weightGrams:
          Number.isFinite(parsedWeight) && parsedWeight > 0
            ? Math.round(parsedWeight)
            : undefined,
        seo:
          seoTitleAr || seoTitleEn || seoDescAr || seoDescEn
            ? {
                title: { ar: seoTitleAr, en: seoTitleEn },
                description: { ar: seoDescAr, en: seoDescEn },
              }
            : undefined,
        seedSource: editingSeedSource || undefined,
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

  const handlePublishStarterCatalogue = async () => {
    if (publishingStarter) return;
    setPublishingStarter(true);
    setFeedback('');
    try {
      const existingBySlug = new Map(products.map((p) => [p.slug, p]));
      let created = 0;
      let updated = 0;
      for (const item of STARTER_CATALOGUE_DRAFTS) {
        const existing = existingBySlug.get(item.slug);
        await adminSaveProduct({
          ...item,
          id: existing?.id ?? item.slug,
          createdAt: existing?.createdAt,
        });
        if (existing) {
          updated += 1;
        } else {
          created += 1;
        }
      }
      setFeedback(
        `Synced ${STARTER_CATALOGUE_DRAFTS.length} starter draft objects to Firestore (${created} created, ${updated} updated). Review and set status to live when ready.`,
      );
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setPublishingStarter(false);
    }
  };

  const handlePublishFirstEdition = async () => {
    if (publishingFirstEdition) return;
    setPublishingFirstEdition(true);
    setFeedback('');
    try {
      const existingBySlug = new Map(products.map((p) => [p.slug, p]));
      let created = 0;
      let updated = 0;
      for (const item of FIRST_EDITION_PRODUCTS) {
        const existing = existingBySlug.get(item.slug);
        await adminSaveProduct({
          ...item,
          id: existing?.id ?? item.id,
          createdAt: existing?.createdAt ?? item.createdAt,
        });
        if (existing) {
          updated += 1;
        } else {
          created += 1;
        }
      }
      setFeedback(
        `Published ${FIRST_EDITION_PRODUCTS.length} First Edition live objects to Firestore (${created} created, ${updated} updated).`,
      );
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setPublishingFirstEdition(false);
    }
  };

  const toggleDraftPreview = () => {
    const next = !previewDrafts;
    setPreviewDrafts(next);
    try {
      if (next) {
        localStorage.setItem('maat_preview_drafts', '1');
        sessionStorage.setItem('maat_preview_drafts', '1');
      } else {
        localStorage.removeItem('maat_preview_drafts');
        sessionStorage.removeItem('maat_preview_drafts');
      }
    } catch {
      // Ignore storage error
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

  const authedFetch = async (url: string, body: Record<string, unknown>) => {
    if (!user) throw new Error('Not signed in');
    const token = await user.getIdToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      throw new Error(String(json.error ?? `Request failed (${res.status})`));
    }
    return json;
  };

  const handleSaveCap = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      await adminSaveDailyCapUsd(Number(capInput));
      setFeedback(`Daily USD cap updated to $${Number(capInput)}`);
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const handleToggleHalt = async () => {
    if (!guardrails) return;
    setFeedback('');
    try {
      await adminSaveDailyCapUsd(guardrails.dailyCapUsd, !guardrails.halt);
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      const id = await adminSaveSupplier({
        name: supName,
        country: supCountry,
        phone: supPhone,
        whitelisted: true,
        leadTimeDays: Number(supLeadDays) || 3,
        returnWindowDays: Number(supReturnDays) || 14,
        paymentTerms: supTerms,
      });
      setFeedback(`Whitelisted supplier ${supName} (${id})`);
      setSupName('');
      setSupPhone('');
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAgentResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setAgentBusy(true);
    setFeedback('');
    try {
      const data = await authedFetch('/api/agent/research', {
        itemTitle: agentItemTitle,
        destinationCountry: agentDestination,
        budgetUsd: Number(agentBudgetUsd) || 35,
        notes: agentNotes,
      });
      setResearchSummary(String(data.geminiResearchSummary ?? ''));
      const cands = (data.candidates as AgentCandidate[]) ?? [];
      setCandidates(cands);
      const rec = data.recommended as AgentCandidate | null;
      if (rec) {
        setSelectedSupplierId(rec.supplierId);
        setPurchaseUnitUsd(String(rec.unitCostUsd));
        setPurchaseShipUsd(String(rec.shipCostUsd));
        setPurchaseShipDays(String(rec.estimatedShippingDays));
        setPurchaseReason(
          `Shortest shipping time (${rec.estimatedShippingDays}d) via ${rec.supplierName}`,
        );
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setAgentBusy(false);
    }
  };

  const handleAgentPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setAgentBusy(true);
    setFeedback('');
    try {
      const data = await authedFetch('/api/agent/purchase', {
        itemTitle: agentItemTitle,
        demandId: agentDemandId || undefined,
        orderNumber: purchaseOrderRef || undefined,
        supplierId: selectedSupplierId,
        unitCostUsd: Number(purchaseUnitUsd),
        shipCostUsd: Number(purchaseShipUsd),
        estimatedShippingDays: Number(purchaseShipDays),
        destinationCountry: agentDestination,
        reason: purchaseReason,
      });
      const spend = data.spend as AgentSpend;
      setFeedback(
        `Agent purchased "${spend.itemTitle}" from ${spend.supplierName} for ${formatUsd(
          spend.totalUsd,
          'en',
        )}. Remaining cap today: ${formatUsd(Number(data.remainingUsd ?? 0), 'en')}.`,
      );
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
      await refreshData();
    } finally {
      setAgentBusy(false);
    }
  };

  const handleRecordOutcome = async (e: React.FormEvent) => {
    e.preventDefault();
    setLearningBusy(true);
    setFeedback('');
    try {
      const data = await authedFetch('/api/learning/outcome', {
        spendId: outcomeSpendId,
        supplierId: outcomeSupplierId,
        itemTitle: outcomeItemTitle,
        arrived: outcomeArrived,
        promisedDays: Number(outcomePromisedDays),
        actualDays: Number(outcomeActualDays),
        qualityAcceptable: outcomeQualityOk,
        customerComplained: outcomeComplained,
        notes: outcomeNotes,
      });
      const chg = data.ruleChange as RuleChange | null;
      setFeedback(
        chg
          ? `Outcome saved & supplier rule updated: ${chg.ruleSummary}`
          : 'Outcome saved. Supplier rule unchanged.',
      );
      setOutcomeItemTitle('');
      setOutcomeNotes('');
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setLearningBusy(false);
    }
  };

  const handleEvaluateAll = async () => {
    setLearningBusy(true);
    setFeedback('');
    try {
      const data = await authedFetch('/api/learning/evaluate', {});
      setFeedback(
        `Evaluated ${data.evaluatedSuppliers} suppliers. Rule changes logged: ${data.changesLogged}.`,
      );
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setLearningBusy(false);
    }
  };

  const handleUndoRuleChange = async (changeId: string) => {
    setLearningBusy(true);
    setFeedback('');
    try {
      await authedFetch('/api/learning/undo', { changeId });
      setFeedback(`Reverted rule change ${changeId}.`);
      await refreshData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    } finally {
      setLearningBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading console"
        className="min-h-screen bg-[#F6F2EA] px-6 py-10"
      >
        <div className="mx-auto max-w-[1280px] space-y-8">
          <div className="h-12 w-full bg-[#EFEAE0] border border-[rgba(23,22,20,0.08)]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 h-80 bg-[#EFEAE0] border border-[rgba(23,22,20,0.08)]" />
            <div className="lg:col-span-6 h-80 bg-[#EFEAE0] border border-[rgba(23,22,20,0.08)]" />
          </div>
        </div>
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
          <h1 className="text-[18px] font-normal">Not authorized</h1>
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
        <div className="flex flex-wrap items-center gap-6">
          <a href="/" className="text-sm tracking-[0.2em]">
            MAAT · CONSOLE
          </a>
          <nav className="flex flex-wrap items-center gap-2 text-[13px]">
            {(
              [
                'products',
                'orders',
                'reviews',
                'demands',
                'agent',
                'learning',
                'settings',
              ] as AdminTab[]
            ).map((tKey) => (
              <button
                key={tKey}
                type="button"
                onClick={() => setTab(tKey)}
                className={`min-h-[40px] px-3 border cursor-pointer capitalize ${
                  tab === tKey
                    ? 'border-[#171614] bg-[#171614] text-[#F6F2EA]'
                    : 'border-transparent text-[#5A554C] hover:text-[#171614]'
                }`}
              >
                {tKey === 'products'
                  ? `Products (${products.length})`
                  : tKey === 'orders'
                    ? `Orders (${orders.length}${
                        pendingOrdersCount > 0
                          ? ` · ${pendingOrdersCount} pending`
                          : ''
                      })`
                    : tKey === 'reviews'
                      ? `Reviews (${reviews.length}${
                          reviews.some((r) => r.status === 'pending')
                            ? ` · ${reviews.filter((r) => r.status === 'pending').length} pending`
                            : ''
                        })`
                      : tKey === 'demands'
                        ? `Demands (${demands.length})`
                        : tKey === 'agent'
                          ? `Buying Agent (${spends.length})`
                          : tKey === 'learning'
                            ? `Self-Learning (${ruleChanges.length})`
                            : 'Settings'}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4 text-[13px]">
          {pendingOrdersCount > 0 && (
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="px-2.5 py-1 border border-[#785A32] text-[#785A32] text-[12px] tabular-nums cursor-pointer"
            >
              Pending orders: {pendingOrdersCount}
            </button>
          )}
          <span className="text-[#5A554C]">{user.email}</span>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="border border-[rgba(23,22,20,0.22)] px-4 h-10 cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6 py-10 space-y-8">
        {alertConfigured === false && (
          <div
            role="status"
            className="border border-[#8B2E2E] p-3 text-[13px] text-[#8B2E2E]"
          >
            No alert channel configured — set RESEND_API_KEY in deployment
            secrets to receive order arrival emails.
          </div>
        )}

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
                <input
                  placeholder="Origin (e.g. Siwa Oasis, Egypt)"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Weight (grams)"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <textarea
                  rows={2}
                  dir="rtl"
                  placeholder="Object story / craft note (AR)"
                  value={storyAr}
                  onChange={(e) => setStoryAr(e.target.value)}
                  className="p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <textarea
                  rows={2}
                  placeholder="Object story / craft note (EN)"
                  value={storyEn}
                  onChange={(e) => setStoryEn(e.target.value)}
                  className="p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <textarea
                  rows={2}
                  dir="rtl"
                  placeholder="Care instructions (AR)"
                  value={careAr}
                  onChange={(e) => setCareAr(e.target.value)}
                  className="p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <textarea
                  rows={2}
                  placeholder="Care instructions (EN)"
                  value={careEn}
                  onChange={(e) => setCareEn(e.target.value)}
                  className="p-2.5 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                <input
                  dir="rtl"
                  placeholder="SEO Title (AR)"
                  value={seoTitleAr}
                  onChange={(e) => setSeoTitleAr(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="SEO Title (EN)"
                  value={seoTitleEn}
                  onChange={(e) => setSeoTitleEn(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  dir="rtl"
                  placeholder="SEO Description (AR)"
                  value={seoDescAr}
                  onChange={(e) => setSeoDescAr(e.target.value)}
                  className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <input
                  placeholder="SEO Description (EN)"
                  value={seoDescEn}
                  onChange={(e) => setSeoDescEn(e.target.value)}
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(23,22,20,0.14)] pb-3">
                <h2 className="text-[17px] font-normal">
                  Catalogue ({products.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <button
                    type="button"
                    aria-pressed={previewDrafts}
                    onClick={toggleDraftPreview}
                    className={`h-9 px-3 border cursor-pointer ${
                      previewDrafts
                        ? 'border-[#785A32] bg-[#785A32] text-[#F6F2EA]'
                        : 'border-[rgba(23,22,20,0.22)] text-[#171614]'
                    }`}
                  >
                    Preview draft objects{previewDrafts ? ': ON' : ''}
                  </button>
                  {previewDrafts && (
                    <>
                      <a
                        href="/collection?preview=drafts"
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 border border-[#171614] inline-flex items-center text-[#171614]"
                      >
                        Open AR Preview
                      </a>
                      <a
                        href="/en/collection?preview=drafts"
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 border border-[#171614] inline-flex items-center text-[#171614]"
                      >
                        Open EN Preview
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={publishingFirstEdition}
                    onClick={() => void handlePublishFirstEdition()}
                    className="h-9 px-3 bg-[#785A32] text-[#F6F2EA] cursor-pointer disabled:opacity-50"
                  >
                    {publishingFirstEdition
                      ? 'Publishing First Edition...'
                      : 'Publish First Edition (6 live)'}
                  </button>
                  <button
                    type="button"
                    disabled={publishingStarter}
                    onClick={() => void handlePublishStarterCatalogue()}
                    className="h-9 px-3 bg-[#171614] text-[#F6F2EA] cursor-pointer disabled:opacity-50"
                  >
                    {publishingStarter
                      ? 'Publishing starter catalogue...'
                      : 'Publish starter catalogue'}
                  </button>
                </div>
              </div>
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
                          {p.status} ·{' '}
                          {Number.isFinite(p.priceEgp) && p.priceEgp > 0 ? (
                            formatMoney(p.priceEgp, 'EGP', 'en')
                          ) : (
                            <span className="text-[#8B2E2E] font-semibold">
                              MISSING PRICE (hidden from storefront)
                            </span>
                          )}{' '}
                          · {p.deliveryMinDays}–{p.deliveryMaxDays} working days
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
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3 tabular-nums">
                Incoming orders ({orders.length} · Pending: {pendingOrdersCount})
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
                {(selectedOrder.transferRef || selectedOrder.transferReceipt) && (
                  <div className="border-t border-b border-[#785A32]/40 py-3 space-y-2">
                    <p className="text-[12px] text-[#785A32] uppercase tracking-[0.06em]">
                      Transfer proof submitted
                    </p>
                    {selectedOrder.transferRef && (
                      <p className="text-[#171614] tabular-nums">
                        Ref: {selectedOrder.transferRef}
                      </p>
                    )}
                    {selectedOrder.transferReceipt && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={selectedOrder.transferReceipt}
                        alt="Transfer receipt"
                        className="w-36 h-auto border border-[rgba(23,22,20,0.22)]"
                      />
                    )}
                  </div>
                )}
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
                    <option value="awaiting_transfer_confirmation">
                      awaiting_transfer_confirmation
                    </option>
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

        {/* REVIEWS MODERATION TAB */}
        {tab === 'reviews' && (
          <div className="space-y-4">
            <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3 tabular-nums">
              Customer Reviews ({reviews.length} · Pending:{' '}
              {reviews.filter((r) => r.status === 'pending').length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-[14px] text-[#5A554C]">
                No verified reviews submitted yet. Only delivered orders can submit a review.
              </p>
            ) : (
              <div className="divide-y divide-[rgba(23,22,20,0.14)] border-b border-[rgba(23,22,20,0.14)]">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 text-[13px]"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <p className="text-[14px] font-semibold">
                        {rev.authorName} · {rev.rating}/5 ·{' '}
                        <span className="uppercase text-[12px] text-[#785A32]">
                          {rev.status}
                        </span>
                      </p>
                      <p className="text-[#5A554C] tabular-nums">
                        Product: {rev.productId} ({rev.variantId}) · Order: {rev.orderNumber}
                      </p>
                      <p className="text-[#171614] leading-relaxed">{rev.comment}</p>
                      {rev.photoDataUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={rev.photoDataUrl}
                          alt={rev.authorName}
                          className="w-20 h-24 object-cover border border-[rgba(23,22,20,0.14)]"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={rev.status === 'approved'}
                        onClick={() => {
                          void adminUpdateReviewStatus(rev.id, 'approved')
                            .then(() => {
                              setFeedback(`Approved review ${rev.id}`);
                              return refreshData();
                            })
                            .catch((err) =>
                              setFeedback(err instanceof Error ? err.message : String(err)),
                            );
                        }}
                        className="h-9 px-3 bg-[#171614] text-[#F6F2EA] cursor-pointer disabled:opacity-40"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={rev.status === 'rejected'}
                        onClick={() => {
                          void adminUpdateReviewStatus(rev.id, 'rejected')
                            .then(() => {
                              setFeedback(`Rejected review ${rev.id}`);
                              return refreshData();
                            })
                            .catch((err) =>
                              setFeedback(err instanceof Error ? err.message : String(err)),
                            );
                        }}
                        className="h-9 px-3 border border-[rgba(23,22,20,0.22)] cursor-pointer disabled:opacity-40"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* DEMANDS RANKED TAB */}
        {tab === 'demands' && (
          <div className="space-y-10">
            <section className="space-y-4">
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                Ranked Customer Demand ({rankedDemands.length} unique objects)
              </h2>
              {rankedDemands.length === 0 ? (
                <p className="text-[14px] text-[#5A554C]">
                  No demand requests recorded yet.
                </p>
              ) : (
                <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                  {rankedDemands.map((group) => (
                    <div
                      key={group.normalizedKey}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px]"
                    >
                      <div className="space-y-1">
                        <p className="text-[15px] text-[#171614]">
                          {group.title}{' '}
                          <span className="text-[#785A32] font-semibold tabular-nums">
                            ({group.count} requests)
                          </span>
                        </p>
                        <p className="text-[#5A554C]">
                          {group.category} · Latest:{' '}
                          {formatFullDate(group.latestAt, 'en')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAgentItemTitle(group.title);
                          setAgentDemandId(group.requests[0]?.id ?? '');
                          setAgentDestination(
                            group.requests[0]?.destinationCountry ?? 'EG_CAIRO',
                          );
                          setTab('agent');
                        }}
                        className="h-10 px-4 border border-[#171614] text-[#171614] cursor-pointer"
                      >
                        Send to Buying Agent
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                Individual Requests ({demands.length})
              </h2>
              {demands.length > 0 && (
                <div className="divide-y divide-[rgba(23,22,20,0.14)]">
                  {demands.map((d) => (
                    <div
                      key={d.id}
                      className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[13px]"
                    >
                      <div className="space-y-1.5">
                        <p className="text-[15px] text-[#171614]">
                          {d.title} ({d.category})
                          {d.requesterName ? ` · ${d.requesterName}` : ''}
                        </p>
                        <p className="text-[#5A554C]">{d.notes}</p>
                        <p className="text-[#5A554C] tabular-nums">
                          {d.destinationCountry} · Budget:{' '}
                          {d.budgetRange ||
                            formatMoney(d.budgetEgp, 'EGP', 'en')}{' '}
                          · Contact: {d.contact} ·{' '}
                          {formatFullDate(d.createdAt, 'en')}
                        </p>
                        {d.referenceUrl && (
                          <p className="text-[12px]">
                            <a
                              href={d.referenceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#785A32] underline"
                            >
                              Reference link
                            </a>
                          </p>
                        )}
                        {d.referenceImage && (
                          <div className="pt-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={d.referenceImage}
                              alt={d.title}
                              className="w-20 h-20 object-cover border border-[rgba(23,22,20,0.2)]"
                            />
                          </div>
                        )}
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
            </section>
          </div>
        )}

        {/* BUYING AGENT & SPEND LEDGER TAB */}
        {tab === 'agent' && (
          <div className="space-y-10">
            {/* Hard Daily Cap Control */}
            <section className="border border-[rgba(23,22,20,0.14)] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-[17px] font-normal">
                    Hard Daily Spend Cap (USD)
                  </h2>
                  <p className="text-[13px] text-[#5A554C] tabular-nums">
                    Today ({todayKey}): Spent{' '}
                    {formatUsd(capSummary.spentTodayUsd, 'en')} /{' '}
                    {formatUsd(capSummary.dailyCapUsd, 'en')} · Remaining{' '}
                    {formatUsd(capSummary.remainingUsd, 'en')}
                    {capSummary.capReached ? ' · CAP REACHED (STOPPED)' : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleHalt}
                  className={`h-10 px-4 border text-[13px] cursor-pointer ${
                    guardrails?.halt
                      ? 'border-[#8B2E2E] text-[#8B2E2E]'
                      : 'border-[rgba(23,22,20,0.22)] text-[#171614]'
                  }`}
                >
                  {guardrails?.halt ? 'Agent HALTED (Resume)' : 'Halt Agent'}
                </button>
              </div>

              <form
                onSubmit={handleSaveCap}
                className="flex flex-wrap items-end gap-3 text-[13px]"
              >
                <label className="space-y-1">
                  <span className="text-[#5A554C] block">Daily cap (USD)</span>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    step={1}
                    value={capInput}
                    onChange={(e) => setCapInput(e.target.value)}
                    className="w-40 h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                </label>
                <button
                  type="submit"
                  className="h-10 px-6 bg-[#171614] text-[#F6F2EA] cursor-pointer"
                >
                  Update Daily Cap
                </button>
              </form>
            </section>

            {/* Research & Single-Attempt Purchase */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleAgentResearch}
                className="lg:col-span-6 border border-[rgba(23,22,20,0.14)] p-6 space-y-4 text-[13px]"
              >
                <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                  1. Research Suppliers (Shortest Shipping First)
                </h2>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Item title</span>
                  <input
                    required
                    value={agentItemTitle}
                    onChange={(e) => setAgentItemTitle(e.target.value)}
                    placeholder="Carved Limestone Incense Tray"
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">Destination</span>
                    <select
                      value={agentDestination}
                      onChange={(e) =>
                        setAgentDestination(e.target.value as DestinationCountry)
                      }
                      className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    >
                      {SHORTEST_MARKETS_FIRST.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#5A554C]">Target budget (USD)</span>
                    <input
                      type="number"
                      min={1}
                      value={agentBudgetUsd}
                      onChange={(e) => setAgentBudgetUsd(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Research notes</span>
                  <input
                    value={agentNotes}
                    onChange={(e) => setAgentNotes(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={agentBusy}
                  className="w-full h-11 bg-[#171614] text-[#F6F2EA] cursor-pointer disabled:opacity-50"
                >
                  {agentBusy ? 'Researching...' : 'Research Suppliers'}
                </button>

                {researchSummary && (
                  <div className="border-t border-[rgba(23,22,20,0.14)] pt-3 space-y-2">
                    <p className="text-[#785A32]">{researchSummary}</p>
                    {candidates.map((c) => (
                      <div
                        key={c.supplierId}
                        className="p-3 border border-[rgba(23,22,20,0.14)] flex justify-between gap-2"
                      >
                        <div>
                          <p className="text-[#171614]">{c.supplierName}</p>
                          <p className="text-[12px] text-[#5A554C]">
                            {c.estimatedShippingDays}d shipping · {c.notes}
                          </p>
                        </div>
                        <p className="tabular-nums font-semibold">
                          {formatUsd(c.totalCostUsd, 'en')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <form
                onSubmit={handleAgentPurchase}
                className="lg:col-span-6 border border-[rgba(23,22,20,0.14)] p-6 space-y-4 text-[13px]"
              >
                <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                  2. Single-Attempt Supplier Purchase (USD)
                </h2>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Whitelisted supplier</span>
                  <select
                    required
                    value={selectedSupplierId}
                    onChange={(e) => setSelectedSupplierId(e.target.value)}
                    className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    <option value="">Select supplier...</option>
                    {suppliers
                      .filter((s) => s.whitelisted)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.country}, {s.leadTimeDays}d)
                        </option>
                      ))}
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Unit (USD)</span>
                    <input
                      type="number"
                      min={0.5}
                      step="0.01"
                      required
                      value={purchaseUnitUsd}
                      onChange={(e) => setPurchaseUnitUsd(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Ship (USD)</span>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={purchaseShipUsd}
                      onChange={(e) => setPurchaseShipUsd(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Transit days</span>
                    <input
                      type="number"
                      min={1}
                      required
                      value={purchaseShipDays}
                      onChange={(e) => setPurchaseShipDays(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Order ref (optional)</span>
                    <input
                      value={purchaseOrderRef}
                      onChange={(e) => setPurchaseOrderRef(e.target.value)}
                      placeholder="MAAT-..."
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Selection reason</span>
                    <input
                      value={purchaseReason}
                      onChange={(e) => setPurchaseReason(e.target.value)}
                      placeholder="Shortest shipping time"
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={agentBusy || !agentItemTitle || !selectedSupplierId}
                  className="w-full h-11 bg-[#171614] text-[#F6F2EA] cursor-pointer disabled:opacity-50"
                >
                  Execute Single Purchase Attempt
                </button>
              </form>
            </div>

            {/* Whitelisted Suppliers + Spend Ledger */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleAddSupplier}
                className="lg:col-span-5 border border-[rgba(23,22,20,0.14)] p-6 space-y-3 text-[13px]"
              >
                <h2 className="text-[16px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-2">
                  Add Whitelisted Supplier
                </h2>
                <input
                  required
                  placeholder="Supplier name"
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Country"
                    value={supCountry}
                    onChange={(e) => setSupCountry(e.target.value)}
                    className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                  <input
                    placeholder="Phone"
                    value={supPhone}
                    onChange={(e) => setSupPhone(e.target.value)}
                    className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Lead days"
                    value={supLeadDays}
                    onChange={(e) => setSupLeadDays(e.target.value)}
                    className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Return days"
                    value={supReturnDays}
                    onChange={(e) => setSupReturnDays(e.target.value)}
                    className="h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                  />
                </div>
                <input
                  placeholder="Payment terms"
                  value={supTerms}
                  onChange={(e) => setSupTerms(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
                <button
                  type="submit"
                  className="w-full h-10 border border-[#171614] cursor-pointer"
                >
                  Save Supplier
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                <h2 className="text-[16px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-2">
                  Agent Spend Ledger ({spends.length})
                </h2>
                {spends.length === 0 ? (
                  <p className="text-[13px] text-[#5A554C]">
                    No buying agent spends recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[rgba(23,22,20,0.14)] text-[13px]">
                    {spends.map((sp) => (
                      <div key={sp.id} className="py-3 space-y-1">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#171614] font-semibold">
                            {sp.itemTitle} · {sp.supplierName}
                          </span>
                          <span className="tabular-nums font-semibold">
                            {formatUsd(sp.totalUsd, 'en')} ({sp.status})
                          </span>
                        </div>
                        <p className="text-[#5A554C]">
                          {sp.estimatedShippingDays}d to {sp.destinationCountry}{' '}
                          · {sp.reason} · {formatFullDate(sp.at, 'en')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* SELF-LEARNING LOOP TAB */}
        {tab === 'learning' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={handleRecordOutcome}
                className="lg:col-span-6 border border-[rgba(23,22,20,0.14)] p-6 space-y-4 text-[13px]"
              >
                <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                  Record Real Delivery Outcome
                </h2>
                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Supplier</span>
                  <select
                    required
                    value={outcomeSupplierId}
                    onChange={(e) => setOutcomeSupplierId(e.target.value)}
                    className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    <option value="">Select supplier...</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Linked Spend (optional)</span>
                  <select
                    value={outcomeSpendId}
                    onChange={(e) => {
                      setOutcomeSpendId(e.target.value);
                      const found = spends.find((s) => s.id === e.target.value);
                      if (found) {
                        setOutcomeSupplierId(found.supplierId);
                        setOutcomeItemTitle(found.itemTitle);
                        setOutcomePromisedDays(String(found.estimatedShippingDays));
                      }
                    }}
                    className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  >
                    <option value="manual">Manual entry</option>
                    {spends.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.itemTitle} ({s.supplierName})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[#5A554C]">Item title</span>
                  <input
                    required
                    value={outcomeItemTitle}
                    onChange={(e) => setOutcomeItemTitle(e.target.value)}
                    className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Promised days</span>
                    <input
                      type="number"
                      min={1}
                      value={outcomePromisedDays}
                      onChange={(e) => setOutcomePromisedDays(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[#5A554C]">Actual days</span>
                    <input
                      type="number"
                      min={0}
                      value={outcomeActualDays}
                      onChange={(e) => setOutcomeActualDays(e.target.value)}
                      className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={outcomeArrived}
                      onChange={(e) => setOutcomeArrived(e.target.checked)}
                    />
                    <span>Arrived</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={outcomeQualityOk}
                      onChange={(e) => setOutcomeQualityOk(e.target.checked)}
                    />
                    <span>Quality OK</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={outcomeComplained}
                      onChange={(e) => setOutcomeComplained(e.target.checked)}
                    />
                    <span>Customer complained</span>
                  </label>
                </div>

                <input
                  placeholder="Outcome notes"
                  value={outcomeNotes}
                  onChange={(e) => setOutcomeNotes(e.target.value)}
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />

                <button
                  type="submit"
                  disabled={learningBusy || !outcomeSupplierId}
                  className="w-full h-11 bg-[#171614] text-[#F6F2EA] cursor-pointer disabled:opacity-50"
                >
                  Save Outcome & Learn
                </button>
              </form>

              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[rgba(23,22,20,0.14)] pb-3">
                  <h2 className="text-[17px] font-normal">
                    Supplier Reliability Ranking ({supplierRules.length})
                  </h2>
                  <button
                    type="button"
                    disabled={learningBusy}
                    onClick={handleEvaluateAll}
                    className="h-9 px-4 border border-[#171614] text-[12px] cursor-pointer"
                  >
                    Re-evaluate All
                  </button>
                </div>

                {supplierRules.length === 0 ? (
                  <p className="text-[13px] text-[#5A554C]">
                    No supplier reliability rules computed yet. Record real
                    delivery outcomes to start learning.
                  </p>
                ) : (
                  <div className="divide-y divide-[rgba(23,22,20,0.14)] text-[13px]">
                    {[...supplierRules]
                      .sort((a, b) => b.score - a.score)
                      .map((r) => (
                        <div key={r.supplierId} className="py-3 space-y-1">
                          <div className="flex justify-between gap-2">
                            <span className="text-[#171614] font-semibold">
                              {r.supplierName}
                            </span>
                            <span
                              className={`tabular-nums ${
                                r.blocked ? 'text-[#8B2E2E]' : 'text-[#785A32]'
                              }`}
                            >
                              Score {r.score}/100 ·{' '}
                              {r.blocked ? 'BLOCKED' : 'ACTIVE'}
                            </span>
                          </div>
                          <p className="text-[#5A554C]">{r.reason}</p>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Visible Rule Changes with One-Click Undo */}
            <section className="space-y-4">
              <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
                Learned Rule Changes ({ruleChanges.length}) · Outcomes Recorded ({outcomes.length})
              </h2>
              {ruleChanges.length === 0 ? (
                <p className="text-[13px] text-[#5A554C]">
                  No rule adjustments logged yet.
                </p>
              ) : (
                <div className="divide-y divide-[rgba(23,22,20,0.14)] text-[13px]">
                  {ruleChanges.map((c) => (
                    <div
                      key={c.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="text-[#171614] font-semibold">
                          {c.ruleSummary}
                        </p>
                        <p className="text-[#5A554C]">
                          {formatFullDate(c.at, 'en')} ·{' '}
                          {c.reverted
                            ? `Reverted (${formatFullDate(c.revertedAt ?? c.at, 'en')})`
                            : c.after.reason}
                        </p>
                      </div>
                      {!c.reverted && (
                        <button
                          type="button"
                          disabled={learningBusy}
                          onClick={() => handleUndoRuleChange(c.id)}
                          className="h-9 px-4 border border-[#8B2E2E] text-[#8B2E2E] text-[12px] cursor-pointer"
                        >
                          Undo
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* STORE SETTINGS TAB */}
        {tab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingSettings(true);
              setFeedback('');
              try {
                await adminSaveStoreSettings(storeSettings);
                setFeedback('Saved settings/store to Firestore.');
              } catch (err) {
                setFeedback(err instanceof Error ? err.message : String(err));
              } finally {
                setSavingSettings(false);
              }
            }}
            className="max-w-3xl border border-[rgba(23,22,20,0.14)] p-6 space-y-5 text-[13px]"
          >
            <h2 className="text-[17px] font-normal border-b border-[rgba(23,22,20,0.14)] pb-3">
              Store Settings (settings/store)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="space-y-1">
                <span className="text-[#5A554C]">Support Email</span>
                <input
                  type="email"
                  value={storeSettings.supportEmail}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      supportEmail: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">WhatsApp Number (+20...)</span>
                <input
                  value={storeSettings.whatsappNumber}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      whatsappNumber: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Phone</span>
                <input
                  value={storeSettings.phone}
                  onChange={(e) =>
                    setStoreSettings((s) => ({ ...s, phone: e.target.value }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-[#5A554C]">Address (AR)</span>
                <input
                  dir="rtl"
                  value={storeSettings.addressAr}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      addressAr: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Address (EN)</span>
                <input
                  value={storeSettings.addressEn}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      addressEn: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Working Hours (AR)</span>
                <input
                  dir="rtl"
                  value={storeSettings.workingHoursAr}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      workingHoursAr: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Working Hours (EN)</span>
                <input
                  value={storeSettings.workingHoursEn}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      workingHoursEn: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Legal Entity Name (AR)</span>
                <input
                  dir="rtl"
                  value={storeSettings.legalNameAr}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      legalNameAr: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Legal Entity Name (EN)</span>
                <input
                  value={storeSettings.legalNameEn}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      legalNameEn: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Commercial Register</span>
                <input
                  value={storeSettings.commercialRegister}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      commercialRegister: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Tax ID</span>
                <input
                  value={storeSettings.taxId}
                  onChange={(e) =>
                    setStoreSettings((s) => ({ ...s, taxId: e.target.value }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <label className="space-y-1">
                <span className="text-[#5A554C]">Free Shipping (EGP)</span>
                <input
                  type="number"
                  min={0}
                  value={storeSettings.freeShippingThresholdEgp}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      freeShippingThresholdEgp: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">COD Fee (EGP)</span>
                <input
                  type="number"
                  min={0}
                  value={storeSettings.codFeeEgp}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      codFeeEgp: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">InstaPay Handle</span>
                <input
                  placeholder="maat@instapay"
                  value={storeSettings.instaPayHandle}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      instaPayHandle: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Mobile Wallet Number</span>
                <input
                  placeholder="010..."
                  value={storeSettings.walletNumber}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      walletNumber: e.target.value,
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[rgba(23,22,20,0.14)]">
              <label className="space-y-1">
                <span className="text-[#5A554C]">COD Max Order Value (EGP)</span>
                <input
                  type="number"
                  min={0}
                  value={storeSettings.codMaxOrderEgp ?? 15000}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      codMaxOrderEgp: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#5A554C]">Daily Cutoff Hour (Cairo, 0-23)</span>
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={storeSettings.orderCutoffHourCairo ?? 15}
                  onChange={(e) =>
                    setStoreSettings((s) => ({
                      ...s,
                      orderCutoffHourCairo: Number(e.target.value),
                    }))
                  }
                  className="w-full h-10 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                />
              </label>
            </div>

            <div className="space-y-3 pt-2 border-t border-[rgba(23,22,20,0.14)]">
              <p className="text-[#171614] font-semibold">
                Destination Shipping Rates (EGP)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {SHORTEST_MARKETS_FIRST.map((dest) => (
                  <label key={`ship-${dest}`} className="space-y-1">
                    <span className="text-[#5A554C]">{dest} Std</span>
                    <input
                      type="number"
                      min={0}
                      value={
                        storeSettings.shippingRatesEgp?.[dest] ??
                        DEFAULT_STORE_SETTINGS.shippingRatesEgp![dest]
                      }
                      onChange={(e) =>
                        setStoreSettings((s) => ({
                          ...s,
                          shippingRatesEgp: {
                            ...DEFAULT_STORE_SETTINGS.shippingRatesEgp!,
                            ...(s.shippingRatesEgp ?? {}),
                            [dest]: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {SHORTEST_MARKETS_FIRST.map((dest) => (
                  <label key={`exp-${dest}`} className="space-y-1">
                    <span className="text-[#5A554C]">{dest} Express +</span>
                    <input
                      type="number"
                      min={0}
                      value={
                        storeSettings.expressSurchargeEgp?.[dest] ??
                        DEFAULT_STORE_SETTINGS.expressSurchargeEgp![dest]
                      }
                      onChange={(e) =>
                        setStoreSettings((s) => ({
                          ...s,
                          expressSurchargeEgp: {
                            ...DEFAULT_STORE_SETTINGS.expressSurchargeEgp!,
                            ...(s.expressSurchargeEgp ?? {}),
                            [dest]: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full h-10 px-2 bg-transparent border border-[rgba(23,22,20,0.22)] tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="h-11 px-8 bg-[#171614] text-[#F6F2EA] text-[13px] cursor-pointer disabled:opacity-50"
            >
              {savingSettings ? 'Saving...' : 'Save store settings'}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
