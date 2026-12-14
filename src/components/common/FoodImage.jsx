import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

export default function FoodImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100 text-orange-400 ${className}`}
      >
        <UtensilsCrossed className="w-7 h-7" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
