const PLACEHOLDER_SECRETS = [
  'replace_with_a_strong_random_secret_key',
  'your_jwt_secret',
  'secret',
  'changeme',
];

/**
 * Validates required environment variables at startup without ever logging secret values.
 */
const validateEnvironment = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const errors = [];

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri || !mongoUri.trim()) {
    errors.push('MONGODB_URI is required.');
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || !jwtSecret.trim()) {
    errors.push('JWT_SECRET is required.');
  } else if (nodeEnv === 'production') {
    if (
      jwtSecret.trim().length < 32 ||
      PLACEHOLDER_SECRETS.includes(jwtSecret.trim().toLowerCase())
    ) {
      errors.push(
        'JWT_SECRET must be at least 32 characters and not a placeholder value in production.'
      );
    }
  }

  if (nodeEnv === 'production') {
    const clientUrl = process.env.CLIENT_URL;
    if (!clientUrl || !clientUrl.trim() || clientUrl.trim() === '*') {
      errors.push('CLIENT_URL must be set to an explicit origin in production.');
    }
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed: ${errors.join(' ')}`);
  }

  return {
    nodeEnv,
    port: Number(process.env.PORT) || 5000,
    allowedOrigins: parseAllowedOrigins(process.env.CLIENT_URL),
  };
};

const parseAllowedOrigins = (rawClientUrl) => {
  const source = rawClientUrl || 'http://localhost:5173';
  return source
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

module.exports = {
  validateEnvironment,
  parseAllowedOrigins,
};
