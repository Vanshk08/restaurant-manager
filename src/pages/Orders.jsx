import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Eye,
  ReceiptIndianRupee,
  XCircle,
  Calendar,
  Filter,
  ClipboardList,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { ORDER_STATUSES } from '../data/initialData';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import VegIndicator from '../components/common/VegIndicator';
import { formatCurrency, formatDateTime, toDateKey } from '../utils/formatters';

export default function Orders() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { orders, updateOrderStatus } = useRestaurant();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) setSearch(q);
  }, [searchParams]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (q) {
        const match =
          order.id.toLowerCase().includes(q) ||
          order.tableNumber.toLowerCase().includes(q) ||
          (order.customerName || '').toLowerCase().includes(q) ||
          order.billNumber.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (paymentFilter !== 'All' && order.paymentStatus !== paymentFilter) return false;
      if (dateFilter && toDateKey(order.createdAt) !== dateFilter) return false;
      return true;
    });
  }, [orders, search, statusFilter, paymentFilter, dateFilter]);

  const activeOrderModal = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Orders Management
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Track, filter, update kitchen status, or proceed directly to billing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/orders/new')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 transition-opacity cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Order
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search order ID, table, guest..."
            className="md:col-span-2"
          />

          <div className="relative flex items-center">
            <Filter className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full bg-white border border-stone-200 rounded-full py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:outline-none focus:border-[#FC8019]"
            >
              <option value="All">All Payment Status</option>
              <option value="Pending">Payment: Pending</option>
              <option value="Paid">Payment: Paid</option>
              <option value="Failed">Payment: Failed</option>
            </select>
          </div>

          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full bg-white border border-stone-200 rounded-full py-2.5 pl-10 pr-4 text-sm text-stone-700 focus:outline-none focus:border-[#FC8019]"
            />
          </div>
        </div>

        {/* Status Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {['All', ...ORDER_STATUSES].map((st) => {
            const count = st === 'All' ? orders.length : orders.filter((o) => o.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
                }`}
              >
                {st} <span className="opacity-70 ml-1">({count})</span>
              </button>
            );
          })}
          {(search || statusFilter !== 'All' || paymentFilter !== 'All' || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setPaymentFilter('All');
                setDateFilter('');
              }}
              className="text-xs font-bold text-[#FC8019] hover:underline ml-auto cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="py-16 text-center px-4 space-y-3">
            <ClipboardList className="w-10 h-10 text-stone-300 mx-auto" />
            <p className="text-base font-bold text-stone-800">
              {orders.length === 0 ? 'No orders placed yet' : 'No matching orders found'}
            </p>
            <p className="text-xs text-stone-500">
              {orders.length === 0
                ? 'Orders placed from the POS will appear here.'
                : 'Try adjusting your search or filter criteria, or take a new order.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50/80 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100">
                <tr>
                  <th className="px-5 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Table / Guest</th>
                  <th className="px-4 py-3.5">Items</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-4 py-3.5">Order Status</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-orange-50/30 transition-colors">
                    <td className="px-5 py-4 font-bold text-stone-900 font-mono-num whitespace-nowrap">
                      {order.id}
                      <span className="block text-[11px] font-normal text-stone-400">
                        {order.billNumber}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-stone-100 text-stone-800 font-bold text-xs">
                        {order.tableNumber}
                      </span>
                      {order.customerName && (
                        <p className="text-xs text-stone-500 mt-1">{order.customerName}</p>
                      )}
                    </td>
                    <td className="px-4 py-4 max-w-xs">
                      <div className="space-y-0.5 text-xs text-stone-700">
                        {order.items.slice(0, 2).map((item, idx) => (
                          <p key={idx} className="truncate">
                            <span className="font-bold text-stone-900">{item.quantity}×</span> {item.name}
                          </p>
                        ))}
                        {order.items.length > 2 && (
                          <p className="text-[11px] font-semibold text-[#FC8019]">
                            +{order.items.length - 2} more item(s)
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 font-bold text-stone-900 font-mono-num whitespace-nowrap">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="px-4 py-4 text-xs text-stone-500 whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={order.status}
                        disabled={order.status === 'Cancelled'}
                        onChange={(e) => {
                          if (e.target.value === 'Cancelled') {
                            setCancelTarget(order);
                          } else {
                            updateOrderStatus(order.id, e.target.value);
                          }
                        }}
                        className="text-xs font-semibold rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-stone-800 focus:outline-none focus:border-[#FC8019] disabled:opacity-60 cursor-pointer"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={order.paymentStatus} size="xs" />
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-900 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {order.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => navigate(`/billing?orderId=${order.id}`)}
                            className="p-2 rounded-xl border border-orange-200 bg-orange-50 text-[#FC8019] hover:bg-orange-100 transition-colors cursor-pointer"
                            title="Open Billing"
                          >
                            <ReceiptIndianRupee className="w-4 h-4" />
                          </button>
                        )}
                        {order.status !== 'Cancelled' && order.paymentStatus !== 'Paid' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(order)}
                            className="p-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                            title="Cancel Order"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      <Modal
        isOpen={!!activeOrderModal}
        onClose={() => setSelectedOrder(null)}
        title={activeOrderModal ? `Order ${activeOrderModal.id}` : ''}
        subtitle={
          activeOrderModal
            ? `${activeOrderModal.billNumber} • ${activeOrderModal.tableNumber} • ${formatDateTime(
                activeOrderModal.createdAt
              )}`
            : ''
        }
        size="md"
      >
        {activeOrderModal && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F8F6F2] p-3.5 rounded-xl">
              <div>
                <p className="text-[11px] uppercase font-bold text-stone-400">Guest</p>
                <p className="text-sm font-bold text-stone-900">
                  {activeOrderModal.customerName || 'Walk-in Guest'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={activeOrderModal.status} />
                <StatusBadge status={activeOrderModal.paymentStatus} />
              </div>
            </div>

            <div className="divide-y divide-stone-100 border border-stone-100 rounded-xl overflow-hidden">
              {activeOrderModal.items.map((item, idx) => (
                <div key={idx} className="flex items-start justify-between gap-3 p-3.5 bg-white">
                  <div className="flex items-start gap-2.5">
                    <VegIndicator isVeg={item.isVeg} />
                    <div>
                      <p className="text-sm font-semibold text-stone-900">
                        {item.name} <span className="text-stone-400 font-normal">× {item.quantity}</span>
                      </p>
                      {item.notes && (
                        <p className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md mt-1 inline-block">
                          Note: {item.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-bold text-stone-900 font-mono-num">
                    {formatCurrency(item.price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-stone-50 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono-num">{formatCurrency(activeOrderModal.subtotal)}</span>
              </div>
              {activeOrderModal.discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-mono-num">-{formatCurrency(activeOrderModal.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>GST (5%)</span>
                <span className="font-mono-num">{formatCurrency(activeOrderModal.tax)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-stone-900 pt-2 border-t border-stone-200">
                <span>Grand Total</span>
                <span className="font-mono-num">{formatCurrency(activeOrderModal.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {activeOrderModal.status !== 'Cancelled' && (
                <button
                  type="button"
                  onClick={() => {
                    const id = activeOrderModal.id;
                    setSelectedOrder(null);
                    navigate(`/billing?orderId=${id}`);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#e56d0b] text-white text-xs font-bold cursor-pointer"
                >
                  <ReceiptIndianRupee className="w-4 h-4" />
                  Go to Billing
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) {
            updateOrderStatus(cancelTarget.id, 'Cancelled');
          }
        }}
        title="Cancel Order?"
        message={
          cancelTarget
            ? `Are you sure you want to cancel ${cancelTarget.id} (${cancelTarget.tableNumber})? Any occupied table linked to this order will be released.`
            : ''
        }
        confirmText="Cancel Order"
      />
    </div>
  );
}
