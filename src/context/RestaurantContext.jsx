import React, { createContext, useContext, useEffect, useReducer, useCallback, useState } from 'react';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
  createInitialOrders,
} from '../data/initialData';
import { calculateOrderTotals } from '../utils/calculations';
import { clearState } from '../utils/storage';
import { playKitchenChime } from '../utils/sound';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const RestaurantContext = createContext(null);

function createDefaultState() {
  return {
    menuItems: INITIAL_MENU_ITEMS,
    tables: INITIAL_TABLES,
    orders: createInitialOrders(),
    kitchenSoundEnabled: true,
    notifications: [],
    toasts: [],
  };
}

function nextOrderIds(orders) {
  let maxOrd = 1000;
  let maxBill = 1000;
  orders.forEach((o) => {
    const ordNum = parseInt(String(o.id).replace(/\D/g, ''), 10);
    if (!Number.isNaN(ordNum) && ordNum > maxOrd) maxOrd = ordNum;
    const billNum = parseInt(String(o.billNumber).replace(/\D/g, ''), 10);
    if (!Number.isNaN(billNum) && billNum > maxBill) maxBill = billNum;
  });
  return {
    orderId: `ORD-${maxOrd + 1}`,
    billNumber: `BILL-${maxBill + 1}`,
  };
}

function makeNotification(title, message, type = 'info') {
  return {
    id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    message,
    time: new Date().toISOString(),
    read: false,
    type,
  };
}

// --- Supabase row mappers ---
function fromDbMenuItem(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price) || 0,
    description: row.description || '',
    isVeg: Boolean(row.is_veg),
    available: Boolean(row.available),
    prepTime: row.prep_time || '12-15 min',
    badge: row.badge || null,
    image: row.image || '',
  };
}

function toDbMenuItem(item, userId) {
  return {
    id: item.id,
    user_id: userId,
    name: item.name,
    category: item.category,
    price: Number(item.price) || 0,
    description: item.description || '',
    is_veg: Boolean(item.isVeg),
    available: Boolean(item.available),
    prep_time: item.prepTime || '12-15 min',
    badge: item.badge || null,
    image: item.image || '',
  };
}

function fromDbTable(row) {
  return {
    id: row.id,
    number: row.number,
    capacity: Number(row.capacity) || 4,
    zone: row.zone || 'Main Hall',
    status: row.status || 'Available',
    currentOrderId: row.current_order_id || null,
  };
}

function toDbTable(table, userId) {
  return {
    id: table.id,
    user_id: userId,
    number: table.number,
    capacity: Number(table.capacity) || 4,
    zone: table.zone || 'Main Hall',
    status: table.status || 'Available',
    current_order_id: table.currentOrderId || null,
  };
}

function fromDbOrder(row) {
  return {
    id: row.id,
    billNumber: row.bill_number,
    tableNumber: row.table_number,
    customerName: row.customer_name || '',
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal) || 0,
    discount: Number(row.discount) || 0,
    discountPercent: Number(row.discount_percent) || 0,
    flatDiscount: Number(row.flat_discount) || 0,
    tax: Number(row.tax) || 0,
    total: Number(row.total) || 0,
    status: row.status || 'Pending',
    paymentStatus: row.payment_status || 'Pending',
    paymentMethod: row.payment_method || null,
    priority: row.priority || 'Normal',
    createdAt: row.created_at,
    paidAt: row.paid_at || null,
  };
}

function toDbOrder(order, userId) {
  return {
    id: order.id,
    user_id: userId,
    bill_number: order.billNumber,
    table_number: order.tableNumber,
    customer_name: order.customerName || '',
    items: order.items,
    subtotal: Number(order.subtotal) || 0,
    discount: Number(order.discount) || 0,
    discount_percent: Number(order.discountPercent) || 0,
    flat_discount: Number(order.flatDiscount) || 0,
    tax: Number(order.tax) || 0,
    total: Number(order.total) || 0,
    status: order.status,
    payment_status: order.paymentStatus,
    payment_method: order.paymentMethod || null,
    priority: order.priority || 'Normal',
    created_at: order.createdAt,
    paid_at: order.paidAt || null,
  };
}

function restaurantReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE_FROM_BACKEND': {
      const { menuItems, tables, orders } = action.payload;
      return {
        ...state,
        menuItems,
        tables,
        orders,
      };
    }

    case 'PLACE_ORDER': {
      const newOrder = action.payload;
      const updatedTables = state.tables.map((t) =>
        t.number === newOrder.tableNumber
          ? { ...t, status: 'Occupied', currentOrderId: newOrder.id }
          : t
      );

      const notif = makeNotification(
        `New Order ${newOrder.id}`,
        `${newOrder.tableNumber} • ${newOrder.items.reduce((s, i) => s + i.quantity, 0)} items • ₹${newOrder.total}`,
        'order'
      );

      return {
        ...state,
        orders: [newOrder, ...state.orders],
        tables: updatedTables,
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }

    case 'UPDATE_ORDER_STATUS': {
      const { orderId, status } = action.payload;
      const targetOrder = state.orders.find((o) => o.id === orderId);
      if (!targetOrder) return state;

      const updatedOrders = state.orders.map((o) =>
        o.id === orderId ? { ...o, status } : o
      );

      let updatedTables = state.tables;
      if (status === 'Cancelled' || (status === 'Completed' && targetOrder.paymentStatus === 'Paid')) {
        updatedTables = state.tables.map((t) =>
          t.currentOrderId === orderId ? { ...t, status: 'Available', currentOrderId: null } : t
        );
      }

      const notif = makeNotification(
        `Order ${orderId} updated to ${status}`,
        `${targetOrder.tableNumber} order status updated to ${status}.`,
        status === 'Ready' ? 'kitchen' : 'order'
      );

      return {
        ...state,
        orders: updatedOrders,
        tables: updatedTables,
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }

    case 'UPDATE_ORDER_DISCOUNT': {
      const { orderId, discountPercent = 0, flatDiscount = 0, totals } = action.payload;
      const updatedOrders = state.orders.map((o) => {
        if (o.id !== orderId || o.paymentStatus === 'Paid') return o;
        const computed = totals || calculateOrderTotals(o.items, discountPercent, flatDiscount);
        return {
          ...o,
          discountPercent,
          flatDiscount,
          subtotal: computed.subtotal,
          discount: computed.discount,
          tax: computed.tax,
          total: computed.total,
        };
      });
      return { ...state, orders: updatedOrders };
    }

    case 'PROCESS_PAYMENT': {
      const { orderId, paymentMethod, discountPercent, flatDiscount, totals, paidAt } = action.payload;
      const targetOrder = state.orders.find((o) => o.id === orderId);
      if (!targetOrder || targetOrder.paymentStatus === 'Paid') return state;

      const updatedOrders = state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              discountPercent,
              flatDiscount,
              subtotal: totals.subtotal,
              discount: totals.discount,
              tax: totals.tax,
              total: totals.total,
              paymentStatus: 'Paid',
              paymentMethod,
              status: 'Completed',
              paidAt,
            }
          : o
      );

      const updatedTables = state.tables.map((t) =>
        t.currentOrderId === orderId
          ? { ...t, status: 'Available', currentOrderId: null }
          : t
      );

      const notif = makeNotification(
        `Payment Settled (${targetOrder.billNumber})`,
        `${targetOrder.id} paid ₹${totals.total} via ${paymentMethod}. Table released.`,
        'payment'
      );

      return {
        ...state,
        orders: updatedOrders,
        tables: updatedTables,
        notifications: [notif, ...state.notifications].slice(0, 25),
      };
    }

    case 'MARK_PAYMENT_FAILED': {
      const { orderId, paymentMethod } = action.payload;
      const updatedOrders = state.orders.map((o) =>
        o.id === orderId && o.paymentStatus !== 'Paid'
          ? { ...o, paymentStatus: 'Failed', paymentMethod }
          : o
      );
      return { ...state, orders: updatedOrders };
    }

    case 'UPDATE_TABLE_STATUS': {
      const { tableId, status } = action.payload;
      const updatedTables = state.tables.map((t) => {
        if (t.id !== tableId) return t;
        return {
          ...t,
          status,
          currentOrderId: status === 'Occupied' ? t.currentOrderId : null,
        };
      });
      return { ...state, tables: updatedTables };
    }

    case 'ADD_TABLE': {
      return {
        ...state,
        tables: [...state.tables, action.payload],
      };
    }

    case 'DELETE_TABLE': {
      return {
        ...state,
        tables: state.tables.filter((t) => t.id !== action.payload),
      };
    }

    case 'ADD_MENU_ITEM': {
      return {
        ...state,
        menuItems: [action.payload, ...state.menuItems],
      };
    }

    case 'UPDATE_MENU_ITEM': {
      const updated = action.payload;
      return {
        ...state,
        menuItems: state.menuItems.map((m) => (m.id === updated.id ? { ...m, ...updated } : m)),
      };
    }

    case 'DELETE_MENU_ITEM': {
      return {
        ...state,
        menuItems: state.menuItems.filter((m) => m.id !== action.payload),
      };
    }

    case 'TOGGLE_MENU_AVAILABILITY': {
      return {
        ...state,
        menuItems: state.menuItems.map((m) =>
          m.id === action.payload ? { ...m, available: !m.available } : m
        ),
      };
    }

    case 'TOGGLE_KITCHEN_SOUND':
      return { ...state, kitchenSoundEnabled: !state.kitchenSoundEnabled };

    case 'MARK_ALL_NOTIFICATIONS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
      };

    case 'CLEAR_NOTIFICATIONS':
      return { ...state, notifications: [] };

    case 'ADD_TOAST': {
      const toast = {
        id: `TOAST-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ...action.payload,
      };
      return {
        ...state,
        toasts: [...state.toasts, toast].slice(-4),
      };
    }

    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };

    case 'CLEAR_ALL_DATA': {
      clearState();
      return createDefaultState();
    }

    default:
      return state;
  }
}

export function RestaurantProvider({ children }) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(restaurantReducer, undefined, createDefaultState);
  const [dataLoading, setDataLoading] = useState(Boolean(supabase && user));

  const showToast = useCallback((message, type = 'success', title = '') => {
    const id = `TOAST-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type, title } });
    setTimeout(() => {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  }, []);

  // Load initial data from Supabase whenever authenticated user changes
  useEffect(() => {
    if (!supabase || !user) {
      dispatch({ type: 'CLEAR_ALL_DATA' });
      setDataLoading(false);
      return;
    }

    let active = true;
    setDataLoading(true);

    async function fetchAll() {
      try {
        const [menuRes, tablesRes, ordersRes] = await Promise.all([
          supabase
            .from('menu_items')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('dining_tables')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true }),
          supabase
            .from('orders')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false }),
        ]);

        if (!active) return;

        const firstErr = menuRes.error || tablesRes.error || ordersRes.error;
        if (firstErr) {
          console.warn('Supabase load error:', firstErr.message);
          showToast(
            'Database tables not ready or unreachable. Run supabase/schema.sql in your Supabase SQL Editor.',
            'warning',
            'Backend Sync'
          );
          return;
        }

        dispatch({
          type: 'HYDRATE_FROM_BACKEND',
          payload: {
            menuItems: (menuRes.data || []).map(fromDbMenuItem),
            tables: (tablesRes.data || []).map(fromDbTable),
            orders: (ordersRes.data || []).map(fromDbOrder),
          },
        });
      } finally {
        if (active) setDataLoading(false);
      }
    }

    fetchAll();
    return () => {
      active = false;
    };
  }, [user?.id, showToast]);

  const placeOrder = useCallback(
    async (payload) => {
      const { tableNumber, customerName, items, discountPercent = 0, flatDiscount = 0, priority = 'Normal' } = payload;
      const { orderId, billNumber } = nextOrderIds(state.orders);
      const totals = calculateOrderTotals(items, discountPercent, flatDiscount);

      const newOrder = {
        id: orderId,
        billNumber,
        tableNumber: tableNumber || 'Takeaway',
        customerName:
          customerName?.trim() ||
          (tableNumber === 'Takeaway' ? 'Walk-in Guest' : `Guest (${tableNumber})`),
        items: items.map((it) => ({ ...it })),
        subtotal: totals.subtotal,
        discount: totals.discount,
        discountPercent,
        flatDiscount,
        tax: totals.tax,
        total: totals.total,
        status: 'Pending',
        paymentStatus: 'Pending',
        paymentMethod: null,
        priority,
        createdAt: new Date().toISOString(),
        paidAt: null,
      };

      dispatch({ type: 'PLACE_ORDER', payload: newOrder });
      if (state.kitchenSoundEnabled) {
        playKitchenChime();
      }
      showToast(
        `Order placed for ${newOrder.tableNumber} and sent to Kitchen Display.`,
        'success',
        'Order Confirmed'
      );

      if (supabase && user) {
        const { error: orderErr } = await supabase
          .from('orders')
          .insert(toDbOrder(newOrder, user.id));
        if (orderErr) {
          showToast(`Failed to save order to Supabase: ${orderErr.message}`, 'error');
          return;
        }
        if (newOrder.tableNumber !== 'Takeaway') {
          await supabase
            .from('dining_tables')
            .update({ status: 'Occupied', current_order_id: newOrder.id })
            .eq('user_id', user.id)
            .eq('number', newOrder.tableNumber);
        }
      }
    },
    [state.orders, state.kitchenSoundEnabled, user, showToast]
  );

  const updateOrderStatus = useCallback(
    async (orderId, status) => {
      const targetOrder = state.orders.find((o) => o.id === orderId);
      dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { orderId, status } });
      showToast(`Order ${orderId} updated to ${status}.`, status === 'Cancelled' ? 'warning' : 'success');

      if (supabase && user) {
        const { error } = await supabase
          .from('orders')
          .update({ status })
          .eq('user_id', user.id)
          .eq('id', orderId);
        if (error) {
          showToast(`Failed to update order status: ${error.message}`, 'error');
        }
        if (
          targetOrder &&
          (status === 'Cancelled' || (status === 'Completed' && targetOrder.paymentStatus === 'Paid'))
        ) {
          await supabase
            .from('dining_tables')
            .update({ status: 'Available', current_order_id: null })
            .eq('user_id', user.id)
            .eq('current_order_id', orderId);
        }
      }
    },
    [state.orders, user, showToast]
  );

  const updateOrderDiscount = useCallback(
    async (orderId, discountPercent, flatDiscount) => {
      const target = state.orders.find((o) => o.id === orderId);
      if (!target || target.paymentStatus === 'Paid') return;
      const totals = calculateOrderTotals(target.items, discountPercent, flatDiscount);

      dispatch({
        type: 'UPDATE_ORDER_DISCOUNT',
        payload: { orderId, discountPercent, flatDiscount, totals },
      });

      if (supabase && user) {
        await supabase
          .from('orders')
          .update({
            discount_percent: discountPercent,
            flat_discount: flatDiscount,
            subtotal: totals.subtotal,
            discount: totals.discount,
            tax: totals.tax,
            total: totals.total,
          })
          .eq('user_id', user.id)
          .eq('id', orderId);
      }
    },
    [state.orders, user]
  );

  const processPayment = useCallback(
    async (payload) => {
      const existing = state.orders.find((o) => o.id === payload.orderId);
      if (!existing) return false;
      if (existing.paymentStatus === 'Paid') {
        showToast(`Bill ${existing.billNumber} is already paid. Duplicate payment blocked.`, 'error', 'Already Paid');
        return false;
      }

      const effectivePct =
        payload.discountPercent !== undefined ? payload.discountPercent : existing.discountPercent || 0;
      const effectiveFlat =
        payload.flatDiscount !== undefined ? payload.flatDiscount : existing.flatDiscount || 0;
      const totals = calculateOrderTotals(existing.items, effectivePct, effectiveFlat);
      const paidAt = new Date().toISOString();

      dispatch({
        type: 'PROCESS_PAYMENT',
        payload: {
          orderId: payload.orderId,
          paymentMethod: payload.paymentMethod,
          discountPercent: effectivePct,
          flatDiscount: effectiveFlat,
          totals,
          paidAt,
        },
      });
      showToast(
        `Payment recorded via ${payload.paymentMethod}. Order completed & table freed.`,
        'success',
        'Payment Successful'
      );

      if (supabase && user) {
        const { error } = await supabase
          .from('orders')
          .update({
            discount_percent: effectivePct,
            flat_discount: effectiveFlat,
            subtotal: totals.subtotal,
            discount: totals.discount,
            tax: totals.tax,
            total: totals.total,
            payment_status: 'Paid',
            payment_method: payload.paymentMethod,
            status: 'Completed',
            paid_at: paidAt,
          })
          .eq('user_id', user.id)
          .eq('id', payload.orderId);
        if (error) {
          showToast(`Failed to record payment in Supabase: ${error.message}`, 'error');
        }
        await supabase
          .from('dining_tables')
          .update({ status: 'Available', current_order_id: null })
          .eq('user_id', user.id)
          .eq('current_order_id', payload.orderId);
      }

      return true;
    },
    [state.orders, user, showToast]
  );

  const markPaymentFailed = useCallback(
    async (orderId, paymentMethod) => {
      dispatch({ type: 'MARK_PAYMENT_FAILED', payload: { orderId, paymentMethod } });
      showToast(`Payment attempt failed for ${orderId}. Please retry.`, 'error', 'Payment Failed');

      if (supabase && user) {
        await supabase
          .from('orders')
          .update({ payment_status: 'Failed', payment_method: paymentMethod })
          .eq('user_id', user.id)
          .eq('id', orderId);
      }
    },
    [user, showToast]
  );

  const updateTableStatus = useCallback(
    async (tableId, status) => {
      const target = state.tables.find((t) => t.id === tableId);
      dispatch({ type: 'UPDATE_TABLE_STATUS', payload: { tableId, status } });
      showToast(`Table ${target?.number || tableId} marked as ${status}.`, 'info');

      if (supabase && user) {
        await supabase
          .from('dining_tables')
          .update({
            status,
            current_order_id: status === 'Occupied' ? target?.currentOrderId || null : null,
          })
          .eq('user_id', user.id)
          .eq('id', tableId);
      }
    },
    [state.tables, user, showToast]
  );

  const addTable = useCallback(
    async (tableData) => {
      const duplicate = state.tables.some(
        (t) => t.number.toLowerCase() === tableData.number.trim().toLowerCase()
      );
      if (duplicate) {
        showToast(`Table "${tableData.number.trim()}" already exists.`, 'error');
        return false;
      }

      const newTable = {
        id: `TBL-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 4)}`,
        number: tableData.number.trim(),
        capacity: Math.max(1, Number(tableData.capacity) || 2),
        zone: tableData.zone?.trim() || 'Main Hall',
        status: 'Available',
        currentOrderId: null,
      };

      dispatch({ type: 'ADD_TABLE', payload: newTable });
      showToast(`Table "${newTable.number}" added to floor plan.`, 'success');

      if (supabase && user) {
        const { error } = await supabase
          .from('dining_tables')
          .insert(toDbTable(newTable, user.id));
        if (error) {
          showToast(`Failed to save table: ${error.message}`, 'error');
        }
      }
      return true;
    },
    [state.tables, user, showToast]
  );

  const deleteTable = useCallback(
    async (tableId, tableNumber) => {
      dispatch({ type: 'DELETE_TABLE', payload: tableId });
      showToast(`Table "${tableNumber || tableId}" removed.`, 'warning');

      if (supabase && user) {
        await supabase
          .from('dining_tables')
          .delete()
          .eq('user_id', user.id)
          .eq('id', tableId);
      }
    },
    [user, showToast]
  );

  const addMenuItem = useCallback(
    async (item) => {
      const newItem = {
        ...item,
        id: `MENU-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 4)}`,
      };
      dispatch({ type: 'ADD_MENU_ITEM', payload: newItem });
      showToast(`"${newItem.name}" added to menu.`, 'success');

      if (supabase && user) {
        const { error } = await supabase
          .from('menu_items')
          .insert(toDbMenuItem(newItem, user.id));
        if (error) {
          showToast(`Failed to save menu item: ${error.message}`, 'error');
        }
      }
    },
    [user, showToast]
  );

  const updateMenuItem = useCallback(
    async (item) => {
      dispatch({ type: 'UPDATE_MENU_ITEM', payload: item });
      showToast(`"${item.name}" updated.`, 'success');

      if (supabase && user) {
        const { error } = await supabase
          .from('menu_items')
          .update(toDbMenuItem(item, user.id))
          .eq('user_id', user.id)
          .eq('id', item.id);
        if (error) {
          showToast(`Failed to update menu item: ${error.message}`, 'error');
        }
      }
    },
    [user, showToast]
  );

  const deleteMenuItem = useCallback(
    async (itemId, name) => {
      dispatch({ type: 'DELETE_MENU_ITEM', payload: itemId });
      showToast(`"${name || 'Item'}" removed from menu.`, 'warning');

      if (supabase && user) {
        await supabase
          .from('menu_items')
          .delete()
          .eq('user_id', user.id)
          .eq('id', itemId);
      }
    },
    [user, showToast]
  );

  const toggleMenuAvailability = useCallback(
    async (itemId) => {
      const target = state.menuItems.find((m) => m.id === itemId);
      const nextAvail = target ? !target.available : true;
      dispatch({ type: 'TOGGLE_MENU_AVAILABILITY', payload: itemId });

      if (supabase && user) {
        await supabase
          .from('menu_items')
          .update({ available: nextAvail })
          .eq('user_id', user.id)
          .eq('id', itemId);
      }
    },
    [state.menuItems, user]
  );

  const toggleKitchenSound = useCallback(() => {
    dispatch({ type: 'TOGGLE_KITCHEN_SOUND' });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_NOTIFICATIONS_READ' });
  }, []);

  const clearNotifications = useCallback(() => {
    dispatch({ type: 'CLEAR_NOTIFICATIONS' });
  }, []);

  const clearAllData = useCallback(async () => {
    dispatch({ type: 'CLEAR_ALL_DATA' });
    if (supabase && user) {
      await Promise.all([
        supabase.from('orders').delete().eq('user_id', user.id),
        supabase.from('dining_tables').delete().eq('user_id', user.id),
        supabase.from('menu_items').delete().eq('user_id', user.id),
      ]);
    }
    showToast('All saved orders, tables, and menu items have been cleared.', 'info', 'Data Cleared');
  }, [user, showToast]);

  const value = {
    ...state,
    dataLoading,
    placeOrder,
    updateOrderStatus,
    updateOrderDiscount,
    processPayment,
    markPaymentFailed,
    updateTableStatus,
    addTable,
    deleteTable,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleMenuAvailability,
    toggleKitchenSound,
    markAllNotificationsRead,
    clearNotifications,
    clearAllData,
    showToast,
    dismissToast,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return ctx;
}
