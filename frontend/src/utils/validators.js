/**
 * Validasi email
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Validasi field wajib
 * @param {string} value
 * @returns {boolean}
 */
export function isRequired(value) {
  return value !== null && value !== undefined && String(value).trim() !== '';
}

/**
 * Validasi panjang minimum
 * @param {string} value
 * @param {number} min
 * @returns {boolean}
 */
export function minLength(value, min) {
  return String(value).length >= min;
}

/**
 * Validasi panjang maksimum
 * @param {string} value
 * @param {number} max
 * @returns {boolean}
 */
export function maxLength(value, max) {
  return String(value).length <= max;
}

/**
 * Validasi angka dalam rentang
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {boolean}
 */
export function inRange(value, min, max) {
  const num = Number(value);
  return !isNaN(num) && num >= min && num <= max;
}

/**
 * Validasi NIM (hanya angka, 8-15 karakter)
 * @param {string} nim
 * @returns {boolean}
 */
export function isValidNIM(nim) {
  return /^\d{8,15}$/.test(nim);
}

/**
 * Validasi form dan kembalikan error object
 * @param {object} values
 * @param {object} rules - { field: [{ test: fn, message: string }] }
 * @returns {object} errors
 */
export function validateForm(values, rules) {
  const errors = {};
  for (const [field, fieldRules] of Object.entries(rules)) {
    for (const rule of fieldRules) {
      if (!rule.test(values[field])) {
        errors[field] = rule.message;
        break;
      }
    }
  }
  return errors;
}
