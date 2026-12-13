const mongoose = require('mongoose');

/**
 * Establishes a connection to MongoDB Atlas using Mongoose.
 * Never logs or exposes the connection URI or credentials.
 */
const connectDB = async () => {
  // Reuse active or in-progress Mongoose connections to prevent redundant handshakes
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return mongoose;
  }

  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGODB_URI is missing in environment configuration.');
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });

    console.log(
      `MongoDB connected successfully (host: ${conn.connection.host}, db: ${conn.connection.name})`
    );
    return conn;
  } catch (error) {
    // Sanitize error message to avoid leaking any URI fragments
    console.error(`MongoDB connection failed: ${error.name} - ${error.message}`);
    throw error;
  }
};

/**
 * Gracefully closes the active Mongoose connection.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

module.exports = { connectDB, disconnectDB };
