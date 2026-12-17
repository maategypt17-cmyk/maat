import type { Locale } from '@/types/maat';

export function MaatMark({
  locale,
  size = 28,
}: {
  locale: Locale;
  size?: number;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" fill="#171614" />
        <rect
          x="2.5"
          y="2.5"
          width="27"
          height="27"
          fill="none"
          stroke="#785A32"
          strokeWidth="1"
        />
        <line
          x1="7"
          y1="21.5"
          x2="25"
          y2="21.5"
          stroke="#785A32"
          strokeWidth="1.2"
        />
        <path
          d="M9 18.5V10.5L16 15.5L23 10.5V18.5"
          fill="none"
          stroke="#F6F2EA"
          strokeWidth="1.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
      </svg>
      <span className="text-[15px] tracking-[0.22em] font-normal text-[#171614] whitespace-nowrap">
        {locale === 'ar' ? 'ماعت · MAAT' : 'MAAT · ماعت'}
      </span>
    </span>
  );
}
