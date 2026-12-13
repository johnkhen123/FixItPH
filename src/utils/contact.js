// Helpers for the optional reporter contact number.
// Blank is always allowed: a report can stay anonymous.

/** Digits only, so "+63 917-123 4567" and "0917 123 4567" can be compared. */
export function phoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

/**
 * Accepts the usual Philippine mobile formats (0917 123 4567, +63 917 123 4567,
 * with spaces, dashes or dots). A blank value is valid — the field is optional.
 */
export function isValidPhMobile(value) {
  const digits = phoneDigits(value);
  if (!digits) return !String(value || '').trim(); // blank is fine; letters only is not
  if (digits.length === 11 && digits.startsWith('09')) return true;
  if (digits.length === 12 && digits.startsWith('639')) return true;
  if (digits.length === 10 && digits.startsWith('9')) return true;
  return false;
}

/** A readable number for staff: "0917 123 4567" or "+63 917 123 4567". */
export function formatPhMobile(value) {
  const raw = String(value || '').trim();
  const digits = phoneDigits(raw);
  if (digits.length === 11 && digits.startsWith('09')) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10 && digits.startsWith('9')) {
    return `0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  if (digits.length === 12 && digits.startsWith('639')) {
    return `+63 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return raw;
}

/** Dialable href for the "Call" button, in international format. */
export function telHref(value) {
  const digits = phoneDigits(value);
  if (!digits) return '';
  if (digits.startsWith('63')) return `+${digits}`;
  if (digits.startsWith('0')) return `+63${digits.slice(1)}`;
  return `+63${digits}`;
}
