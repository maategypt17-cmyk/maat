'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useStore } from '@/components/StoreProvider';
import { submitDemandRequest } from '@/lib/store-service';
import type { DestinationCountry } from '@/types/maat';

const DESTINATIONS: DestinationCountry[] = [
  'EG_CAIRO',
  'EG_OTHER',
  'SA',
  'AE',
  'INTL',
];

export default function DemandPage() {
  const t = useTranslations('demand');
  const tDest = useTranslations('destinations');
  const { locale, destination } = useStore();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Objects');
  const [notes, setNotes] = useState('');
  const [dest, setDest] = useState<DestinationCountry>(destination);
  const [budgetEgp, setBudgetEgp] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const id = await submitDemandRequest({
        title,
        category,
        notes,
        destinationCountry: dest,
        budgetEgp: Number(budgetEgp) || 0,
        referenceUrl,
        contact,
        locale,
      });
      setCreatedId(id);
      setTitle('');
      setNotes('');
      setBudgetEgp('');
      setReferenceUrl('');
      setContact('');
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
        <h1 className="text-[28px] font-normal text-[#171614]">{t('title')}</h1>
        <p className="text-[14px] leading-[1.7] text-[#5A554C]">
          {t('subtitle')}
        </p>
      </div>

      {createdId ? (
        <div className="border border-[rgba(23,22,20,0.2)] p-6 space-y-3">
          <h2 className="text-[18px] text-[#171614]">{t('successTitle')}</h2>
          <p className="text-[14px] text-[#785A32]">
            {t('successBody', { id: createdId })}
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                {DESTINATIONS.map((d) => (
                  <option key={d} value={d}>
                    {tDest(d)}
                  </option>
                ))}
              </select>
            </label>
          </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('budget')}</span>
              <input
                type="number"
                min={0}
                max={1000000}
                value={budgetEgp}
                onChange={(e) => setBudgetEgp(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614] tabular-nums"
              />
            </label>

            <label className="block space-y-1.5 text-[13px]">
              <span className="text-[#5A554C]">{t('contact')}</span>
              <input
                type="text"
                required
                minLength={4}
                maxLength={160}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="w-full h-12 px-3 bg-transparent border border-[rgba(23,22,20,0.22)] text-[15px] text-[#171614]"
              />
            </label>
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
