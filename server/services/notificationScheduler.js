const Loan = require('../models/Loan');
const { generateNotificationsForUser } = require('./notificationService');

let cronLib = null;
try {
  // Optional load so environments pending `npm install` still run cleanly
  // eslint-disable-next-line global-require
  cronLib = require('node-cron');
} catch {
  cronLib = null;
}

let scheduledTask = null;
let fallbackInterval = null;
let isSweepRunning = false;

/**
 * Sweeps only users who currently have active or overdue loans in MongoDB.
 * Uses an overlap guard so simultaneous sweeps cannot run concurrently.
 */
const runNotificationSweep = async (referenceDate = new Date()) => {
  if (isSweepRunning) {
    return { skipped: true, processedUsers: 0, createdCount: 0 };
  }

  isSweepRunning = true;
  let processedUsers = 0;
  let totalCreated = 0;

  try {
    const activeUserIds = await Loan.distinct('user', {
      repaymentStatus: { $in: ['active', 'overdue'] },
    });

    for (const userId of activeUserIds) {
      const { createdCount } = await generateNotificationsForUser(userId, referenceDate);
      processedUsers += 1;
      totalCreated += createdCount;
    }

    return { skipped: false, processedUsers, createdCount: totalCreated };
  } finally {
    isSweepRunning = false;
  }
};

/**
 * Starts the singleton notification scheduler using node-cron (or a safe interval fallback).
 */
const startNotificationScheduler = () => {
  if (scheduledTask || fallbackInterval) {
    return;
  }

  const cronExpression = process.env.NOTIFICATION_CRON || '*/30 * * * *';
  const timezone = process.env.NOTIFICATION_TZ || 'Asia/Kolkata';

  // Run an initial non-blocking catch-up sweep shortly after server startup
  const startupTimer = setTimeout(() => {
    runNotificationSweep().catch((err) => {
      console.error(`Initial notification sweep error: ${err.message}`);
    });
  }, 3000);
  if (typeof startupTimer.unref === 'function') {
    startupTimer.unref();
  }

  if (cronLib && cronLib.validate(cronExpression)) {
    scheduledTask = cronLib.schedule(
      cronExpression,
      () => {
        runNotificationSweep().catch((err) => {
          console.error(`Scheduled notification sweep error: ${err.message}`);
        });
      },
      { timezone }
    );
    console.log(`Notification scheduler started with node-cron (${cronExpression}, tz: ${timezone})`);
  } else {
    fallbackInterval = setInterval(() => {
      runNotificationSweep().catch((err) => {
        console.error(`Fallback notification sweep error: ${err.message}`);
      });
    }, 30 * 60 * 1000);
    if (typeof fallbackInterval.unref === 'function') {
      fallbackInterval.unref();
    }
    console.log('Notification scheduler started using 30-minute interval fallback.');
  }
};

/**
 * Stops the active notification scheduler cleanly.
 */
const stopNotificationScheduler = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
  if (fallbackInterval) {
    clearInterval(fallbackInterval);
    fallbackInterval = null;
  }
};

module.exports = {
  runNotificationSweep,
  startNotificationScheduler,
  stopNotificationScheduler,
};
