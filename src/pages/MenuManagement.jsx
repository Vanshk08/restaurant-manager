import React, { useState, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  LayoutGrid,
  List,
  UtensilsCrossed,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { CATEGORIES } from '../data/initialData';
import SearchBar from '../components/common/SearchBar';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import VegIndicator from '../components/common/VegIndicator';
import FoodImage from '../components/common/FoodImage';
import { formatCurrency } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  category: 'Main Course',
  price: '',
  description: '',
  isVeg: true,
  available: true,
  prepTime: '12-15 min',
  badge: '',
  image: '',
};

export default function MenuManagement() {
  const {
    menuItems,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuAvailability,
  } = useRestaurant();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // grid | table

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (availabilityFilter === 'Available' && !item.available) return false;
      if (availabilityFilter === 'Unavailable' && item.available) return false;
      if (q) {
        const match =
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [menuItems, search, categoryFilter, availabilityFilter]);

  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description,
      isVeg: item.isVeg,
      available: item.available,
      prepTime: item.prepTime || '12-15 min',
      badge: item.badge || '',
      image: item.image || '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, image: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const numericPrice = Number(form.price);
    if (!form.name.trim()) {
      setFormError('Dish name is required.');
      return;
    }
    if (!numericPrice || numericPrice <= 0) {
      setFormError('Please enter a valid price in ₹.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: Math.round(numericPrice),
      description: form.description.trim() || 'Freshly prepared chef special.',
      isVeg: Boolean(form.isVeg),
      available: Boolean(form.available),
      prepTime: form.prepTime.trim() || '12-15 min',
      badge: form.badge || null,
      image: form.image.trim(),
    };

    if (editingItem) {
      updateMenuItem({ ...editingItem, ...payload });
    } else {
      addMenuItem(payload);
    }

    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            Menu Management
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Manage {menuItems.length} dishes, pricing, photos, and live kitchen availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New Dish
        </button>
      </div>

      {/* Filters & View Mode Bar */}
      <div className="bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search menu items by name or description..."
            className="lg:w-96"
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="bg-[#F8F6F2] border border-stone-200 rounded-full px-3.5 py-2 text-xs font-bold text-stone-700 focus:outline-none"
            >
              <option value="All">All Status ({menuItems.length})</option>
              <option value="Available">
                Available ({menuItems.filter((m) => m.available).length})
              </option>
              <option value="Unavailable">
                Unavailable ({menuItems.filter((m) => !m.available).length})
              </option>
            </select>

            <div className="inline-flex rounded-full bg-[#F8F6F2] p-1 border border-stone-200">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white shadow-2xs text-stone-900' : 'text-stone-400'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-full cursor-pointer ${
                  viewMode === 'table' ? 'bg-white shadow-2xs text-stone-900' : 'text-stone-400'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#F5B731] text-stone-900'
                  : 'bg-[#F8F6F2] text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Items Display */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-16 text-center space-y-3">
          <UtensilsCrossed className="w-10 h-10 text-stone-300 mx-auto" />
          <p className="text-base font-bold text-stone-800">
            {menuItems.length === 0 ? 'No dishes in your menu yet' : 'No dishes found'}
          </p>
          {menuItems.length === 0 && (
            <>
              <p className="text-xs text-stone-500">
                Add your first dish to start taking orders.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-md shadow-orange-500/20 hover:opacity-95 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First Dish
              </button>
            </>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border border-stone-200/80 p-4 shadow-xs flex flex-col justify-between card-hover ${
                !item.available ? 'opacity-75' : ''
              }`}
            >
              <div>
                <div className="relative rounded-xl overflow-hidden aspect-[4/3] bg-[#F8F6F2] mb-3">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <VegIndicator isVeg={item.isVeg} />
                  </div>
                  {item.badge && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#F5B731] text-stone-900 text-[10px] font-extrabold">
                      {item.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-stone-900 leading-snug">{item.name}</h4>
                  <span className="text-sm font-extrabold text-stone-900 font-mono-num shrink-0">
                    {formatCurrency(item.price)}
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-[#FC8019] mt-0.5">{item.category}</p>
                <p className="text-xs text-stone-500 mt-1.5 line-clamp-2">{item.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleMenuAvailability(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                    item.available
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.available ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  {item.available ? 'Available' : 'Unavailable'}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer"
                    title="Edit item"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50/80 text-[11px] font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100">
                <tr>
                  <th className="px-5 py-3.5">Dish</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Dietary</th>
                  <th className="px-4 py-3.5">Availability</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-orange-50/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <FoodImage
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div>
                          <p className="font-bold text-stone-900">{item.name}</p>
                          <p className="text-xs text-stone-500 line-clamp-1 max-w-xs">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-stone-700">
                      {item.category}
                    </td>
                    <td className="px-4 py-3.5 font-bold font-mono-num text-stone-900">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-700">
                        <VegIndicator isVeg={item.isVeg} />
                        {item.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleMenuAvailability(item.id)}
                        className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer ${
                          item.available
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {item.available ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="p-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit Dish — ${editingItem.name}` : 'Add New Menu Item'}
        subtitle="Price updates apply to new orders while preserving historical order records."
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Dish Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Paneer Lababdar"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Price (₹) *</label>
              <input
                type="number"
                min="1"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="340"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm font-mono-num focus:outline-none focus:border-[#FC8019]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Prep Time</label>
              <input
                type="text"
                value={form.prepTime}
                onChange={(e) => setForm({ ...form, prepTime: e.target.value })}
                placeholder="12-15 min"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Tag Badge</label>
              <select
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
              >
                <option value="">None</option>
                <option value="BESTSELLER">BESTSELLER</option>
                <option value="NEW">NEW</option>
                <option value="TRENDING">TRENDING</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Rich tomato-cashew gravy, spices, and fresh herbs..."
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-sm focus:outline-none focus:border-[#FC8019]"
            />
          </div>

          {/* Image URL / Upload / Quick Pick */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-stone-700">Dish Image</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
                placeholder="Paste image URL or upload file..."
                className="flex-1 rounded-xl border border-stone-200 px-3 py-2 text-xs focus:outline-none focus:border-[#FC8019]"
              />
              <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-700 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVeg}
                onChange={(e) => setForm({ ...form, isVeg: e.target.checked })}
                className="accent-emerald-600 w-4 h-4"
              />
              Vegetarian Dish
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm({ ...form, available: e.target.checked })}
                className="accent-[#FC8019] w-4 h-4"
              />
              Available for Ordering
            </label>
          </div>

          <div className="pt-3 border-t border-stone-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#FC8019] to-[#E23744] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              {editingItem ? 'Save Changes' : 'Add Dish to Menu'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMenuItem(deleteTarget.id, deleteTarget.name);
        }}
        title="Delete Dish?"
        message={
          deleteTarget
            ? `Remove "${deleteTarget.name}" from the menu? Past orders containing this dish will remain intact.`
            : ''
        }
        confirmText="Delete Dish"
      />
    </div>
  );
}
