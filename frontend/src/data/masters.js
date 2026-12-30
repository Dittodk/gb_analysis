// Master data. In API mode the snapshot endpoint returns these same lists.
export const BRANCHES = [
  // scale = size vs average, growth = yearly growth, waste = wastage multiplier (dummy-data knobs)
  { id: 'ganga-nagar', name: 'Ganga Nagar', scale: 1.25, growth: 0.14, waste: 0.8, conv: 0.71, rent: 185000, staff: 19 },
  { id: 'rt-nagar', name: 'RT Nagar', scale: 1.15, growth: 0.09, waste: 0.9, conv: 0.68, rent: 170000, staff: 17 },
  { id: 'khb-road', name: 'KHB Road', scale: 0.82, growth: 0.05, waste: 1.1, conv: 0.62, rent: 105000, staff: 12 },
  { id: 'kempapura', name: 'Kempapura', scale: 0.92, growth: 0.17, waste: 0.95, conv: 0.66, rent: 120000, staff: 13 },
  { id: 'jakkur', name: 'Jakkur', scale: 0.76, growth: 0.24, waste: 1.15, conv: 0.6, rent: 110000, staff: 11 },
  { id: 'vasanth-nagar', name: 'Vasanth Nagar', scale: 1.1, growth: 0.07, waste: 1.0, conv: 0.64, rent: 210000, staff: 16 },
  { id: 'nagavara', name: 'Nagavara', scale: 0.96, growth: 0.11, waste: 1.05, conv: 0.65, rent: 125000, staff: 14 },
  { id: 'tc-palya', name: 'TC Palya', scale: 0.68, growth: -0.06, waste: 1.7, conv: 0.52, rent: 160000, staff: 16 },
  { id: 'banaswadi', name: 'Banaswadi', scale: 1.04, growth: 0.1, waste: 0.92, conv: 0.67, rent: 150000, staff: 15 },
]

export const CATEGORIES = [
  { id: 0, name: 'Breads', gst: 0, waste: 0.05, cover: 0.4 },
  { id: 1, name: 'Cakes', gst: 0.05, waste: 0.045, cover: 0.9 },
  { id: 2, name: 'Pastries', gst: 0.05, waste: 0.06, cover: 0.5 },
  { id: 3, name: 'Puffs & Savouries', gst: 0.05, waste: 0.055, cover: 0.2 },
  { id: 4, name: 'Cookies & Biscuits', gst: 0.05, waste: 0.012, cover: 6 },
  { id: 5, name: 'Sweets', gst: 0.05, waste: 0.03, cover: 3 },
  { id: 6, name: 'Beverages', gst: 0.05, waste: 0.015, cover: 2 },
  { id: 7, name: 'Party Supplies', gst: 0.18, waste: 0.002, cover: 45 },
]

// [name, category, price, cost ratio, average units per branch per day]
export const PRODUCTS = [
  ['Sandwich Bread', 0, 45, 0.55, 60], ['Brown Bread', 0, 55, 0.54, 35], ['Milk Bread', 0, 50, 0.56, 40],
  ['Pav (6 pcs)', 0, 30, 0.52, 55], ['Burger Buns', 0, 40, 0.5, 30], ['Garlic Loaf', 0, 90, 0.45, 14],
  ['Black Forest Cake ½kg', 1, 420, 0.43, 8], ['Pineapple Cake ½kg', 1, 400, 0.42, 7], ['Chocolate Truffle ½kg', 1, 550, 0.44, 7],
  ['Red Velvet Cake ½kg', 1, 620, 0.47, 4], ['Butterscotch Cake ½kg', 1, 430, 0.42, 5], ['Plum Cake', 1, 320, 0.48, 4],
  ['Chocolate Pastry', 2, 75, 0.42, 35], ['Pineapple Pastry', 2, 65, 0.41, 26], ['Black Forest Pastry', 2, 70, 0.42, 28],
  ['Fruit Tart', 2, 85, 0.58, 10], ['Vanilla Cupcake', 2, 45, 0.4, 30],
  ['Veg Puff', 3, 25, 0.4, 160], ['Egg Puff', 3, 30, 0.44, 120], ['Paneer Puff', 3, 40, 0.5, 55], ['Chicken Puff', 3, 45, 0.52, 70],
  ['Khara Bun', 3, 20, 0.38, 80], ['Samosa', 3, 20, 0.42, 90], ['Veg Roll', 3, 50, 0.46, 22],
  ['Butter Cookies 250g', 4, 120, 0.43, 16], ['Osmania Biscuits 250g', 4, 110, 0.42, 14], ['Nankhatai 250g', 4, 100, 0.4, 10],
  ['Choco-chip Cookies 250g', 4, 140, 0.47, 11], ['Rusk Pack', 4, 70, 0.44, 25], ['Khara Biscuit 250g', 4, 90, 0.41, 14],
  ['Mysore Pak 250g', 5, 160, 0.55, 10], ['Dilpasand', 5, 60, 0.43, 28], ['Kobbari Mithai 250g', 5, 140, 0.5, 7],
  ['Gulab Jamun (4 pcs)', 5, 120, 0.44, 8], ['Honey Cake Slice', 5, 50, 0.38, 20],
  ['Filter Coffee', 6, 25, 0.32, 110], ['Tea', 6, 18, 0.3, 130], ['Badam Milk', 6, 45, 0.45, 24], ['Cold Coffee', 6, 80, 0.38, 12],
  ['Mineral Water 1L', 6, 20, 0.7, 50],
  ['Birthday Candles', 7, 30, 0.35, 9], ['Party Poppers', 7, 60, 0.5, 3], ['Gift Box', 7, 150, 0.55, 3],
  ['Festive Tin', 7, 450, 0.62, 0.6], ['Cake Topper', 7, 80, 0.4, 1.5],
].map(([name, cat, price, costRatio, base], id) => ({
  id, name, cat, price, cost: +(price * costRatio).toFixed(2), base, sku: `GB-${String(id + 1).padStart(3, '0')}`,
}))

export const PAYMENT_MODES = ['UPI', 'Cash', 'Card', 'Online delivery']
export const EXPENSE_HEADS = ['Salaries', 'Rent', 'Power & gas', 'Packaging', 'Delivery commission', 'Marketing', 'Maintenance', 'Miscellaneous']
export const REASONS = {
  discount: ['Festival offer', 'Loyalty member', 'Bulk order', 'End-of-day sale', 'Staff discount'],
  complimentary: ['Service recovery', 'Tasting sample', 'VIP / corporate', 'Staff meal'],
  refund: ['Quality issue', 'Wrong item billed', 'Order cancelled', 'Late delivery'],
}
