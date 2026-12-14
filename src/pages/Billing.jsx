import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ReceiptIndianRupee,
  Printer,
  CheckCircle2,
  Banknote,
  Smartphone,
  CreditCard,
  AlertCircle,
  Flame,
  Tag,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useRestaurant } from '../context/RestaurantContext';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import { calculateOrderTotals } from '../utils/calculations';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function Billing() {
  const [searchParams] = useSearchParams();
  const { restaurantProfile } = useAuth();
  const { orders, processPayment, markPaymentFailed, updateOrderDiscount } = useRestaurant();

  const [filterTab, setFilterTab] = useState('Pending'); // Pending | Paid | All
  const [search, setSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState(searchParams.get('orderId') || '');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [discountPct, setDiscountPct] = useState(0);
  const [flatDiscount, setFlatDiscount] = useState(0);

  const billableOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (o.status === 'Cancelled') return false;
      if (filterTab === 'Pending' && o.paymentStatus === 'Paid') return false;
      if (filterTab === 'Paid' && o.paymentStatus !== 'Paid') return false;
      if (q) {
        const match =
          o.id.toLowerCase().includes(q) ||
          o.billNumber.toLowerCase().includes(q) ||
          o.tableNumber.toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [orders, filterTab, search]);

  useEffect(() => {
    const paramOrderId = searchParams.get('orderId');
    if (paramOrderId) {
      setSelectedOrderId(paramOrderId);
      const found = orders.find((o) => o.id === paramOrderId);
      if (found?.paymentStatus === 'Paid') {
        setFilterTab('All');
      }
    } else if (!selectedOrderId && billableOrders.length > 0) {
      setSelectedOrderId(billableOrders[0].id);
    }
  }, [searchParams, billableOrders, orders, selectedOrderId]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || billableOrders[0] || null,
    [orders, selectedOrderId, billableOrders]
  );

  useEffect(() => {
    if (selectedOrder) {
      setDiscountPct(selectedOrder.discountPercent || 0);
      setFlatDiscount(selectedOrder.flatDiscount || 0);
      setPaymentMethod(selectedOrder.paymentMethod || 'UPI');
    }
  }, [selectedOrder?.id]);

  const liveTotals = useMemo(() => {
    if (!selectedOrder) return { subtotal: 0, discount: 0, tax: 0, total: 0 };
    if (selectedOrder.paymentStatus === 'Paid') {
      return {
        subtotal: selectedOrder.subtotal,
        discount: selectedOrder.discount,
        tax: selectedOrder.tax,
        total: selectedOrder.total,
      };
    }
    return calculateOrderTotals(selectedOrder.items, discountPct, flatDiscount);
  }, [selectedOrder, discountPct, flatDiscount]);

  const handleApplyDiscount = (pct, flat) => {
    setDiscountPct(pct);
    setFlatDiscount(flat);
    if (selectedOrder && selectedOrder.paymentStatus !== 'Paid') {
      updateOrderDiscount(selectedOrder.id, pct, flat);
    }
  };

  const handleSettlePayment = () => {
    if (!selectedOrder) return;
    processPayment({
      orderId: selectedOrder.id,
      paymentMethod,
      discountPercent: discountPct,
      flatDiscount,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Billing &amp; Payments
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Generate GST invoices, apply discounts, settle payments, and release dining tables.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Bills Queue */}
        <div className="xl:col-span-5 space-y-4 no-print">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              {[
                { key: 'Pending', label: 'Unpaid Bills' },
                { key: 'Paid', label: 'Paid Invoices' },
                { key: 'All', label: 'All Bills' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilterTab(tab.key)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    filterTab === tab.key
                      ? 'bg-stone-900 text-white'
                      : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search bill no, order ID, table..."
            />
          </div>

          <div className="space-y-2.5 max-h-[650px] overflow-y-auto pr-1">
            {billableOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center">
                <ReceiptIndianRupee className="w-9 h-9 text-stone-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-stone-700">No bills in this view</p>
              </div>
            ) : (
              billableOrders.map((order) => {
                const isSelected = selectedOrder?.id === order.id;
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-orange-50/70 border-[#FC8019] shadow-sm'
                        : 'bg-white border-stone-200/80 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-extrabold text-stone-900 font-mono-num">
                          {order.billNumber}
                        </span>
                        <span className="text-xs text-stone-400 ml-2 font-mono-num">
                          ({order.id})
                        </span>
                      </div>
                      <StatusBadge status={order.paymentStatus} size="xs" />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-stone-600">
                      <span>
                        <strong className="text-stone-900">{order.tableNumber}</strong> •{' '}
                        {order.customerName}
                      </span>
                      <span className="text-base font-extrabold text-stone-900 font-mono-num">
                        {formatCurrency(order.total)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT: Payment Controls + Printable Invoice */}
        <div className="xl:col-span-7 space-y-5">
          {!selectedOrder ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-16 text-center no-print">
              <ReceiptIndianRupee className="w-12 h-12 text-stone-300 mx-auto mb-3" />
              <p className="text-base font-bold text-stone-800">Select an order to view its bill</p>
            </div>
          ) : (
            <>
              {/* Payment Action Panel (Hidden during Print) */}
              <div className="bg-white rounded-2xl border border-stone-200/80 p-5 shadow-xs space-y-4 no-print">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">
                      Checkout &amp; Payment — {selectedOrder.billNumber}
                    </h3>
                    <p className="text-xs text-stone-500">
                      Order {selectedOrder.id} • {selectedOrder.tableNumber} • Status:{' '}
                      <span className="font-semibold text-stone-800">{selectedOrder.status}</span>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-800 cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#FC8019]" />
                    Print Bill
                  </button>
                </div>

                {selectedOrder.paymentStatus === 'Paid' ? (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-emerald-900">
                          Payment Completed ({selectedOrder.paymentMethod})
                        </p>
                        <p className="text-xs text-emerald-700">
                          Settled on {formatDateTime(selectedOrder.paidAt)}. Duplicate payments are locked.
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-extrabold text-emerald-800 font-mono-num">
                      {formatCurrency(selectedOrder.total)}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2 border-t border-stone-100">
                    {/* Discount Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5 flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5 text-[#FC8019]" /> Quick Discount %
                        </label>
                        <div className="flex gap-1.5">
                          {[0, 5, 10, 15, 20].map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => handleApplyDiscount(pct, flatDiscount)}
                              className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                                discountPct === pct
                                  ? 'bg-stone-900 text-white'
                                  : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200'
                              }`}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                          Flat Discount (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max={selectedOrder.subtotal}
                          value={flatDiscount}
                          onChange={(e) =>
                            handleApplyDiscount(discountPct, Math.max(0, Number(e.target.value) || 0))
                          }
                          className="w-full rounded-xl border border-stone-200 px-3 py-1.5 text-sm font-mono-num text-stone-800 focus:outline-none focus:border-[#FC8019]"
                        />
                      </div>
                    </div>

                    {/* Payment Method Selector */}
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1.5">
                        Select Payment Method
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {[
                          { id: 'Cash', label: 'Cash', icon: Banknote },
                          { id: 'UPI', label: 'UPI / QR', icon: Smartphone },
                          { id: 'Card', label: 'Card', icon: CreditCard },
                        ].map((m) => {
                          const Icon = m.icon;
                          const active = paymentMethod === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setPaymentMethod(m.id)}
                              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                                active
                                  ? 'border-[#FC8019] bg-orange-50 text-[#FC8019] shadow-2xs'
                                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleSettlePayment}
                        className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white font-bold text-sm shadow-md shadow-orange-500/20 hover:opacity-95 cursor-pointer"
                      >
                        Mark Paid • {formatCurrency(liveTotals.total)} ({paymentMethod})
                      </button>

                      <button
                        type="button"
                        onClick={() => markPaymentFailed(selectedOrder.id, paymentMethod)}
                        className="py-3 px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <AlertCircle className="w-4 h-4" /> Simulate Fail
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Printable Restaurant Invoice */}
              <div className="print-only-container bg-white rounded-2xl border border-stone-200/90 p-6 sm:p-8 shadow-xs max-w-2xl mx-auto">
                {/* Brand Header */}
                <div className="text-center pb-5 border-b border-dashed border-stone-300">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#FC8019] to-[#E23744] text-white mb-2">
                    <Flame className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-2xl font-bold text-stone-900">
                    {restaurantProfile.name}
                  </h3>
                  {restaurantProfile.subtitle && (
                    <p className="text-xs font-semibold text-stone-600">{restaurantProfile.subtitle}</p>
                  )}
                  {restaurantProfile.address && (
                    <p className="text-[11px] text-stone-500 mt-1">{restaurantProfile.address}</p>
                  )}
                  {(restaurantProfile.phone || restaurantProfile.gstin) && (
                    <p className="text-[11px] text-stone-500">
                      {[
                        restaurantProfile.phone ? `Tel: ${restaurantProfile.phone}` : '',
                        restaurantProfile.gstin ? `GSTIN: ${restaurantProfile.gstin}` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                </div>

                {/* Invoice Metadata */}
                <div className="grid grid-cols-2 gap-3 py-4 border-b border-dashed border-stone-300 text-xs">
                  <div>
                    <p className="text-stone-400">Bill Number</p>
                    <p className="font-bold text-stone-900 font-mono-num">{selectedOrder.billNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-stone-400">Order ID</p>
                    <p className="font-bold text-stone-900 font-mono-num">{selectedOrder.id}</p>
                  </div>
                  <div>
                    <p className="text-stone-400">Table / Guest</p>
                    <p className="font-bold text-stone-900">
                      {selectedOrder.tableNumber} • {selectedOrder.customerName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-stone-400">Date &amp; Time</p>
                    <p className="font-semibold text-stone-700">
                      {formatDateTime(selectedOrder.paidAt || selectedOrder.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Itemized Table */}
                <table className="w-full text-xs my-4">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-400 uppercase text-[10px]">
                      <th className="py-2 text-left">Item</th>
                      <th className="py-2 text-center">Qty</th>
                      <th className="py-2 text-right">Rate</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {selectedOrder.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 font-semibold text-stone-800">{item.name}</td>
                        <td className="py-2.5 text-center font-mono-num">{item.quantity}</td>
                        <td className="py-2.5 text-right font-mono-num text-stone-500">
                          {formatCurrency(item.price)}
                        </td>
                        <td className="py-2.5 text-right font-bold font-mono-num text-stone-900">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Totals */}
                <div className="border-t border-dashed border-stone-300 pt-4 space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span className="font-mono-num">{formatCurrency(liveTotals.subtotal, true)}</span>
                  </div>
                  {liveTotals.discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Discount</span>
                      <span className="font-mono-num">-{formatCurrency(liveTotals.discount, true)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-stone-600">
                    <span>CGST (2.5%) + SGST (2.5%)</span>
                    <span className="font-mono-num">{formatCurrency(liveTotals.tax, true)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-stone-900 pt-2.5 border-t border-stone-200">
                    <span>Grand Total</span>
                    <span className="font-mono-num">{formatCurrency(liveTotals.total, true)}</span>
                  </div>
                </div>

                {/* Payment Method & Footer */}
                <div className="mt-5 pt-4 border-t border-dashed border-stone-300 flex items-center justify-between text-xs">
                  <span className="text-stone-500">
                    Payment Status:{' '}
                    <strong className="text-stone-900">{selectedOrder.paymentStatus}</strong>
                  </span>
                  <span className="text-stone-500">
                    Method:{' '}
                    <strong className="text-stone-900">
                      {selectedOrder.paymentStatus === 'Paid'
                        ? selectedOrder.paymentMethod
                        : paymentMethod}
                    </strong>
                  </span>
                </div>

                <div className="mt-6 text-center text-[11px] text-stone-500">
                  <p className="font-bold text-stone-800">
                    Thank you for dining with {restaurantProfile.name}!
                  </p>
                  <p className="mt-0.5">
                    {restaurantProfile.fssai ? `FSSAI Lic. No: ${restaurantProfile.fssai} • ` : ''}
                    Visit again soon
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
