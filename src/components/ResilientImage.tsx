'use client';

import { useState } from 'react';

export function ResilientImage({
  src,
  alt,
  className = '',
  priority = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-[#EFEAE0] flex items-center justify-center border border-[rgba(23,22,20,0.1)] ${className}`}
      >
        <span className="text-xs tracking-[0.2em] text-[#5A554C]">MAAT</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
