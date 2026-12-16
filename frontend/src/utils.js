/**
 * Shared formatting and display helpers for the Shop Ledger frontend.
 */

/**
 * Format a numeric amount in Pakistani Rupees with commas.
 * Shows 2 decimal places only when paisa exist (e.g. 1,250 or 100.50).
 */
export function formatMoney(value) {
  const num = Number(value || 0);
  const hasPaisa = Math.round(Math.abs(num) * 100) % 100 !== 0;
  return num.toLocaleString("en-PK", {
    minimumFractionDigits: hasPaisa ? 2 : 0,
    maximumFractionDigits: hasPaisa ? 2 : 0,
  });
}

/**
 * Return up to 2 uppercase initials from a customer's name.
 */
export function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Validate a Pakistani mobile number (03xxxxxxxxx with optional dashes/spaces).
 * Returns normalized 03xx-xxxxxxx or null if invalid.
 */
export function normalizePakistaniPhone(phone = "") {
  const digits = phone.replace(/[-\s]/g, "").trim();
  if (!/^03\d{9}$/.test(digits)) {
    return null;
  }
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}
