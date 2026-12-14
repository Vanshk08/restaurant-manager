import React from 'react';

export default function VegIndicator({ isVeg, size = 'sm' }) {
  const box = size === 'sm' ? 'w-4 h-4' : 'w-4.5 h-4.5';
  const dot = size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5';

  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      className={`inline-flex items-center justify-center rounded-[4px] border-[1.5px] shrink-0 bg-white ${box} ${
        isVeg ? 'border-emerald-600' : 'border-rose-600'
      }`}
    >
      <span
        className={`rounded-full ${dot} ${isVeg ? 'bg-emerald-600' : 'bg-rose-600'}`}
      />
    </span>
  );
}
