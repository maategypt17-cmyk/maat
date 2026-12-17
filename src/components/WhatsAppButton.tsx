'use client';

import { useStore } from '@/components/StoreProvider';

export function WhatsAppButton({
  message,
  label,
  className = '',
}: {
  message?: string;
  label?: string;
  className?: string;
}) {
  const { locale, settings } = useStore();
  const digits = settings.whatsappNumber.replace(/\D/g, '');
  if (!digits) return null;

  const text =
    message ||
    (locale === 'ar'
      ? 'مرحباً، أود الاستفسار عن قطعة في دار ماعت.'
      : 'Hello, I have a question regarding a MAAT object.');
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  const ctaLabel =
    label ||
    (locale === 'ar'
      ? 'تواصل عبر واتساب'
      : 'Message on WhatsApp');

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[40px] items-center justify-center border border-[#785A32] px-4 text-[13px] text-[#785A32] hover:bg-[#785A32] hover:text-[#F6F2EA] maat-transition ${className}`}
    >
      {ctaLabel}
    </a>
  );
}
