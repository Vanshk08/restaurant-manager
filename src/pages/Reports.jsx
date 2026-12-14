import React, { useState, useMemo } from 'react';
import {
  IndianRupee,
  ShoppingBag,
  Package,
  TrendingUp,
  Award,
  AlertTriangle,
  Download,
  Calendar,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import StatCard from '../components/common/StatCard';
import VegIndicator from '../components/common/VegIndicator';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  filterOrdersByDateRange,
  buildDailySalesReport,
  buildItemSalesReport,
  buildCategorySales,
  buildPaymentMethodBreakdown,
  isRevenueOrder,
} from '../utils/calculations';
import { exportToCSV } from '../utils/csvExport';

const DATE_PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7days', label: 'Last 7 Days' },
  { key: '30days', label: 'Last 30 Days' },
  { key: 'custom', label: 'Custom Range' },
];

const CATEGORY_COLORS = [
  '#FC8019',
  '#E23744',
  '#F5B731',
  '#10B981',
  '#0EA5E9',
  '#8B5CF6',
];

export default function Reports() {
  const { orders, menuItems, showToast } = useRestaurant();

  const [dateRange, setDateRange] = useState('7days');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [chartTab, setChartTab] = useState('daily'); // daily | weekly | monthly
  const [itemSort, setItemSort] = useState('qty-desc'); // qty-desc | rev-desc | qty-asc

  const rangeOrders = useMemo(
    () => filterOrdersByDateRange(orders, dateRange, customStart, customEnd),
    [orders, dateRange, customStart, customEnd]
  );

  const realizedOrders = useMemo(
    () => rangeOrders.filter(isRevenueOrder),
    [rangeOrders]
  );

  const dailyRows = useMemo(() => buildDailySalesReport(rangeOrders), [rangeOrders]);

  const itemSalesAll = useMemo(
    () => buildItemSalesReport(rangeOrders, menuItems),
    [rangeOrders, menuItems]
  );

  const sortedItemSales = useMemo(() => {
    const copy = [...itemSalesAll];
    if (itemSort === 'rev-desc') return copy.sort((a, b) => b.revenue - a.revenue);
    if (itemSort === 'qty-asc') return copy.sort((a, b) => a.unitsSold - b.unitsSold);
    return copy.sort((a, b) => b.unitsSold - a.unitsSold);
  }, [itemSalesAll, itemSort]);

  const categorySales = useMemo(() => buildCategorySales(rangeOrders), [rangeOrders]);
  const paymentBreakdown = useMemo(() => buildPaymentMethodBreakdown(rangeOrders), [rangeOrders]);

  const summary = useMemo(() => {
    const totalRevenue = realizedOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalOrders = realizedOrders.length;
    const totalItemsSold = realizedOrders.reduce(
      (s, o) => s + o.items.reduce((isum, i) => isum + Number(i.quantity), 0),
      0
    );
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    const byUnits = [...itemSalesAll].sort((a, b) => b.unitsSold - a.unitsSold);
    const highestSelling = byUnits[0] && byUnits[0].unitsSold > 0 ? byUnits[0] : null;
    const soldItems = byUnits.filter((i) => i.unitsSold > 0);
    const lowestSelling =
      byUnits.length > 0 ? byUnits[byUnits.length - 1] : soldItems[soldItems.length - 1] || null;

    return {
      totalRevenue,
      totalOrders,
      totalItemsSold,
      avgOrderValue,
      highestSelling,
      lowestSelling,
    };
  }, [realizedOrders, itemSalesAll]);

  // Dynamic Chart Series for Daily / Weekly / Monthly tabs
  const chartSeries = useMemo(() => {
    if (chartTab === 'daily') {
      return [...dailyRows]
        .reverse()
        .map((d) => ({ label: formatDate(d.date), revenue: d.revenue, orders: d.ordersCount }));
    }

    if (chartTab === 'weekly') {
      const weekMap = {};
      realizedOrders.forEach((o) => {
        const dt = new Date(o.createdAt);
        const startOfWeek = new Date(dt);
        startOfWeek.setDate(dt.getDate() - dt.getDay());
        const key = startOfWeek.toISOString().slice(0, 10);
        if (!weekMap[key]) weekMap[key] = { label: `Wk ${formatDate(key)}`, revenue: 0, orders: 0 };
        weekMap[key].revenue += Number(o.total) || 0;
        weekMap[key].orders += 1;
      });
      return Object.values(weekMap);
    }

    const monthMap = {};
    realizedOrders.forEach((o) => {
      const dt = new Date(o.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const label = dt.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
      if (!monthMap[key]) monthMap[key] = { label, revenue: 0, orders: 0 };
      monthMap[key].revenue += Number(o.total) || 0;
      monthMap[key].orders += 1;
    });
    return Object.values(monthMap);
  }, [chartTab, dailyRows, realizedOrders]);

  const maxChartRev = Math.max(...chartSeries.map((c) => c.revenue), 500);
  const topBestSellers = useMemo(
    () => [...itemSalesAll].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 6),
    [itemSalesAll]
  );
  const maxUnits = Math.max(...topBestSellers.map((i) => i.unitsSold), 1);
  const totalCatRev = Math.max(
    categorySales.reduce((s, c) => s + c.revenue, 0),
    1
  );

  const handleExportCSV = () => {
    const headers = ['Date', 'Orders', 'Items Sold', 'Total Revenue (INR)', 'Cash', 'UPI', 'Card'];
    const rows = dailyRows.map((r) => [
      r.date,
      r.ordersCount,
      r.itemsSold,
      r.revenue,
      r.cash,
      r.upi,
      r.card,
    ]);
    exportToCSV(`biteflow-sales-report-${dateRange}.csv`, headers, rows);
    showToast('Daily sales report exported as CSV.', 'success');
  };

  const handleExportItemsCSV = () => {
    const headers = ['Dish Name', 'Category', 'Units Sold', 'Revenue (INR)', 'Sales Share %'];
    const rows = sortedItemSales.map((r) => [
      r.name,
      r.category,
      r.unitsSold,
      r.revenue,
      r.sharePct,
    ]);
    exportToCSV(`biteflow-item-sales-${dateRange}.csv`, headers, rows);
    showToast('Food item sales report exported as CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Sales &amp; Analytics Reports
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Real-time financial insights derived strictly from settled, non-cancelled orders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-800 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#FC8019]" />
            Export Daily CSV
          </button>
          <button
            type="button"
            onClick={handleExportItemsCSV}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#F5B731]" />
            Export Items CSV
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[#FC8019] mr-1" />
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => setDateRange(preset.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                dateRange === preset.key
                  ? 'bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white shadow-xs'
                  : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {dateRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-stone-700"
            />
            <span className="text-stone-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-xl border border-stone-200 px-3 py-1.5 text-stone-700"
            />
          </div>
        )}
      </div>

      {/* Top 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(summary.totalRevenue)}
          subtitle="Paid orders only"
          icon={IndianRupee}
          accent="orange"
        />
        <StatCard
          title="Settled Orders"
          value={summary.totalOrders}
          subtitle="Cancelled & unpaid excluded"
          icon={ShoppingBag}
          accent="red"
        />
        <StatCard
          title="Total Items Sold"
          value={summary.totalItemsSold}
          subtitle="Dishes served in range"
          icon={Package}
          accent="blue"
        />
        <StatCard
          title="Average Order Value"
          value={formatCurrency(summary.avgOrderValue)}
          subtitle="Mean bill value"
          icon={TrendingUp}
          accent="green"
        />
        <StatCard
          title="Highest-Selling Item"
          value={summary.highestSelling ? summary.highestSelling.name : '—'}
          subtitle={
            summary.highestSelling
              ? `${summary.highestSelling.unitsSold} units • ${formatCurrency(
                  summary.highestSelling.revenue
                )}`
              : 'No sales in range'
          }
          icon={Award}
          accent="amber"
        />
        <StatCard
          title="Lowest-Selling Item"
          value={summary.lowestSelling ? summary.lowestSelling.name : '—'}
          subtitle={
            summary.lowestSelling
              ? `${summary.lowestSelling.unitsSold} units sold`
              : 'No data'
          }
          icon={AlertTriangle}
          accent="stone"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily / Weekly / Monthly Sales Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-bold text-stone-900">Revenue Performance</h3>
              <p className="text-xs text-stone-500">Switch between daily, weekly, and monthly views</p>
            </div>
            <div className="inline-flex rounded-full bg-[#F8F6F2] p-1 border border-stone-200 text-xs font-bold">
              {[
                { key: 'daily', label: 'Daily' },
                { key: 'weekly', label: 'Weekly' },
                { key: 'monthly', label: 'Monthly' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setChartTab(t.key)}
                  className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                    chartTab === t.key ? 'bg-stone-900 text-white' : 'text-stone-600'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {chartSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-stone-400">
              No completed revenue in the selected date filter.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-56 flex items-end gap-3 pt-6 border-b border-stone-100">
                {chartSeries.map((pt) => {
                  const pct = Math.max(8, Math.round((pt.revenue / maxChartRev) * 100));
                  return (
                    <div
                      key={pt.label}
                      className="flex-1 flex flex-col items-center h-full justify-end group"
                    >
                      <span className="text-[10px] font-bold text-stone-500 mb-1 font-mono-num">
                        {formatCurrency(pt.revenue)}
                      </span>
                      <div className="w-full max-w-[52px] flex-1 flex items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t-xl bg-gradient-to-t from-[#E23744] to-[#FC8019] group-hover:opacity-90 transition-all"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-3">
                {chartSeries.map((pt) => (
                  <div key={pt.label} className="flex-1 text-center">
                    <p className="text-[11px] font-semibold text-stone-600 truncate">{pt.label}</p>
                    <p className="text-[10px] text-stone-400">{pt.orders} orders</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Best-Selling Dishes Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
          <h3 className="text-base font-bold text-stone-900 mb-1">Best-Selling Food Items</h3>
          <p className="text-xs text-stone-500 mb-5">Top performers by quantity sold</p>
          {topBestSellers.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-xs text-stone-400">
              No food item sales recorded yet.
            </div>
          ) : (
            <div className="space-y-3.5">
              {topBestSellers.map((item) => {
                const pct = Math.round((item.unitsSold / maxUnits) * 100);
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-stone-800 truncate pr-2">{item.name}</span>
                      <span className="font-bold font-mono-num text-stone-900 shrink-0">
                        {item.unitsSold} units
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F5B731] to-[#FC8019]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Category Distribution & Payment Method Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category-wise Sales */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
          <h3 className="text-base font-bold text-stone-900 mb-1">Category-Wise Sales</h3>
          <p className="text-xs text-stone-500 mb-5">Share of revenue across menu categories</p>
          {categorySales.length === 0 ? (
            <p className="text-xs text-stone-400 py-8 text-center">No category sales in range.</p>
          ) : (
            <div className="space-y-3">
              {categorySales.map((cat, idx) => {
                const pct = Math.round((cat.revenue / totalCatRev) * 100);
                const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                return (
                  <div key={cat.category}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="inline-flex items-center gap-2 font-semibold text-stone-700">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {cat.category}
                      </span>
                      <span className="font-mono-num font-bold text-stone-900">
                        {formatCurrency(cat.revenue)} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Payment Method Distribution */}
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
          <h3 className="text-base font-bold text-stone-900 mb-1">Payment Method Distribution</h3>
          <p className="text-xs text-stone-500 mb-5">Cash vs UPI vs Card settlement split</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {paymentBreakdown.map((pm) => {
              const share =
                summary.totalRevenue > 0
                  ? Math.round((pm.amount / summary.totalRevenue) * 100)
                  : 0;
              return (
                <div
                  key={pm.method}
                  className="rounded-2xl bg-[#F8F6F2] border border-stone-200/70 p-4 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {pm.method}
                    </span>
                    <span className="text-xs font-extrabold text-[#FC8019] font-mono-num">
                      {share}%
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-xl font-extrabold text-stone-900 font-mono-num">
                      {formatCurrency(pm.amount)}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5">{pm.count} transactions</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daily Sales Report Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-stone-900">Daily Sales Report</h3>
            <p className="text-xs text-stone-500">Day-by-day revenue and tender breakdown</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50/80 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100">
              <tr>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-4 py-3.5">Orders</th>
                <th className="px-4 py-3.5">Items Sold</th>
                <th className="px-4 py-3.5">Cash</th>
                <th className="px-4 py-3.5">UPI</th>
                <th className="px-4 py-3.5">Card</th>
                <th className="px-6 py-3.5 text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {dailyRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-stone-400">
                    No settled sales recorded in this date filter.
                  </td>
                </tr>
              ) : (
                dailyRows.map((row) => (
                  <tr key={row.date} className="hover:bg-orange-50/30">
                    <td className="px-6 py-3.5 font-bold text-stone-900">
                      {formatDate(row.date)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num">{row.ordersCount}</td>
                    <td className="px-4 py-3.5 font-mono-num">{row.itemsSold}</td>
                    <td className="px-4 py-3.5 font-mono-num text-stone-600">
                      {formatCurrency(row.cash)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-stone-600">
                      {formatCurrency(row.upi)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-stone-600">
                      {formatCurrency(row.card)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-extrabold font-mono-num text-stone-900">
                      {formatCurrency(row.revenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Food Item Sales Report Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-stone-900">Food Item Sales Report</h3>
            <p className="text-xs text-stone-500">Item-level velocity and revenue share</p>
          </div>
          <select
            value={itemSort}
            onChange={(e) => setItemSort(e.target.value)}
            className="bg-[#F8F6F2] border border-stone-200 rounded-full px-3.5 py-1.5 text-xs font-bold text-stone-700 focus:outline-none"
          >
            <option value="qty-desc">Sort: Highest Quantity Sold</option>
            <option value="rev-desc">Sort: Highest Revenue Generated</option>
            <option value="qty-asc">Sort: Lowest Quantity Sold</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50/80 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100">
              <tr>
                <th className="px-6 py-3.5">Food Item</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Units Sold</th>
                <th className="px-4 py-3.5">Revenue</th>
                <th className="px-6 py-3.5 text-right">% of Total Sales</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sortedItemSales.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-xs text-stone-400">
                    No food items or sales data yet.
                  </td>
                </tr>
              ) : (
                sortedItemSales.map((row) => (
                  <tr key={row.name} className="hover:bg-orange-50/30">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2">
                        <VegIndicator isVeg={row.isVeg} />
                        <span className="font-bold text-stone-900">{row.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-stone-600">{row.category}</td>
                    <td className="px-4 py-3.5 font-bold font-mono-num text-stone-900">
                      {row.unitsSold}
                    </td>
                    <td className="px-4 py-3.5 font-bold font-mono-num text-stone-900">
                      {formatCurrency(row.revenue)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono-num text-xs font-semibold text-stone-600">
                      {row.sharePct}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
