/**
 * Security utilities for safe download filenames and spreadsheet formula-injection prevention.
 */

const FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

/**
 * Sanitizes a filename slug so Content-Disposition headers cannot suffer path traversal or header injection.
 */
const sanitizeFileName = (rawName, extension) => {
  const safeBase = String(rawName || 'khatashield-report')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  const finalBase = safeBase || 'khatashield-report';
  const ext = String(extension || 'pdf').replace(/[^a-z0-9]/gi, '').toLowerCase();
  return `${finalBase}.${ext}`;
};

/**
 * Prevents spreadsheet formula injection (CSV/Excel DDE & formula evaluation)
 * by neutralizing values starting with =, +, -, @, tab, or carriage return.
 */
const sanitizeSpreadsheetText = (value) => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (!str) return '';
  if (FORMULA_PREFIX_REGEX.test(str)) {
    return `'${str}`;
  }
  return str;
};

module.exports = {
  sanitizeFileName,
  sanitizeSpreadsheetText,
};
