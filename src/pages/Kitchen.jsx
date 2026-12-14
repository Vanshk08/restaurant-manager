import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChefHat,
  Volume2,
  VolumeX,
  Clock,
  Flame,
  CheckCircle2,
  Play,
  BellRing,
  Utensils,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import VegIndicator from '../components/common/VegIndicator';
import { formatElapsedTimer, formatTime, getElapsedMinutes } from '../utils/formatters';
import { playKitchenChime } from '../utils/sound';

const KITCHEN_STAGES = ['Active', 'New', 'Preparing', 'Ready'];

export default function Kitchen() {
  const { orders, updateOrderStatus, kitchenSoundEnabled, toggleKitchenSound } = useRestaurant();
  const [stageFilter, setStageFilter] = useState('Active');
  const [nowMs, setNowMs] = useState(Date.now());
  const prevPendingRef = useRef(0);

  // Live 1-second timer tick for all KDS tickets
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const kitchenOrders = useMemo(() => {
    return orders.filter((o) =>
      ['Pending', 'Accepted', 'Preparing', 'Ready'].includes(o.status)
    );
  }, [orders]);

  // Simulate kitchen chime when new Pending order arrives
  useEffect(() => {
    const pendingCount = orders.filter((o) => o.status === 'Pending').length;
    if (pendingCount > prevPendingRef.current && kitchenSoundEnabled) {
      playKitchenChime();
    }
    prevPendingRef.current = pendingCount;
  }, [orders, kitchenSoundEnabled]);

  const filteredTickets = useMemo(() => {
    return kitchenOrders.filter((o) => {
      if (stageFilter === 'New') return o.status === 'Pending' || o.status === 'Accepted';
      if (stageFilter === 'Preparing') return o.status === 'Preparing';
      if (stageFilter === 'Ready') return o.status === 'Ready';
      return true;
    });
  }, [kitchenOrders, stageFilter]);

  const counts = useMemo(
    () => ({
      Active: kitchenOrders.length,
      New: kitchenOrders.filter((o) => o.status === 'Pending' || o.status === 'Accepted').length,
      Preparing: kitchenOrders.filter((o) => o.status === 'Preparing').length,
      Ready: kitchenOrders.filter((o) => o.status === 'Ready').length,
    }),
    [kitchenOrders]
  );

  const getHeaderTone = (status, isDelayed) => {
    if (status === 'Ready') return 'bg-emerald-600 text-white';
    if (isDelayed) return 'bg-rose-600 text-white';
    if (status === 'Preparing') return 'bg-[#FC8019] text-white';
    if (status === 'Accepted') return 'bg-sky-600 text-white';
    return 'bg-amber-400 text-stone-950';
  };

  return (
    <div className="bg-stone-950 text-stone-100 rounded-3xl p-5 sm:p-7 min-h-[calc(100vh-8rem)] shadow-xl border border-stone-800 space-y-6">
      {/* KDS Top Command Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-stone-800">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FC8019] to-[#E23744] flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-2xl font-bold text-white">
                Kitchen Display System (KDS)
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                LIVE SYNC
              </span>
            </div>
            <p className="text-xs text-stone-400 mt-0.5">
              High-contrast preparation monitor • Delayed threshold: 15 min
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => playKitchenChime()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold border border-stone-700 cursor-pointer"
          >
            <BellRing className="w-4 h-4 text-amber-400" />
            Test Bell
          </button>

          <button
            type="button"
            onClick={toggleKitchenSound}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
              kitchenSoundEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-stone-800 border-stone-700 text-stone-400'
            }`}
          >
            {kitchenSoundEnabled ? (
              <>
                <Volume2 className="w-4 h-4" /> Sound Alerts: ON
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" /> Sound Alerts: OFF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stage Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2.5">
        {KITCHEN_STAGES.map((stage) => {
          const active = stageFilter === stage;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#FC8019] text-white shadow-md shadow-orange-500/20'
                  : 'bg-stone-900 text-stone-300 border border-stone-800 hover:bg-stone-800'
              }`}
            >
              {stage === 'New'
                ? '1. New Orders'
                : stage === 'Preparing'
                ? '2. Preparing'
                : stage === 'Ready'
                ? '3. Ready for Pickup'
                : 'All Active Tickets'}{' '}
              <span className="ml-1.5 px-2 py-0.5 rounded-full bg-black/25 font-mono-num">
                {counts[stage]}
              </span>
            </button>
          );
        })}
      </div>

      {/* KDS Order Ticket Cards */}
      {filteredTickets.length === 0 ? (
        <div className="bg-stone-900/70 border border-stone-800 rounded-2xl py-20 text-center">
          <Utensils className="w-12 h-12 text-stone-600 mx-auto mb-3" />
          <p className="text-lg font-bold text-stone-200">Kitchen Queue is Clear</p>
          <p className="text-sm text-stone-500 mt-1">
            New orders placed from the POS will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredTickets.map((order) => {
            const elapsedMins = getElapsedMinutes(order.createdAt, nowMs);
            const isDelayed = order.status !== 'Ready' && elapsedMins >= 15;
            const headerTone = getHeaderTone(order.status, isDelayed);

            return (
              <div
                key={order.id}
                className={`rounded-2xl bg-stone-900 border-2 overflow-hidden flex flex-col justify-between transition-all ${
                  isDelayed
                    ? 'border-rose-500 delayed-pulse'
                    : order.status === 'Ready'
                    ? 'border-emerald-500/70'
                    : 'border-stone-800'
                }`}
              >
                {/* Ticket Header */}
                <div>
                  <div className={`px-4 py-3 flex items-center justify-between gap-2 ${headerTone}`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold font-mono-num tracking-tight">
                          {order.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-black/20 text-xs font-bold">
                          {order.tableNumber}
                        </span>
                        {order.priority === 'High' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-950/70 text-rose-200 text-[10px] font-extrabold uppercase">
                            <Flame className="w-3 h-3" /> Rush
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-85 mt-0.5">
                        Placed {formatTime(order.createdAt)} • {order.status}
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/25 font-mono-num text-sm font-extrabold">
                        <Clock className="w-3.5 h-3.5" />
                        {formatElapsedTimer(order.createdAt, nowMs)}
                      </div>
                      {isDelayed && (
                        <span className="block text-[10px] font-extrabold uppercase tracking-wider mt-0.5">
                          DELAYED
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Ticket Items */}
                  <div className="p-4 divide-y divide-stone-800">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-stone-800 text-amber-400 font-extrabold font-mono-num text-sm flex items-center justify-center shrink-0">
                              {item.quantity}×
                            </span>
                            <div>
                              <div className="flex items-center gap-2">
                                <VegIndicator isVeg={item.isVeg} />
                                <p className="text-base font-bold text-white leading-snug">
                                  {item.name}
                                </p>
                              </div>
                              {item.notes && (
                                <p className="mt-1.5 inline-block text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                                  Note: {item.notes}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="p-4 pt-3 bg-stone-950/60 border-t border-stone-800">
                  {order.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Accepted')}
                      className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Accept Order
                    </button>
                  )}

                  {order.status === 'Accepted' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Preparing')}
                      className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#e56d0b] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4" /> Start Preparing
                    </button>
                  )}

                  {order.status === 'Preparing' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Ready')}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark as Ready
                    </button>
                  )}

                  {order.status === 'Ready' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'Served')}
                      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Utensils className="w-4 h-4" /> Mark as Served
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
