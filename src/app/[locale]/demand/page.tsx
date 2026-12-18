'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { submitDemandRequest } from '@/lib/store-service';
import { SHORTEST_MARKETS_FIRST } from '@/lib/delivery';
import type { DestinationCountry } from '@/types/maat';

export default function DemandPage() {
  const t = useTranslations('demand');
  const tDest = useTranslations('destinations');
  const { locale, destination } = useStore();

  const [requesterName, setRequesterName] = useState('');
  const [contact, setContact] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Objects');
  const [notes, setNotes] = useState('');
  const [dest, setDest] = useState<DestinationCountry>(destination);
  const [budgetRangeKey, setBudgetRangeKey] = useState<
    'under2000' | '2000to5000' | '5000to10000' | 'over10000'
  >('2000to5000');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [referenceImage, setReferenceImage] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const budgetOptions = [
    { key: 'under2000' as const, label: t('budgetUnder2000'), egp: 1500 },
    { key: '2000to5000' as const, label: t('budget2000to5000'), egp: 3500 },
    { key: '5000to10000' as const, label: t('budget5000to10000'), egp: 7500 },
    { key: 'over10000' as const, label: t('budgetOver10000'), egp: 12000 },
  ];

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('');
    const file = e.target.files?.[0];
    if (!file) {
      setReferenceImage('');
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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        if (dataUrl.length > 72000) {
          const smaller = canvas.toDataURL('image/jpeg', 0.45);
          if (smaller.length > 72000) {
            setPhotoError(
              locale === 'ar'
                ? 'حجم الصورة كبير جداً. اختر صورة أصغر.'
                : 'Photo exceeds maximum size. Choose a smaller image.',
            );
            return;
          }
          setReferenceImage(smaller);
          return;
        }
        setReferenceImage(dataUrl);
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    const selectedBudget =
      budgetOptions.find((b) => b.key === budgetRangeKey) ?? budgetOptions[1];
    try {
      const id = await submitDemandRequest({
        requesterName,
        title,
        category,
        notes,
        destinationCountry: dest,
        budgetEgp: selectedBudget.egp,
        budgetRange: selectedBudget.label,
        referenceUrl,
        referenceImage,
        contact,
        locale,
      });
      setCreatedId(id);
      setRequesterName('');
      setContact('');
      setTitle('');
      setNotes('');
      setReferenceUrl('');
      setReferenceImage('');
    } catch (err) {
      console.error(err);
      setError(locale === 'ar' ? 'تعذر حفظ الطلب.' : 'Unable to save request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[720px] px-4 sm:px-8 py-10 sm:py-16 space-y-10">
      <div className="border-b border-[rgba(23,22,20,0.14)] pb-6 space-y-2">
        <h1 className="font-display text-[32px] font-normal text-[#171614]">
          {t('title')}
        </h1>
        <p className="text-[14px] leading-[1.7] text-[#5A554C]">
          {t('subtitle')}
        </p>
      </div>

      {createdId ? (
        <div className="border border-[rgba(23,22,20,0.2)] p-6 space-y-3">
          <h2 className="text-[18px] text-[#171614]">{t('successTitle')}</h2>
          <p className="text-[14px] text-[#785A32] tabular-nums">
            {t('referenceNumberLabel')}: {createdId}
          </p>
          <p className="text-[14px] text-[#5A554C]">
            {t('successBody', { id: createdId })}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('requesterName')}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('contactPhone')}</span>
              <input
                type="tel"
                required
                minLength={6}
                maxLength={40}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('objectTitle')}</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('notes')}</span>
            <textarea
              required
              minLength={4}
              maxLength={2000}
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('budgetRange')}</span>
              <select
                value={budgetRangeKey}
                onChange={(e) =>
                  setBudgetRangeKey(
                    e.target.value as
                      | 'under2000'
                      | '2000to5000'
                      | '5000to10000'
                      | 'over10000',
                  )
                }
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
              >
                {budgetOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('category')}</span>
              <input
                type="text"
                required
                maxLength={100}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('destination')}</span>
              <select
                value={dest}
                onChange={(e) => setDest(e.target.value as DestinationCountry)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[14px] text-[#171614]"
              >
                {SHORTEST_MARKETS_FIRST.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 text-[13px]">
            <label className="block space-y-1.5">
              <span className="text-[#5A554C]">{t('photoOptional')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="w-full py-2.5 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[13px] text-[#171614]"
              />
              <span className="block text-[12px] text-[#5A554C]">
                {t('photoHint')}
              </span>
            </label>
            {photoError && (
              <p role="alert" className="text-[12px] text-[#8B2E2E]">
                {photoError}
              </p>
            )}
            {referenceImage && (
              <div className="flex items-center gap-4 pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={referenceImage}
                  alt={t('photoOptional')}
                  className="w-20 h-20 object-cover border border-[rgba(23,22,20,0.2)]"
                />
                <button
                  type="button"
                  onClick={() => setReferenceImage('')}
                  className="text-[12px] text-[#8B2E2E] underline cursor-pointer"
                >
                  {t('photoRemove')}
                </button>
              </div>
            )}
          </div>

          <label className="block space-y-1.5 text-[13px]">
            <span className="text-[#5A554C]">{t('referenceUrl')}</span>
            <input
              type="url"
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
            />
          </label>

          {error && <p className="text-[13px] text-[#8B2E2E]">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-[52px] bg-[#171614] text-[#F6F2EA] text-[15px] maat-transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('submitting') : t('submit')}
          </button>
        </form>
      )}
    </div>
  );
}
