import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  ReceiptIndianRupee,
  Clock,
  RefreshCw,
  CalendarCheck,
  CheckCircle2,
  MapPin,
  Trash2,
  Grid2x2,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { TABLE_STATUSES } from '../data/initialData';
import SearchBar from '../components/common/SearchBar';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { formatCurrency, formatDateTime } from '../utils/formatters';

const TABLE_CARD_STYLES = {
  Available: {
    border: 'border-emerald-200 hover:border-emerald-400',
    topBar: 'bg-emerald-500',
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  Occupied: {
    border: 'border-rose-200 hover:border-rose-400',
    topBar: 'bg-[#E23744]',
    iconBg: 'bg-rose-50 text-[#E23744]',
  },
  Reserved: {
    border: 'border-amber-200 hover:border-amber-400',
    topBar: 'bg-amber-400',
    iconBg: 'bg-amber-50 text-amber-600',
  },
  Cleaning: {
    border: 'border-stone-300 hover:border-stone-400',
    topBar: 'bg-stone-400',
    iconBg: 'bg-stone-100 text-stone-600',
  },
};

export default function Tables() {
  const navigate = useNavigate();
  const { tables, orders, updateTableStatus, addTable, deleteTable } = useRestaurant();

  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [tableForm, setTableForm] = useState({ number: '', capacity: '4', zone: 'Main Hall' });
  const [tableFormError, setTableFormError] = useState('');

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (q) {
        const match =
          t.number.toLowerCase().includes(q) || t.zone.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [tables, statusFilter, search]);

  const counts = useMemo(() => {
    return {
      All: tables.length,
      Available: tables.filter((t) => t.status === 'Available').length,
      Occupied: tables.filter((t) => t.status === 'Occupied').length,
      Reserved: tables.filter((t) => t.status === 'Reserved').length,
      Cleaning: tables.filter((t) => t.status === 'Cleaning').length,
    };
  }, [tables]);

  const activeTable = tables.find((t) => t.id === selectedTableId) || null;
  const activeTableOrder = activeTable?.currentOrderId
    ? orders.find((o) => o.id === activeTable.currentOrderId)
    : null;
  const tableHistoryOrders = activeTable
    ? orders.filter((o) => o.tableNumber === activeTable.number)
    : [];

  const openAddTableModal = () => {
    setTableForm({ number: `T-${String(tables.length + 1).padStart(2, '0')}`, capacity: '4', zone: 'Main Hall' });
    setTableFormError('');
    setAddModalOpen(true);
  };

  const handleAddTableSubmit = (e) => {
    e.preventDefault();
    if (!tableForm.number.trim()) {
      setTableFormError('Table number is required.');
      return;
    }
    const ok = addTable({
      number: tableForm.number.trim(),
      capacity: Number(tableForm.capacity) || 4,
      zone: tableForm.zone.trim() || 'Main Hall',
    });
    if (ok) {
      setAddModalOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Floor &amp; Table Management
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Live dining floor status across {tables.length} tables. Click any table to manage seating or billing.
          </p>
        </div>

        {/* Legend Pills + Add Table */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Available ({counts.Available})
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 font-semibold border border-rose-200">
            <span className="w-2 h-2 rounded-full bg-[#E23744]" /> Occupied ({counts.Occupied})
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> Reserved ({counts.Reserved})
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-100 text-stone-700 font-semibold border border-stone-300">
            <span className="w-2 h-2 rounded-full bg-stone-500" /> Cleaning ({counts.Cleaning})
          </span>
          <button
            type="button"
            onClick={openAddTableModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Table
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {['All', ...TABLE_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-stone-900 text-white'
                  : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search table (e.g. T-04) or zone..."
          className="md:w-72"
        />
      </div>

      {/* Visual Floor Plan Grid */}
      <div className="bg-white/70 rounded-3xl border border-stone-200/80 p-5 sm:p-6 shadow-xs">
        {filteredTables.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Grid2x2 className="w-10 h-10 text-stone-300 mx-auto" />
            <p className="text-base font-bold text-stone-800">
              {tables.length === 0 ? 'No dining tables configured yet' : 'No tables match your filter'}
            </p>
            <p className="text-xs text-stone-500">
              {tables.length === 0
                ? 'Add your restaurant tables to track seating, occupancy, and floor orders.'
                : 'Try adjusting your search or status filter.'}
            </p>
            {tables.length === 0 && (
              <button
                type="button"
                onClick={openAddTableModal}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add First Table
              </button>
            )}
          </div>
        ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredTables.map((table) => {
            const style = TABLE_CARD_STYLES[table.status] || TABLE_CARD_STYLES.Available;
            const currentOrder = table.currentOrderId
              ? orders.find((o) => o.id === table.currentOrderId)
              : null;

            return (
              <div
                key={table.id}
                onClick={() => setSelectedTableId(table.id)}
                className={`relative bg-white rounded-2xl border-2 ${style.border} p-4 shadow-xs card-hover cursor-pointer overflow-hidden flex flex-col justify-between min-h-[195px]`}
              >
                <div className={`absolute top-0 left-0 right-0 h-1.5 ${style.topBar}`} />

                <div>
                  <div className="flex items-start justify-between gap-2 pt-1">
                    <div>
                      <span className="text-xl font-extrabold text-stone-900 font-mono-num">
                        {table.number}
                      </span>
                      <p className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-stone-400" />
                        {table.zone}
                      </p>
                    </div>
                    <StatusBadge status={table.status} size="xs" />
                  </div>

                  {/* Visual Seating Dots */}
                  <div className="my-4 flex items-center justify-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="flex gap-2">
                        {Array.from({ length: Math.ceil(table.capacity / 2) }).map((_, i) => (
                          <span
                            key={`top-${i}`}
                            className={`w-4 h-1.5 rounded-full ${
                              table.status === 'Occupied' ? 'bg-rose-300' : 'bg-stone-200'
                            }`}
                          />
                        ))}
                      </div>
                      <div
                        className={`px-5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${style.iconBg} border-current/15`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        {table.capacity} Seats
                      </div>
                      <div className="flex gap-2">
                        {Array.from({ length: Math.floor(table.capacity / 2) }).map((_, i) => (
                          <span
                            key={`bot-${i}`}
                            className={`w-4 h-1.5 rounded-full ${
                              table.status === 'Occupied' ? 'bg-rose-300' : 'bg-stone-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Info */}
                <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                  {currentOrder ? (
                    <>
                      <span className="font-bold text-stone-800 font-mono-num">
                        {currentOrder.id}
                      </span>
                      <span className="font-extrabold text-[#E23744] font-mono-num">
                        {formatCurrency(currentOrder.total)}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-stone-400">
                        {table.status === 'Available'
                          ? 'Ready for guests'
                          : table.status === 'Reserved'
                          ? 'Held for booking'
                          : 'Sanitizing table'}
                      </span>
                      <span className="text-[#FC8019] font-bold">Manage</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Table Detail & Action Modal */}
      <Modal
        isOpen={!!activeTable}
        onClose={() => setSelectedTableId(null)}
        title={activeTable ? `Table ${activeTable.number} — ${activeTable.zone}` : ''}
        subtitle={activeTable ? `Seating capacity: ${activeTable.capacity} guests` : ''}
        size="md"
      >
        {activeTable && (
          <div className="space-y-5">
            <div className="flex items-center justify-between bg-[#F8F6F2] p-4 rounded-xl">
              <div>
                <p className="text-[11px] font-bold uppercase text-stone-400">Current Status</p>
                <div className="mt-1">
                  <StatusBadge status={activeTable.status} />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeTable.status !== 'Available' && !activeTableOrder && (
                  <button
                    type="button"
                    onClick={() => updateTableStatus(activeTable.id, 'Available')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Available
                  </button>
                )}
                {activeTable.status === 'Available' && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateTableStatus(activeTable.id, 'Reserved')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer"
                    >
                      <CalendarCheck className="w-3.5 h-3.5" /> Reserve
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTableStatus(activeTable.id, 'Cleaning')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-600 text-white text-xs font-bold hover:bg-stone-700 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Cleaning
                    </button>
                  </>
                )}
                {(activeTable.status === 'Reserved' || activeTable.status === 'Cleaning') && (
                  <button
                    type="button"
                    onClick={() => updateTableStatus(activeTable.id, 'Available')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Mark Available
                  </button>
                )}
                {!activeTableOrder && activeTable.status !== 'Occupied' && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = activeTable.id;
                      const num = activeTable.number;
                      setSelectedTableId(null);
                      deleteTable(id, num);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>
            </div>

            {/* Active Order Card if Occupied */}
            {activeTableOrder ? (
              <div className="border border-rose-200 bg-rose-50/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-rose-600">Active Order</p>
                    <p className="text-base font-extrabold text-stone-900 font-mono-num">
                      {activeTableOrder.id} • {activeTableOrder.customerName}
                    </p>
                  </div>
                  <StatusBadge status={activeTableOrder.status} />
                </div>

                <div className="text-xs text-stone-700 space-y-1">
                  {activeTableOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {it.quantity}× {it.name}
                      </span>
                      <span className="font-mono-num font-semibold">
                        {formatCurrency(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-rose-200/70 flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-900">
                    Bill: <span className="font-mono-num">{formatCurrency(activeTableOrder.total)}</span>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const oid = activeTableOrder.id;
                        setSelectedTableId(null);
                        navigate(`/billing?orderId=${oid}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold hover:bg-[#e56d0b] cursor-pointer"
                    >
                      <ReceiptIndianRupee className="w-4 h-4" /> Settle Bill &amp; Free Table
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between border border-dashed border-stone-300 rounded-2xl p-4">
                <div>
                  <p className="text-sm font-bold text-stone-800">Assign New Order</p>
                  <p className="text-xs text-stone-500">
                    Seat guests at {activeTable.number} and start taking their order.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const num = activeTable.number;
                    setSelectedTableId(null);
                    navigate(`/orders/new?table=${encodeURIComponent(num)}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Take Order
                </button>
              </div>
            )}

            {/* Table Order History */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Recent Orders at {activeTable.number}
              </h4>
              {tableHistoryOrders.length === 0 ? (
                <p className="text-xs text-stone-400 py-3">No orders recorded for this table yet.</p>
              ) : (
                <div className="divide-y divide-stone-100 border border-stone-100 rounded-xl max-h-48 overflow-y-auto">
                  {tableHistoryOrders.map((ord) => (
                    <div key={ord.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-stone-900 font-mono-num">{ord.id}</span>
                        <span className="text-stone-400 ml-2">{formatDateTime(ord.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold font-mono-num">{formatCurrency(ord.total)}</span>
                        <StatusBadge status={ord.status} size="xs" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add Table Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Dining Table"
        subtitle="Configure a new table on your restaurant floor plan."
        size="sm"
      >
        <form onSubmit={handleAddTableSubmit} className="space-y-4">
          {tableFormError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {tableFormError}
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Table Number *</label>
            <input
              type="text"
              value={tableForm.number}
              onChange={(e) => setTableForm({ ...tableForm, number: e.target.value })}
              placeholder="e.g., T-01"
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Seats *</label>
              <input
                type="number"
                min="1"
                max="20"
                value={tableForm.capacity}
                onChange={(e) => setTableForm({ ...tableForm, capacity: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-mono-num focus:outline-none focus:border-[#FC8019]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Zone</label>
              <input
                type="text"
                value={tableForm.zone}
                onChange={(e) => setTableForm({ ...tableForm, zone: e.target.value })}
                placeholder="Main Hall"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              Add Table
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
