import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  Minus,
  Trash2,
  Star,
  Clock,
  ShoppingBag,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { CATEGORIES } from '../data/initialData';
import SearchBar from '../components/common/SearchBar';
import VegIndicator from '../components/common/VegIndicator';
import FoodImage from '../components/common/FoodImage';
import { calculateOrderTotals } from '../utils/calculations';
import { formatCurrency } from '../utils/formatters';

export default function NewOrder() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { menuItems, tables, placeOrder, showToast } = useRestaurant();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [dietFilter, setDietFilter] = useState('All'); // All | Veg | Non-Veg
  const [sortBy, setSortBy] = useState('popular');

  const [selectedTable, setSelectedTable] = useState(searchParams.get('table') || 'Takeaway');
  const [customerName, setCustomerName] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cart, setCart] = useState([]);
  const [expandedNoteId, setExpandedNoteId] = useState(null);
  const [lastPlaced, setLastPlaced] = useState(null);

  useEffect(() => {
    const tbl = searchParams.get('table');
    if (tbl) setSelectedTable(tbl);
    const q = searchParams.get('q');
    if (q) setSearch(q);
  }, [searchParams]);

  const availableTables = useMemo(
    () => tables.filter((t) => t.status === 'Available' || t.status === 'Reserved' || t.number === selectedTable),
    [tables, selectedTable]
  );

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (dietFilter === 'Veg' && !item.isVeg) return false;
      if (dietFilter === 'Non-Veg' && item.isVeg) return false;
      if (q) {
        const match =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => (b.reviews || 0) - (a.reviews || 0));
  }, [menuItems, selectedCategory, dietFilter, search, sortBy]);

  const cartTotals = useMemo(
    () => calculateOrderTotals(cart, discountPercent, 0),
    [cart, discountPercent]
  );

  const addToCart = (item) => {
    if (!item.available) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          price: item.price,
          quantity: 1,
          isVeg: item.isVeg,
          image: item.image,
          notes: '',
        },
      ];
    });
  };

  const updateQty = (menuItemId, delta) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const updateNotes = (menuItemId, notes) => {
    setCart((prev) =>
      prev.map((c) => (c.menuItemId === menuItemId ? { ...c, notes } : c))
    );
  };

  const removeFromCart = (menuItemId) => {
    setCart((prev) => prev.filter((c) => c.menuItemId !== menuItemId));
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) {
      showToast('Please add at least one dish to place an order.', 'warning');
      return;
    }

    placeOrder({
      tableNumber: selectedTable,
      customerName,
      items: cart,
      discountPercent,
      priority,
    });

    setLastPlaced({
      tableNumber: selectedTable,
      total: cartTotals.total,
      itemCount: cart.reduce((s, i) => s + i.quantity, 0),
    });

    setCart([]);
    setCustomerName('');
    setDiscountPercent(0);
    setPriority('Normal');
    setExpandedNoteId(null);
  };

  return (
    <div className="space-y-5">
      {/* Reference-Inspired Editorial Menu Banner */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-stone-400 mb-1">
              POS / <span className="text-stone-700">New Order</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              Full Kitchen Menu
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              {menuItems.filter((m) => m.available).length} freshly prepared dishes available to order
            </p>
          </div>
          <div className="w-full lg:w-[420px]">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search paneer, biryani, naan, drinks..."
              showButton
            />
          </div>
        </div>
      </div>

      {lastPlaced && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-semibold text-emerald-900">
              Order sent to kitchen for <span className="font-bold">{lastPlaced.tableNumber}</span> (
              {lastPlaced.itemCount} items • {formatCurrency(lastPlaced.total)}).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/kitchen')}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
            >
              View Kitchen Display
            </button>
            <button
              type="button"
              onClick={() => setLastPlaced(null)}
              className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-800 text-xs font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Split Layout: Left Food Menu + Right Current Order Cart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Menu Grid & Filters */}
        <div className="xl:col-span-8 space-y-4">
          {/* Category & Diet Filter Bar */}
          <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {['All', ...CATEGORIES].map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F5B731] text-stone-900 shadow-xs'
                          : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
              <div className="flex items-center gap-2">
                {['All', 'Veg', 'Non-Veg'].map((diet) => (
                  <button
                    key={diet}
                    type="button"
                    onClick={() => setDietFilter(diet)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      dietFilter === diet
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {diet === 'Veg' && <span className="w-2 h-2 rounded-full bg-emerald-500" />}
                    {diet === 'Non-Veg' && <span className="w-2 h-2 rounded-full bg-rose-500" />}
                    {diet}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-stone-400 font-medium">
                  {filteredMenu.length} items
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-[#F8F6F2] border border-stone-200 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-700 focus:outline-none"
                >
                  <option value="popular">Sort by: Popular</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Menu Cards Grid (Styled like reference image) */}
          {filteredMenu.length === 0 ? (
            <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-3">
              <p className="text-base font-bold text-stone-800">
                {menuItems.length === 0 ? 'No menu items added yet' : 'No dishes match your filter'}
              </p>
              <p className="text-xs text-stone-500">
                {menuItems.length === 0
                  ? 'Add dishes in Menu Management before taking orders.'
                  : 'Try clearing your search or switching category.'}
              </p>
              {menuItems.length === 0 && (
                <button
                  type="button"
                  onClick={() => navigate('/menu')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Menu Items
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMenu.map((item) => {
                const inCart = cart.find((c) => c.menuItemId === item.id);
                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl border border-stone-200/80 p-3.5 shadow-xs flex flex-col justify-between card-hover ${
                      !item.available ? 'opacity-65' : ''
                    }`}
                  >
                    <div>
                      <div className="relative rounded-xl overflow-hidden bg-[#F8F6F2] aspect-[4/3] mb-3">
                        <FoodImage
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />

                        {item.badge && item.available && (
                          <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#F5B731] text-stone-900 text-[10px] font-extrabold tracking-wide shadow-xs">
                            {item.badge}
                          </span>
                        )}

                        {!item.available && (
                          <div className="absolute inset-0 bg-stone-900/55 flex items-center justify-center">
                            <span className="px-3 py-1 rounded-full bg-white text-stone-900 text-xs font-bold">
                              Unavailable
                            </span>
                          </div>
                        )}

                        <div className="absolute top-2.5 right-2.5">
                          <VegIndicator isVeg={item.isVeg} />
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-stone-900 leading-snug line-clamp-1">
                          {item.name}
                        </h4>
                      </div>
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2 min-h-[32px]">
                        {item.description}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-stone-500">
                        {item.rating ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                            <Star className="w-3.5 h-3.5 fill-[#F5B731] text-[#F5B731]" />
                            {item.rating}
                            {item.reviews ? (
                              <span className="text-stone-400 font-normal">({item.reviews})</span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-stone-400">{item.category}</span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-stone-400" />
                          {item.prepTime || '12-15 min'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-base font-extrabold text-stone-900 font-mono-num">
                          {formatCurrency(item.price)}
                        </span>
                        <span className="block text-[10px] text-stone-400">{item.category}</span>
                      </div>

                      {!item.available ? (
                        <button
                          type="button"
                          disabled
                          className="px-3 py-1.5 rounded-full bg-stone-100 text-stone-400 text-xs font-semibold cursor-not-allowed"
                        >
                          Sold Out
                        </button>
                      ) : inCart ? (
                        <div className="inline-flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-full px-1.5 py-1">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            className="w-6 h-6 rounded-full bg-white text-stone-800 hover:bg-stone-100 flex items-center justify-center shadow-2xs cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-stone-900 font-mono-num min-w-[16px] text-center">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            className="w-6 h-6 rounded-full bg-[#FC8019] text-white hover:bg-[#e56d0b] flex items-center justify-center shadow-2xs cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(item)}
                          className="w-9 h-9 rounded-full bg-[#F5B731] hover:bg-[#FC8019] hover:text-white text-stone-900 flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                          title="Add to Order"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: Current Order Cart */}
        <div className="xl:col-span-4 xl:sticky xl:top-20 bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 bg-gradient-to-r from-stone-900 to-stone-800 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#F5B731]" />
              <div>
                <h3 className="text-sm font-bold">Current Order Ticket</h3>
                <p className="text-[11px] text-stone-300">
                  {cart.reduce((s, i) => s + i.quantity, 0)} items selected
                </p>
              </div>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-semibold text-stone-300 hover:text-rose-400 cursor-pointer"
              >
                Clear Cart
              </button>
            )}
          </div>

          <div className="p-5 space-y-4">
            {/* Table & Guest Selection */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Table / Mode
                </label>
                <select
                  value={selectedTable}
                  onChange={(e) => setSelectedTable(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-[#F8F6F2] px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:border-[#FC8019]"
                >
                  <option value="Takeaway">Takeaway / Counter</option>
                  {availableTables.map((t) => (
                    <option key={t.id} value={t.number}>
                      {t.number} ({t.capacity} seats • {t.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-[#F8F6F2] px-3 py-2 text-xs font-bold text-stone-800 focus:outline-none focus:border-[#FC8019]"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High (Rush)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Customer Name (Optional)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter guest name"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#FC8019]"
              />
            </div>

            {/* Cart Items List */}
            <div className="border-t border-b border-stone-100 py-3 max-h-[320px] overflow-y-auto space-y-3">
              {cart.length === 0 ? (
                <div className="py-8 text-center">
                  <Sparkles className="w-8 h-8 text-orange-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-stone-600">Your order tray is empty</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Click the + button on any dish to add it.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.menuItemId} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <VegIndicator isVeg={item.isVeg} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-stone-900 truncate">{item.name}</p>
                          <p className="text-[11px] text-stone-500 font-mono-num">
                            {formatCurrency(item.price)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center gap-1.5 bg-stone-100 rounded-lg px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuItemId, -1)}
                            className="p-0.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold font-mono-num min-w-[14px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuItemId, 1)}
                            className="p-0.5 text-stone-600 hover:text-stone-900 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xs font-bold text-stone-900 font-mono-num min-w-[52px] text-right">
                          {formatCurrency(item.price * item.quantity)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.menuItemId)}
                          className="text-stone-400 hover:text-rose-600 p-0.5 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Special Instructions Toggle */}
                    <div className="pl-6">
                      {expandedNoteId === item.menuItemId || item.notes ? (
                        <input
                          type="text"
                          value={item.notes}
                          onChange={(e) => updateNotes(item.menuItemId, e.target.value)}
                          placeholder="Special instruction (e.g. less spicy, no onion)"
                          className="w-full text-[11px] bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1 text-stone-700 focus:outline-none focus:border-[#FC8019]"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setExpandedNoteId(item.menuItemId)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 hover:text-[#FC8019] cursor-pointer"
                        >
                          <MessageSquare className="w-3 h-3" /> Add cooking note
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Discount Picker */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                <Tag className="w-3.5 h-3.5 text-[#FC8019]" /> Discount %
              </span>
              <div className="flex items-center gap-1">
                {[0, 5, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setDiscountPercent(pct)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      discountPercent === pct
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="bg-[#F8F6F2] rounded-xl p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold font-mono-num">{formatCurrency(cartTotals.subtotal)}</span>
              </div>
              {cartTotals.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount ({discountPercent}%)</span>
                  <span className="font-mono-num">-{formatCurrency(cartTotals.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>GST (5%)</span>
                <span className="font-semibold font-mono-num">{formatCurrency(cartTotals.tax)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-stone-900 pt-2 border-t border-stone-200">
                <span>Grand Total</span>
                <span className="font-mono-num text-[#E23744]">{formatCurrency(cartTotals.total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={cart.length === 0}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white font-bold text-sm shadow-lg shadow-orange-500/25 hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              Place Order • {formatCurrency(cartTotals.total)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
