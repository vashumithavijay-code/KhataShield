const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
const PASSWORD_NUMBER_REGEX = /[0-9]/;

/**
 * Validates registration input fields.
 * @param {object} body
 * @returns {{ isValid: boolean, errors: Array<{field: string, message: string}> }}
 */
const validateRegisterInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];
  const name = typeof safeBody.name === 'string' ? safeBody.name.trim() : '';
  const email =
    typeof safeBody.email === 'string' ? safeBody.email.trim().toLowerCase() : '';
  const password = typeof safeBody.password === 'string' ? safeBody.password : '';
  const businessOrOccupation =
    typeof safeBody.businessOrOccupation === 'string'
      ? safeBody.businessOrOccupation.trim()
      : '';

  if (name.length < 2 || name.length > 80) {
    errors.push({
      field: 'name',
      message: 'Name must be between 2 and 80 characters.',
    });
  }

  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    errors.push({
      field: 'email',
      message: 'Please provide a valid email address.',
    });
  }

  if (
    password.length < 8 ||
    password.length > 128 ||
    !PASSWORD_LETTER_REGEX.test(password) ||
    !PASSWORD_NUMBER_REGEX.test(password)
  ) {
    errors.push({
      field: 'password',
      message:
        'Password must be 8 to 128 characters long and contain at least one letter and one number.',
    });
  }

  if (businessOrOccupation.length > 100) {
    errors.push({
      field: 'businessOrOccupation',
      message: 'Business or occupation cannot exceed 100 characters.',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates login input fields.
 * @param {object} body
 * @returns {{ isValid: boolean, errors: Array<{field: string, message: string}> }}
 */
const validateLoginInput = (body = {}) => {
  const safeBody = body && typeof body === 'object' ? body : {};
  const errors = [];
  const email =
    typeof safeBody.email === 'string' ? safeBody.email.trim().toLowerCase() : '';
  const password = typeof safeBody.password === 'string' ? safeBody.password : '';

  if (!EMAIL_REGEX.test(email) || email.length > 254) {
    errors.push({
      field: 'email',
      message: 'Please provide a valid email address.',
    });
  }

  if (!password || password.length > 128) {
    errors.push({
      field: 'password',
      message: 'Password is required and must not exceed 128 characters.',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  validateRegisterInput,
  validateLoginInput,
};
