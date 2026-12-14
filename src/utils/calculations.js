import { toDateKey } from './formatters';

export const GST_RATE = 0.05; // 5% Restaurant GST (2.5% CGST + 2.5% SGST)

/**
 * Compute subtotal, tax, discount, and grand total for an array of order items.
 */
export function calculateOrderTotals(items = [], discountPercent = 0, flatDiscount = 0, taxRate = GST_RATE) {
  const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0);
  const pctDiscount = Math.round((subtotal * Math.max(0, Math.min(100, Number(discountPercent) || 0))) / 100);
  const totalDiscount = Math.min(subtotal, pctDiscount + Math.max(0, Number(flatDiscount) || 0));
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  const tax = Math.round(taxableAmount * taxRate);
  const total = Math.round(taxableAmount + tax);

  return {
    subtotal,
    discount: totalDiscount,
    tax,
    total,
  };
}

/**
 * Filter orders eligible for realized sales revenue (Paid and not Cancelled).
 */
export function isRevenueOrder(order) {
  return order.status !== 'Cancelled' && order.paymentStatus === 'Paid';
}

/**
 * Filter orders by preset range or custom [startDate, endDate] (YYYY-MM-DD).
 */
export function filterOrdersByDateRange(orders, rangeKey, customStart = '', customEnd = '') {
  const now = new Date();
  const todayKey = toDateKey(now.toISOString());

  const shiftDays = (days) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return toDateKey(d.toISOString());
  };

  return orders.filter((order) => {
    const key = toDateKey(order.createdAt);
    if (rangeKey === 'today') return key === todayKey;
    if (rangeKey === 'yesterday') return key === shiftDays(1);
    if (rangeKey === '7days') return key >= shiftDays(6) && key <= todayKey;
    if (rangeKey === '30days') return key >= shiftDays(29) && key <= todayKey;
    if (rangeKey === 'custom') {
      if (customStart && key < customStart) return false;
      if (customEnd && key > customEnd) return false;
      return true;
    }
    return true;
  });
}

/**
 * Build daily sales rows for a list of orders (only realized Paid & non-Cancelled orders count toward revenue).
 */
export function buildDailySalesReport(orders) {
  const byDay = {};

  orders.forEach((order) => {
    if (!isRevenueOrder(order)) return;
    const dateKey = toDateKey(order.createdAt);
    if (!byDay[dateKey]) {
      byDay[dateKey] = {
        date: dateKey,
        ordersCount: 0,
        itemsSold: 0,
        revenue: 0,
        cash: 0,
        upi: 0,
        card: 0,
      };
    }

    const row = byDay[dateKey];
    row.ordersCount += 1;
    row.itemsSold += order.items.reduce((sum, it) => sum + Number(it.quantity), 0);
    row.revenue += Number(order.total) || 0;

    const method = (order.paymentMethod || 'Cash').toLowerCase();
    if (method === 'upi') row.upi += Number(order.total) || 0;
    else if (method === 'card') row.card += Number(order.total) || 0;
    else row.cash += Number(order.total) || 0;
  });

  return Object.values(byDay).sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Build per-dish sales performance table from realized orders.
 */
export function buildItemSalesReport(orders, menuItems = []) {
  const realized = orders.filter(isRevenueOrder);
  const totalRevenueAll = realized.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const itemMap = {};

  // Seed with menu items so lowest-selling / zero-sale items are accurately visible too
  menuItems.forEach((m) => {
    itemMap[m.name] = {
      id: m.id,
      name: m.name,
      category: m.category,
      unitsSold: 0,
      revenue: 0,
      image: m.image,
      isVeg: m.isVeg,
    };
  });

  realized.forEach((order) => {
    order.items.forEach((it) => {
      if (!itemMap[it.name]) {
        itemMap[it.name] = {
          id: it.menuItemId || it.name,
          name: it.name,
          category: it.category || 'Other',
          unitsSold: 0,
          revenue: 0,
          image: it.image || '',
          isVeg: it.isVeg ?? true,
        };
      }
      itemMap[it.name].unitsSold += Number(it.quantity) || 0;
      itemMap[it.name].revenue += (Number(it.price) || 0) * (Number(it.quantity) || 0);
    });
  });

  const rows = Object.values(itemMap).map((row) => ({
    ...row,
    sharePct: totalRevenueAll > 0 ? Number(((row.revenue / totalRevenueAll) * 100).toFixed(1)) : 0,
  }));

  return rows;
}

/**
 * Build category revenue breakdown from realized orders.
 */
export function buildCategorySales(orders) {
  const realized = orders.filter(isRevenueOrder);
  const map = {};

  realized.forEach((order) => {
    order.items.forEach((it) => {
      const cat = it.category || 'Other';
      if (!map[cat]) {
        map[cat] = { category: cat, units: 0, revenue: 0 };
      }
      map[cat].units += Number(it.quantity) || 0;
      map[cat].revenue += (Number(it.price) || 0) * (Number(it.quantity) || 0);
    });
  });

  return Object.values(map).sort((a, b) => b.revenue - a.revenue);
}

/**
 * Build payment method breakdown from realized orders.
 */
export function buildPaymentMethodBreakdown(orders) {
  const realized = orders.filter(isRevenueOrder);
  const methods = {
    Cash: { method: 'Cash', count: 0, amount: 0 },
    UPI: { method: 'UPI', count: 0, amount: 0 },
    Card: { method: 'Card', count: 0, amount: 0 },
  };

  realized.forEach((order) => {
    const key = methods[order.paymentMethod] ? order.paymentMethod : 'Cash';
    methods[key].count += 1;
    methods[key].amount += Number(order.total) || 0;
  });

  return Object.values(methods);
}

/**
 * Build last 7 days chart series (always returns 7 days in chronological order).
 */
export function buildLast7DaysSeries(orders) {
  const now = new Date();
  const series = [];
  const realizedByDay = {};

  orders.forEach((o) => {
    if (!isRevenueOrder(o)) return;
    const key = toDateKey(o.createdAt);
    if (!realizedByDay[key]) {
      realizedByDay[key] = { revenue: 0, orders: 0 };
    }
    realizedByDay[key].revenue += Number(o.total) || 0;
    realizedByDay[key].orders += 1;
  });

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = toDateKey(d.toISOString());
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    series.push({
      dateKey: key,
      label,
      shortDay: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      revenue: realizedByDay[key]?.revenue || 0,
      orders: realizedByDay[key]?.orders || 0,
    });
  }

  return series;
}
