const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strips MongoDB operator keys ($...) and dotted/prototype keys
 * from user-controlled objects to prevent NoSQL injection and prototype pollution.
 */
const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const cleaned = {};
    Object.keys(value).forEach((key) => {
      if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        return;
      }
      cleaned[key] = sanitizeValue(value[key]);
    });
    return cleaned;
  }

  return value;
};

const sanitizeInputs = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params);
  }
  next();
};

module.exports = {
  sanitizeValue,
  sanitizeInputs,
};
