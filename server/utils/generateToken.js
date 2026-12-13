const jwt = require('jsonwebtoken');

/**
 * Signs a JWT token containing the authenticated user's ID using HS256.
 * @param {string} userId
 * @returns {string}
 */
const generateToken = (userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is missing in environment configuration.');
  }

  return jwt.sign({ id: userId }, secret, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = generateToken;
