import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Armchair,
  Users,
  TrendingUp,
  Plus,
  ArrowRight,
  Flame,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import FoodImage from '../components/common/FoodImage';
import VegIndicator from '../components/common/VegIndicator';
import { formatCurrency, formatTime, toDateKey } from '../utils/formatters';
import {
  buildItemSalesReport,
  buildLast7DaysSeries,
  isRevenueOrder,
} from '../utils/calculations';

export default function Dashboard() {
  const navigate = useNavigate();
  const { orders, tables, menuItems } = useRestaurant();
  const [hoveredBar, setHoveredBar] = useState(null);

  const todayKey = toDateKey(new Date().toISOString());

  const stats = useMemo(() => {
    const todaysOrders = orders.filter((o) => toDateKey(o.createdAt) === todayKey);
    const todaysNonCancelled = todaysOrders.filter((o) => o.status !== 'Cancelled');
    const todaysPaid = todaysOrders.filter(isRevenueOrder);

    const totalSalesToday = todaysPaid.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const pendingOrdersCount = orders.filter((o) =>
      ['Pending', 'Accepted', 'Preparing'].includes(o.status)
    ).length;
    const completedTodayCount = todaysOrders.filter((o) => o.status === 'Completed').length;

    const availableTablesCount = tables.filter((t) => t.status === 'Available').length;
    const occupiedTablesCount = tables.filter((t) => t.status === 'Occupied').length;
    const reservedTablesCount = tables.filter((t) => t.status === 'Reserved').length;
    const cleaningTablesCount = tables.filter((t) => t.status === 'Cleaning').length;

    const avgOrderValue =
      todaysPaid.length > 0
        ? Math.round(totalSalesToday / todaysPaid.length)
        : todaysNonCancelled.length > 0
        ? Math.round(
            todaysNonCancelled.reduce((s, o) => s + o.total, 0) / todaysNonCancelled.length
          )
        : 0;

    return {
      totalSalesToday,
      totalOrdersToday: todaysNonCancelled.length,
      pendingOrdersCount,
      completedTodayCount,
      availableTablesCount,
      occupiedTablesCount,
      reservedTablesCount,
      cleaningTablesCount,
      avgOrderValue,
      occupancyPct: tables.length ? Math.round((occupiedTablesCount / tables.length) * 100) : 0,
    };
  }, [orders, tables, todayKey]);

  const sevenDaySeries = useMemo(() => buildLast7DaysSeries(orders), [orders]);
  const maxRevenue = Math.max(...sevenDaySeries.map((d) => d.revenue), 1000);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  const popularDishes = useMemo(() => {
    const report = buildItemSalesReport(orders, menuItems);
    return report.sort((a, b) => b.unitsSold - a.unitsSold).slice(0, 5);
  }, [orders, menuItems]);

  const statusOverview = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'Pending' || o.status === 'Accepted').length;
    const preparing = orders.filter((o) => o.status === 'Preparing').length;
    const ready = orders.filter((o) => o.status === 'Ready' || o.status === 'Served').length;
    const completed = orders.filter((o) => o.status === 'Completed').length;
    const totalActive = Math.max(pending + preparing + ready + completed, 1);

    return [
      { label: 'Pending / Accepted', count: pending, color: 'bg-amber-500', pct: Math.round((pending / totalActive) * 100) },
      { label: 'Preparing', count: preparing, color: 'bg-[#FC8019]', pct: Math.round((preparing / totalActive) * 100) },
      { label: 'Ready / Served', count: ready, color: 'bg-sky-500', pct: Math.round((ready / totalActive) * 100) },
      { label: 'Completed', count: completed, color: 'bg-emerald-500', pct: Math.round((completed / totalActive) * 100) },
    ];
  }, [orders]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (stats.occupancyPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Restaurant Overview
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Live snapshot of today&apos;s orders, kitchen pipeline, floor occupancy, and revenue.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/kitchen')}
            className="px-4 py-2.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors cursor-pointer"
          >
            Open Kitchen Display
          </button>
          <button
            type="button"
            onClick={() => navigate('/orders/new')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Take New Order
          </button>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sales Today"
          value={formatCurrency(stats.totalSalesToday)}
          subtitle="Paid orders today"
          icon={IndianRupee}
          accent="orange"
        />
        <StatCard
          title="Total Orders Today"
          value={stats.totalOrdersToday}
          subtitle={`${stats.completedTodayCount} completed`}
          icon={ShoppingBag}
          accent="red"
        />
        <StatCard
          title="Active Kitchen Queue"
          value={stats.pendingOrdersCount}
          subtitle="Pending, Accepted & Preparing"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Average Order Value"
          value={formatCurrency(stats.avgOrderValue)}
          subtitle="Per settled check today"
          icon={TrendingUp}
          accent="green"
        />
      </div>

      {/* Secondary Floor & Order Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Completed Orders Today"
          value={stats.completedTodayCount}
          subtitle="Settled & closed"
          icon={CheckCircle2}
          accent="green"
        />
        <StatCard
          title="Available Tables"
          value={stats.availableTablesCount}
          subtitle={`Out of ${tables.length} total tables`}
          icon={Armchair}
          accent="blue"
        />
        <StatCard
          title="Occupied Tables"
          value={stats.occupiedTablesCount}
          subtitle={`${stats.reservedTablesCount} reserved • ${stats.cleaningTablesCount} cleaning`}
          icon={Users}
          accent="red"
        />
      </div>

      {/* Charts & Occupancy Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 7-Day Sales Overview Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-base font-bold text-stone-900">Sales Overview (Last 7 Days)</h3>
              <p className="text-xs text-stone-500">
                Realized revenue from completed &amp; paid orders
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/reports')}
              className="text-xs font-bold text-[#FC8019] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Full Analytics <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative h-64 flex items-end justify-between gap-2 sm:gap-4 pt-8 pb-2 px-1 border-b border-stone-100">
            {sevenDaySeries.map((day, idx) => {
              const heightPct = Math.max(6, Math.round((day.revenue / maxRevenue) * 100));
              const isToday = idx === sevenDaySeries.length - 1;
              return (
                <div
                  key={day.dateKey}
                  onMouseEnter={() => setHoveredBar(day)}
                  onMouseLeave={() => setHoveredBar(null)}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative cursor-pointer"
                >
                  {/* Tooltip */}
                  {hoveredBar?.dateKey === day.dateKey && (
                    <div className="absolute -top-2 z-10 bg-stone-900 text-white text-[11px] rounded-xl px-2.5 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                      <p className="font-bold font-mono-num">{formatCurrency(day.revenue)}</p>
                      <p className="text-stone-300">{day.orders} orders</p>
                    </div>
                  )}

                  <span className="text-[10px] font-semibold text-stone-400 mb-1.5 font-mono-num hidden sm:block">
                    {day.revenue > 0 ? formatCurrency(day.revenue) : '₹0'}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        isToday
                          ? 'bg-gradient-to-t from-[#E23744] to-[#FC8019] shadow-md shadow-orange-500/20'
                          : 'bg-orange-200 group-hover:bg-[#FC8019]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5 px-1">
            {sevenDaySeries.map((day, idx) => (
              <div key={day.dateKey} className="flex-1 text-center">
                <p
                  className={`text-[11px] font-semibold ${
                    idx === sevenDaySeries.length - 1 ? 'text-[#FC8019]' : 'text-stone-500'
                  }`}
                >
                  {day.shortDay}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Table Occupancy & Order Status Overview */}
        <div className="space-y-6">
          {/* Table Occupancy Donut */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-stone-900">Table Occupancy</h3>
              <button
                type="button"
                onClick={() => navigate('/tables')}
                className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
              >
                Floor Plan
              </button>
            </div>
            <div className="flex items-center gap-5">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#F3EFEA"
                    strokeWidth="12"
                  />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="#FC8019"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-extrabold text-stone-900 font-mono-num">
                    {stats.occupancyPct}%
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                    Occupied
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-stone-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Available
                  </span>
                  <span className="font-bold font-mono-num">{stats.availableTablesCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-stone-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E23744]" /> Occupied
                  </span>
                  <span className="font-bold font-mono-num">{stats.occupiedTablesCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-stone-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Reserved
                  </span>
                  <span className="font-bold font-mono-num">{stats.reservedTablesCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-stone-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-stone-400" /> Cleaning
                  </span>
                  <span className="font-bold font-mono-num">{stats.cleaningTablesCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Order Status Breakdown */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-6 shadow-xs">
            <h3 className="text-base font-bold text-stone-900 mb-4">Order Status Overview</h3>
            <div className="space-y-3">
              {statusOverview.map((row) => (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-stone-600">{row.label}</span>
                    <span className="font-bold text-stone-900 font-mono-num">{row.count}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color} transition-all duration-300`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders & Popular Dishes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-stone-900">Recent Orders</h3>
              <p className="text-xs text-stone-500">Latest dining and takeaway tickets</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-bold text-[#FC8019] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All Orders <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50/70 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                <tr>
                  <th className="px-6 py-3">Order ID</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-6 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-xs text-stone-400">
                      No orders yet. Create a new order to see live activity here.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/orders?q=${order.id}`)}
                      className="hover:bg-orange-50/40 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3.5 font-bold text-stone-900 font-mono-num">
                        {order.id}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-stone-700">
                        {order.tableNumber}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 text-xs max-w-[200px] truncate">
                        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-stone-900 font-mono-num">
                        {formatCurrency(order.total)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-stone-500">
                        {formatTime(order.createdAt)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <StatusBadge status={order.status} size="xs" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Popular Food Items */}
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FC8019]" />
              <h3 className="text-base font-bold text-stone-900">Popular Dishes</h3>
            </div>
            <span className="text-[11px] font-semibold text-stone-400">By units sold</span>
          </div>
          <div className="p-4 space-y-3">
            {popularDishes.length === 0 ? (
              <p className="py-10 text-center text-xs text-stone-400">
                No dishes sold yet.
              </p>
            ) : (
              popularDishes.map((dish, idx) => (
                <div
                  key={dish.name}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#F8F6F2] transition-colors"
                >
                  <span className="w-5 text-xs font-extrabold text-stone-400 font-mono-num">
                    #{idx + 1}
                  </span>
                  <FoodImage
                    src={dish.image}
                    alt={dish.name}
                    className="w-11 h-11 rounded-xl object-cover shrink-0 border border-stone-100"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={dish.isVeg} />
                      <p className="text-xs font-bold text-stone-900 truncate">{dish.name}</p>
                    </div>
                    <p className="text-[11px] text-stone-500 mt-0.5">
                      {dish.category} • <span className="font-semibold text-stone-700">{dish.unitsSold} sold</span>
                    </p>
                  </div>
                  <span className="text-xs font-bold text-stone-900 font-mono-num">
                    {formatCurrency(dish.revenue)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
