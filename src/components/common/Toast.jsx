import React from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

const STYLES = {
  success: {
    wrap: 'bg-stone-900 text-white border-stone-800',
    icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
  },
  error: {
    wrap: 'bg-rose-950 text-white border-rose-800',
    icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
  },
  warning: {
    wrap: 'bg-amber-950 text-white border-amber-800',
    icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
  },
  info: {
    wrap: 'bg-stone-900 text-white border-stone-800',
    icon: <Info className="w-5 h-5 text-orange-400 shrink-0" />,
  },
};

export default function ToastContainer() {
  const { toasts, dismissToast } = useRestaurant();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-60 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none no-print">
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.success;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto animate-toast rounded-2xl border px-4 py-3.5 shadow-xl flex items-start gap-3 ${cfg.wrap}`}
          >
            {cfg.icon}
            <div className="flex-1 min-w-0">
              {toast.title && <p className="text-xs font-bold tracking-wide uppercase text-orange-300 mb-0.5">{toast.title}</p>}
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-stone-400 hover:text-white p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
