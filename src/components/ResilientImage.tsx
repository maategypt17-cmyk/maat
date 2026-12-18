'use client';

import { useState } from 'react';

const LOCAL_WEBP_MAP: Record<string, { w640: string; w1200: string }> = {
  '/images/atelier-plinth.jpg': {
    w640: '/images/atelier-plinth-640.webp',
    w1200: '/images/atelier-plinth-1200.webp',
  },
  '/images/sand-study.jpg': {
    w640: '/images/sand-study-640.webp',
    w1200: '/images/sand-study-1200.webp',
  },
};

export function ResilientImage({
  src,
  alt,
  className = '',
  priority = false,
  sizes = '(max-width: 768px) 100vw, 50vw',
}: {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-line/60 flex items-center justify-center border border-line ${className}`}
      >
        <span className="text-[14px] tracking-[0.08em] text-muted">MAAT</span>
      </div>
    );
  }

  const webp = LOCAL_WEBP_MAP[src];

  return (
    <picture className="block w-full h-full">
      {webp && (
        <source
          type="image/webp"
          srcSet={`${webp.w640} 640w, ${webp.w1200} 1200w`}
          sizes={sizes}
        />
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        onError={() => setFailed(true)}
        className={className}
      />
    </picture>
  );
}
