'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { submitDemandRequest } from '@/lib/store-service';
import { DEPARTMENTS } from '@/lib/departments-catalog';
import { SHORTEST_MARKETS_FIRST } from '@/lib/delivery';
import type { DestinationCountry } from '@/types/maat';

export default function DemandPage() {
  const t = useTranslations('demand');
  const tDest = useTranslations('destinations');
  const { locale, destination } = useStore();

  const [requesterName, setRequesterName] = useState('');
  const [contact, setContact] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(DEPARTMENTS[0].en);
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
    <div className="mx-auto max-w-[740px] px-4 sm:px-8 py-14 sm:py-24 space-y-12">
      <div className="border-b border-line pb-8 space-y-3">
        <h1 className="font-display text-[34px] sm:text-[46px] font-normal text-green leading-[1.15]">
          {t('title')}
        </h1>
        <p className="text-[16px] leading-[1.9] text-muted max-w-[60ch]">
          {t('subtitle')}
        </p>
        <p className="text-[14px] text-gold">{t('responseTimeNote')}</p>
      </div>

      {createdId ? (
        <div className="border-t border-b border-gold py-8 space-y-3">
          <h2 className="font-display text-[26px] text-green">{t('successTitle')}</h2>
          <p className="text-[15px] text-green tabular-nums">
            {t('referenceNumberLabel')}: {createdId}
          </p>
          <p className="text-[15px] text-muted">
            {t('successBody', { id: createdId })}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('requesterName')}</span>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
                className="maat-input"
              />
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('contactPhone')}</span>
              <input
                type="tel"
                required
                minLength={6}
                maxLength={40}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="maat-input"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('objectTitle')}</span>
            <input
              type="text"
              required
              minLength={2}
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="maat-input"
            />
          </label>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('notes')}</span>
            <textarea
              required
              minLength={4}
              maxLength={2000}
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="maat-input h-auto py-3"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('budgetRange')}</span>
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
                className="maat-input bg-ivory text-ink"
              >
                {budgetOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('category')}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="maat-input bg-ivory text-ink"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept.id} value={dept.en}>
                    {locale === 'ar' ? dept.ar : dept.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5 text-[14px]">
              <span className="text-muted">{t('destination')}</span>
              <select
                value={dest}
                onChange={(e) => setDest(e.target.value as DestinationCountry)}
                className="maat-input bg-ivory text-ink"
              >
                {SHORTEST_MARKETS_FIRST.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2.5 text-[14px]">
            <label className="block space-y-2">
              <span className="text-muted">{t('photoOptional')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="w-full py-3 bg-transparent border-b border-line text-[14px] text-ink file:me-4 file:border file:border-green file:bg-transparent file:px-4 file:py-1.5 file:text-green file:cursor-pointer"
              />
              <span className="block text-[13px] text-muted">
                {t('photoHint')}
              </span>
            </label>
            {photoError && (
              <p role="alert" className="text-[13px] text-ink border-s-2 border-gold ps-3">
                {photoError}
              </p>
            )}
            {referenceImage && (
              <div className="flex items-center gap-4 pt-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={referenceImage}
                  alt={t('photoOptional')}
                  className="w-20 h-24 object-cover border border-line"
                />
                <button
                  type="button"
                  onClick={() => setReferenceImage('')}
                  className="text-[13px] text-muted hover:text-ink underline cursor-pointer"
                >
                  {t('photoRemove')}
                </button>
              </div>
            )}
          </div>

          <label className="block space-y-1.5 text-[14px]">
            <span className="text-muted">{t('referenceUrl')}</span>
            <input
              type="url"
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              className="maat-input"
            />
          </label>

          {error && (
            <p role="alert" className="text-[14px] text-ink border-s-2 border-gold ps-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="maat-btn-primary w-full text-[15px] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? t('submitting') : t('submit')}
          </button>
        </form>
      )}
    </div>
  );
}
