// Helpers for presenting backend values. Nothing here supplies data of its own.

// Backend money columns are Decimal and arrive as strings ("5000.00").
export const toNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Indian digit grouping (12,34,567) without relying on Intl support in the JS engine.
export const formatINR = (value) => {
  const n = Math.round(toNumber(value));
  const sign = n < 0 ? '-' : '';
  const digits = String(Math.abs(n));
  if (digits.length <= 3) return `${sign}₹${digits}`;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}₹${rest},${last3}`;
};

export const fullName = (person) =>
  [person?.firstName, person?.lastName].filter(Boolean).join(' ').trim();

export const formatDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};

// Turns an enum such as NON_VEGETARIAN into "Non Vegetarian" for display.
export const humanize = (value) =>
  String(value || '')
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');

// Extracts the backend's error message so screens can show it instead of a generic string.
export const apiErrorMessage = (error) =>
  error?.response?.data?.message || error?.message || 'Request failed';
