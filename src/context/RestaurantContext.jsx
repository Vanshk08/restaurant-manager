import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
  createInitialOrders,
} from '../data/initialData';
import { calculateOrderTotals } from '../utils/calculations';
import { loadState, saveState, clearState } from '../utils/storage';
import { playKitchenChime } from '../utils/sound';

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

function getInitialState() {
  const saved = loadState();
  if (saved && Array.isArray(saved.orders) && Array.isArray(saved.tables) && Array.isArray(saved.menuItems)) {
    return {
      ...createDefaultState(),
      ...saved,
      toasts: [],
    };
  }
  return createDefaultState();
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

function restaurantReducer(state, action) {
  switch (action.type) {
    case 'PLACE_ORDER': {
      const { tableNumber, customerName, items, discountPercent = 0, flatDiscount = 0, priority = 'Normal' } = action.payload;
      const { orderId, billNumber } = nextOrderIds(state.orders);
      const totals = calculateOrderTotals(items, discountPercent, flatDiscount);

      const newOrder = {
        id: orderId,
        billNumber,
        tableNumber: tableNumber || 'Takeaway',
        customerName: customerName?.trim() || (tableNumber === 'Takeaway' ? 'Walk-in Guest' : `Guest (${tableNumber})`),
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

      const updatedTables = state.tables.map((t) =>
        t.number === tableNumber
          ? { ...t, status: 'Occupied', currentOrderId: orderId }
          : t
      );

      const notif = makeNotification(
        `New Order ${orderId}`,
        `${newOrder.tableNumber} • ${items.reduce((s, i) => s + i.quantity, 0)} items • ₹${totals.total}`,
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
        `Order ${orderId} → ${status}`,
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
      const { orderId, discountPercent = 0, flatDiscount = 0 } = action.payload;
      const updatedOrders = state.orders.map((o) => {
        if (o.id !== orderId || o.paymentStatus === 'Paid') return o;
        const totals = calculateOrderTotals(o.items, discountPercent, flatDiscount);
        return {
          ...o,
          discountPercent,
          flatDiscount,
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
        };
      });
      return { ...state, orders: updatedOrders };
    }

    case 'PROCESS_PAYMENT': {
      const { orderId, paymentMethod, discountPercent, flatDiscount } = action.payload;
      const targetOrder = state.orders.find((o) => o.id === orderId);
      if (!targetOrder || targetOrder.paymentStatus === 'Paid') return state;

      const effectivePct = discountPercent !== undefined ? discountPercent : (targetOrder.discountPercent || 0);
      const effectiveFlat = flatDiscount !== undefined ? flatDiscount : (targetOrder.flatDiscount || 0);
      const totals = calculateOrderTotals(targetOrder.items, effectivePct, effectiveFlat);

      const updatedOrders = state.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              discountPercent: effectivePct,
              flatDiscount: effectiveFlat,
              subtotal: totals.subtotal,
              discount: totals.discount,
              tax: totals.tax,
              total: totals.total,
              paymentStatus: 'Paid',
              paymentMethod,
              status: 'Completed',
              paidAt: new Date().toISOString(),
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
      const { number, capacity, zone } = action.payload;
      const normalizedNumber = number.trim();
      const newTable = {
        id: `TBL-${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 4)}`,
        number: normalizedNumber,
        capacity: Math.max(1, Number(capacity) || 2),
        zone: zone?.trim() || 'Main Hall',
        status: 'Available',
        currentOrderId: null,
      };
      return {
        ...state,
        tables: [...state.tables, newTable],
      };
    }

    case 'DELETE_TABLE': {
      const tableId = action.payload;
      return {
        ...state,
        tables: state.tables.filter((t) => t.id !== tableId),
      };
    }

    case 'ADD_MENU_ITEM': {
      const item = action.payload;
      const newItem = {
        ...item,
        id: `MENU-${Date.now().toString().slice(-4)}`,
      };
      return {
        ...state,
        menuItems: [newItem, ...state.menuItems],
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
      const itemId = action.payload;
      return {
        ...state,
        menuItems: state.menuItems.filter((m) => m.id !== itemId),
      };
    }

    case 'TOGGLE_MENU_AVAILABILITY': {
      const itemId = action.payload;
      return {
        ...state,
        menuItems: state.menuItems.map((m) =>
          m.id === itemId ? { ...m, available: !m.available } : m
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
  const [state, dispatch] = useReducer(restaurantReducer, undefined, getInitialState);

  useEffect(() => {
    const { toasts, ...persistable } = state;
    saveState(persistable);
  }, [state]);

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

  const placeOrder = useCallback(
    (payload) => {
      dispatch({ type: 'PLACE_ORDER', payload });
      if (state.kitchenSoundEnabled) {
        playKitchenChime();
      }
      showToast(
        `Order placed for ${payload.tableNumber || 'Takeaway'} and sent to Kitchen Display.`,
        'success',
        'Order Confirmed'
      );
    },
    [state.kitchenSoundEnabled, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId, status) => {
      dispatch({ type: 'UPDATE_ORDER_STATUS', payload: { orderId, status } });
      showToast(`Order ${orderId} updated to ${status}.`, status === 'Cancelled' ? 'warning' : 'success');
    },
    [showToast]
  );

  const updateOrderDiscount = useCallback((orderId, discountPercent, flatDiscount) => {
    dispatch({ type: 'UPDATE_ORDER_DISCOUNT', payload: { orderId, discountPercent, flatDiscount } });
  }, []);

  const processPayment = useCallback(
    (payload) => {
      const existing = state.orders.find((o) => o.id === payload.orderId);
      if (!existing) return false;
      if (existing.paymentStatus === 'Paid') {
        showToast(`Bill ${existing.billNumber} is already paid. Duplicate payment blocked.`, 'error', 'Already Paid');
        return false;
      }
      dispatch({ type: 'PROCESS_PAYMENT', payload });
      showToast(
        `Payment recorded via ${payload.paymentMethod}. Order completed & table freed.`,
        'success',
        'Payment Successful'
      );
      return true;
    },
    [state.orders, showToast]
  );

  const markPaymentFailed = useCallback(
    (orderId, paymentMethod) => {
      dispatch({ type: 'MARK_PAYMENT_FAILED', payload: { orderId, paymentMethod } });
      showToast(`Payment attempt failed for ${orderId}. Please retry.`, 'error', 'Payment Failed');
    },
    [showToast]
  );

  const updateTableStatus = useCallback(
    (tableId, status) => {
      dispatch({ type: 'UPDATE_TABLE_STATUS', payload: { tableId, status } });
      showToast(`Table ${tableId} marked as ${status}.`, 'info');
    },
    [showToast]
  );

  const addTable = useCallback(
    (tableData) => {
      const duplicate = state.tables.some(
        (t) => t.number.toLowerCase() === tableData.number.trim().toLowerCase()
      );
      if (duplicate) {
        showToast(`Table "${tableData.number.trim()}" already exists.`, 'error');
        return false;
      }
      dispatch({ type: 'ADD_TABLE', payload: tableData });
      showToast(`Table "${tableData.number.trim()}" added to floor plan.`, 'success');
      return true;
    },
    [state.tables, showToast]
  );

  const deleteTable = useCallback(
    (tableId, tableNumber) => {
      dispatch({ type: 'DELETE_TABLE', payload: tableId });
      showToast(`Table "${tableNumber || tableId}" removed.`, 'warning');
    },
    [showToast]
  );

  const addMenuItem = useCallback(
    (item) => {
      dispatch({ type: 'ADD_MENU_ITEM', payload: item });
      showToast(`"${item.name}" added to menu.`, 'success');
    },
    [showToast]
  );

  const updateMenuItem = useCallback(
    (item) => {
      dispatch({ type: 'UPDATE_MENU_ITEM', payload: item });
      showToast(`"${item.name}" updated.`, 'success');
    },
    [showToast]
  );

  const deleteMenuItem = useCallback(
    (itemId, name) => {
      dispatch({ type: 'DELETE_MENU_ITEM', payload: itemId });
      showToast(`"${name || 'Item'}" removed from menu.`, 'warning');
    },
    [showToast]
  );

  const toggleMenuAvailability = useCallback(
    (itemId) => {
      dispatch({ type: 'TOGGLE_MENU_AVAILABILITY', payload: itemId });
    },
    []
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

  const clearAllData = useCallback(() => {
    dispatch({ type: 'CLEAR_ALL_DATA' });
    showToast('All saved orders, tables, and menu items have been cleared.', 'info', 'Data Cleared');
  }, [showToast]);

  const value = {
    ...state,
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
