const path = require('path');
const dotenv = require('dotenv');

// Load server/.env explicitly regardless of where the process is started from
dotenv.config({ path: path.resolve(__dirname, '.env') });

const app = require('./app');
const { validateEnvironment } = require('./config/env');
const { connectDB } = require('./config/db');
const { startNotificationScheduler } = require('./services/notificationScheduler');

const startServer = async () => {
  let config;
  try {
    config = validateEnvironment();
  } catch (envError) {
    console.error(`Configuration error: ${envError.message}`);
    process.exit(1);
  }

  try {
    await connectDB();
    startNotificationScheduler();

    app.listen(config.port, () => {
      console.log(`KhataShield server listening on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start KhataShield server due to database error.');
    process.exit(1);
  }
};

startServer();
