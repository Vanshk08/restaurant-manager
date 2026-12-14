import React from 'react';

const STATUS_STYLES = {
  // Order statuses
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-sky-50 text-sky-700 border-sky-200',
  Preparing: 'bg-orange-50 text-orange-700 border-orange-200',
  Ready: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Served: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Completed: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Cancelled: 'bg-rose-50 text-rose-700 border-rose-200',

  // Payment statuses
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',

  // Table statuses
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Occupied: 'bg-rose-50 text-rose-700 border-rose-200',
  Reserved: 'bg-amber-50 text-amber-700 border-amber-200',
  Cleaning: 'bg-stone-100 text-stone-600 border-stone-300',

  // Priority
  High: 'bg-rose-100 text-rose-700 border-rose-200',
  Normal: 'bg-stone-100 text-stone-600 border-stone-200',
};

const DOT_COLORS = {
  Pending: 'bg-amber-500',
  Accepted: 'bg-sky-500',
  Preparing: 'bg-orange-500',
  Ready: 'bg-emerald-500',
  Served: 'bg-indigo-500',
  Completed: 'bg-emerald-600',
  Cancelled: 'bg-rose-500',
  Paid: 'bg-emerald-500',
  Failed: 'bg-rose-500',
  Available: 'bg-emerald-500',
  Occupied: 'bg-rose-500',
  Reserved: 'bg-amber-500',
  Cleaning: 'bg-stone-500',
  High: 'bg-rose-500',
  Normal: 'bg-stone-400',
};

export default function StatusBadge({ status, showDot = true, size = 'sm' }) {
  const style = STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  const dot = DOT_COLORS[status] || 'bg-stone-400';
  const sizeClass = size === 'xs' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border whitespace-nowrap ${style} ${sizeClass}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />}
      {status}
    </span>
  );
}
