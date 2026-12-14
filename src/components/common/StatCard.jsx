import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  accent = 'orange',
}) {
  const accentMap = {
    orange: 'bg-orange-50 text-[#FC8019] border-orange-100',
    red: 'bg-rose-50 text-[#E23744] border-rose-100',
    green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    blue: 'bg-sky-50 text-sky-600 border-sky-100',
    stone: 'bg-stone-100 text-stone-700 border-stone-200',
  };

  const isPositive = trend === undefined ? null : trend >= 0;

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs card-hover">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl font-extrabold text-stone-900 font-mono-num tracking-tight">
            {value}
          </p>
        </div>
        {Icon && (
          <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.orange}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtitle || trend !== undefined) && (
        <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
          {trend !== undefined ? (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                isPositive ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {isPositive ? '+' : ''}
              {trend}%
            </span>
          ) : (
            <span className="text-stone-500 truncate">{subtitle}</span>
          )}
          {trendLabel && <span className="text-stone-400 truncate">{trendLabel}</span>}
          {trend !== undefined && subtitle && (
            <span className="text-stone-400 truncate">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
}
