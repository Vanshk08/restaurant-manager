import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  Grid2x2,
  ChefHat,
  ReceiptIndianRupee,
  UtensilsCrossed,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Flame,
  X,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import ConfirmDialog from '../common/ConfirmDialog';

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { orders, clearAllData } = useRestaurant();
  const [confirmReset, setConfirmReset] = useState(false);

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'Completed' && o.status !== 'Cancelled'
  ).length;
  const kitchenQueueCount = orders.filter((o) =>
    ['Pending', 'Accepted', 'Preparing'].includes(o.status)
  ).length;
  const pendingBillsCount = orders.filter(
    (o) => o.status !== 'Cancelled' && o.paymentStatus !== 'Paid'
  ).length;

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      to: '/orders',
      label: 'Orders',
      icon: ClipboardList,
      badge: activeOrdersCount || null,
      end: true,
    },
    { to: '/orders/new', label: 'New Order', icon: PlusCircle, highlight: true },
    { to: '/tables', label: 'Tables', icon: Grid2x2 },
    {
      to: '/kitchen',
      label: 'Kitchen Display',
      icon: ChefHat,
      badge: kitchenQueueCount || null,
      badgeTone: 'amber',
    },
    {
      to: '/billing',
      label: 'Billing & Payments',
      icon: ReceiptIndianRupee,
      badge: pendingBillsCount || null,
      badgeTone: 'rose',
    },
    { to: '/menu', label: 'Menu Management', icon: UtensilsCrossed },
    { to: '/reports', label: 'Sales & Reports', icon: BarChart3 },
  ];

  const renderLinks = (isCollapsed) => (
    <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            title={isCollapsed ? item.label : undefined}
            className={({ isActive }) =>
              `group flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'justify-between px-3.5'
              } py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white shadow-md shadow-orange-500/20'
                  : item.highlight
                  ? 'text-[#FC8019] bg-orange-50/80 hover:bg-orange-100/80 border border-orange-200/70'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      isActive ? 'text-white' : item.highlight ? 'text-[#FC8019]' : 'text-stone-500 group-hover:text-stone-800'
                    }`}
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && item.badge && (
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : item.badgeTone === 'rose'
                        ? 'bg-rose-100 text-rose-700'
                        : item.badgeTone === 'amber'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-stone-200/80 shrink-0 transition-all duration-200 no-print ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-stone-100 px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E23744] flex items-center justify-center text-white shadow-md shadow-orange-500/25 shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-display font-bold text-lg tracking-tight text-stone-900 block leading-none">
                  Bite<span className="text-[#FC8019]">Flow</span>
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                  Kitchen & POS
                </span>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pt-3">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              title="Expand sidebar"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {renderLinks(collapsed)}

        {/* Footer Clear Data */}
        <div className="p-3 border-t border-stone-100">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            title="Clear All Data"
            className={`w-full flex items-center ${
              collapsed ? 'justify-center px-2' : 'gap-2.5 px-3.5'
            } py-2.5 rounded-xl text-xs font-semibold text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Clear All Data</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-2xl z-10">
            <div className="h-16 flex items-center justify-between px-4 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E23744] flex items-center justify-center text-white">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-display font-bold text-lg text-stone-900 block leading-none">
                    Bite<span className="text-[#FC8019]">Flow</span>
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
                    Restaurant Suite
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderLinks(false)}
            <div className="p-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-stone-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear All Data</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={clearAllData}
        title="Clear All Saved Data?"
        message="This will permanently remove all orders, tables, menu items, and notifications saved in localStorage."
        confirmText="Clear Everything"
        variant="danger"
      />
    </>
  );
}
