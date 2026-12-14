import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  Clock,
  Plus,
  CheckCheck,
  Trash2,
  UserCircle2,
  ChevronDown,
  RotateCcw,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency, formatTime } from '../../utils/formatters';
import ConfirmDialog from '../common/ConfirmDialog';

export default function Topbar({ onMenuClick }) {
  const navigate = useNavigate();
  const { user, restaurantProfile, signOut } = useAuth();
  const {
    orders,
    menuItems,
    tables,
    notifications,
    markAllNotificationsRead,
    clearNotifications,
    clearAllData,
  } = useRestaurant();

  const [now, setNow] = useState(new Date());
  const [query, setQuery] = useState('');
  const [showSearchDrop, setShowSearchDrop] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchDrop(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { orders: [], dishes: [], tables: [] };
    return {
      orders: orders
        .filter(
          (o) =>
            o.id.toLowerCase().includes(q) ||
            o.tableNumber.toLowerCase().includes(q) ||
            (o.customerName || '').toLowerCase().includes(q)
        )
        .slice(0, 3),
      dishes: menuItems
        .filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q))
        .slice(0, 3),
      tables: tables
        .filter((t) => t.number.toLowerCase().includes(q) || t.zone.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [query, orders, menuItems, tables]);

  const hasResults =
    searchResults.orders.length > 0 ||
    searchResults.dishes.length > 0 ||
    searchResults.tables.length > 0;

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-stone-200/80 px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
      {/* Left: Mobile Menu + Restaurant Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-stone-600 hover:bg-stone-100 cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="hidden sm:block min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-bold text-stone-900 truncate">
              {restaurantProfile.name}
              {restaurantProfile.subtitle ? ` — ${restaurantProfile.subtitle}` : ''}
            </h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Open
            </span>
          </div>
          {restaurantProfile.address && (
            <p className="text-xs text-stone-400 truncate hidden md:block">
              {restaurantProfile.address}
            </p>
          )}
        </div>
      </div>

      {/* Center: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setShowSearchDrop(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSearchDrop(true);
            }}
            placeholder="Search order ID, table, or dish..."
            className="w-full bg-[#F8F6F2] border border-stone-200/90 rounded-full py-2 pl-10 pr-4 text-sm text-stone-800 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:border-[#FC8019] focus:ring-2 focus:ring-orange-500/15 transition-all"
          />
        </div>

        {showSearchDrop && query.trim() && (
          <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
            {!hasResults ? (
              <div className="p-4 text-center text-xs text-stone-500">
                No matching orders, dishes, or tables for "{query}"
              </div>
            ) : (
              <div className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                {searchResults.orders.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Orders
                    </p>
                    {searchResults.orders.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDrop(false);
                          setQuery('');
                          navigate(`/orders?q=${encodeURIComponent(o.id)}`);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-orange-50 text-left text-xs cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-stone-900 font-mono-num">{o.id}</span>
                          <span className="text-stone-500 ml-2">
                            {o.tableNumber} • {o.customerName}
                          </span>
                        </div>
                        <span className="font-semibold text-stone-700 font-mono-num">
                          {formatCurrency(o.total)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.dishes.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Menu Items
                    </p>
                    {searchResults.dishes.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDrop(false);
                          setQuery('');
                          navigate(`/orders/new?q=${encodeURIComponent(d.name)}`);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-orange-50 text-left text-xs cursor-pointer"
                      >
                        <span className="font-semibold text-stone-800">{d.name}</span>
                        <span className="text-stone-500 font-mono-num">{formatCurrency(d.price)}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.tables.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                      Tables
                    </p>
                    {searchResults.tables.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setShowSearchDrop(false);
                          setQuery('');
                          navigate('/tables');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-orange-50 text-left text-xs cursor-pointer"
                      >
                        <span className="font-semibold text-stone-800">
                          {t.number} ({t.zone})
                        </span>
                        <span className="text-stone-500">{t.status}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: DateTime + Quick Order CTA + Notifications + Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Live Date & Time */}
        <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F8F6F2] border border-stone-200/70 text-xs">
          <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
          <span className="font-medium text-stone-600">
            {now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}
          </span>
          <span className="text-stone-300">|</span>
          <span className="font-bold text-stone-900 font-mono-num">
            {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
          </span>
        </div>

        {/* Take Order CTA */}
        <button
          type="button"
          onClick={() => navigate('/orders/new')}
          className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5B731] hover:bg-[#eab027] text-stone-900 font-bold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          New Order
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setShowNotifs((v) => !v)}
            className="relative p-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#E23744] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Live Activity ({notifications.length})
                </span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-semibold text-[#FC8019] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" /> Read all
                    </button>
                  )}
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={clearNotifications}
                      className="text-[11px] text-stone-400 hover:text-rose-600 cursor-pointer"
                      title="Clear notifications"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-stone-400">All caught up!</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-xs ${n.read ? 'bg-white' : 'bg-orange-50/50'}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-stone-900">{n.title}</span>
                        <span className="text-[10px] text-stone-400">{formatTime(n.time)}</span>
                      </div>
                      <p className="text-stone-600 mt-0.5">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setShowProfile((v) => !v)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-stone-200 bg-white hover:bg-stone-50 transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FC8019] to-[#E23744] text-white flex items-center justify-center text-xs font-bold">
              <UserCircle2 className="w-4 h-4" />
            </div>
            <div className="hidden md:block text-left leading-tight">
              <p className="text-xs font-bold text-stone-900 truncate max-w-[120px]">
                {restaurantProfile.managerName || 'Manager'}
              </p>
              <p className="text-[10px] text-stone-400 truncate max-w-[120px]">
                {user?.email || 'POS Terminal'}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-stone-400 hidden md:block" />
          </button>

          {showProfile && (
            <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-stone-200 overflow-hidden z-50 p-2">
              <div className="px-3 py-2 border-b border-stone-100 mb-1">
                <p className="text-xs font-bold text-stone-900 truncate">
                  {restaurantProfile.managerName || 'Restaurant Manager'}
                </p>
                <p className="text-[11px] text-stone-500 truncate">
                  {user?.email || 'Active POS Session'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProfile(false);
                  navigate('/reports');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <UserCircle2 className="w-4 h-4 text-stone-400" />
                Daily Sales Summary
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowProfile(false);
                  setConfirmClear(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Clear All Data
              </button>
              <div className="my-1 border-t border-stone-100" />
              <button
                type="button"
                onClick={() => {
                  setShowProfile(false);
                  signOut();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-stone-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={clearAllData}
        title="Clear All Saved Data?"
        message="This will permanently remove all orders, tables, and menu items saved for your account."
        confirmText="Clear Everything"
        variant="danger"
      />
    </header>
  );
}
