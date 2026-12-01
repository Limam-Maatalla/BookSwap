const sanitizeString = (val) => {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/[<>]/g, '');
};

const EXCLUDED_KEYS = new Set([
  'password',
  'newPassword',
  'confirmPassword',
  'adminSecret',
  'image',
]);

const sanitizeObject = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const cleaned = Array.isArray(obj) ? [] : {};
  for (const key of Object.keys(obj)) {
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    const value = obj[key];
    if (EXCLUDED_KEYS.has(key)) {
      cleaned[key] = value;
    } else if (typeof value === 'string') {
      cleaned[key] = sanitizeString(value);
    } else if (typeof value === 'object' && value !== null) {
      cleaned[key] = sanitizeObject(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
};

module.exports = { sanitizeString, sanitizeObject };
