export const CATEGORIES = [
  'Starters',
  'Main Course',
  'Breads',
  'Rice & Biryani',
  'Beverages',
  'Desserts',
];

export const ORDER_STATUSES = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready',
  'Served',
  'Completed',
  'Cancelled',
];

export const TABLE_STATUSES = ['Available', 'Occupied', 'Reserved', 'Cleaning'];

export const RESTAURANT_INFO = {
  name: 'BiteFlow',
  subtitle: 'Restaurant Management System',
  address: '',
  phone: '',
  gstin: '',
  fssai: '',
};

export const INITIAL_MENU_ITEMS = [];

export const INITIAL_TABLES = [];

export function createInitialOrders() {
  return [];
}
