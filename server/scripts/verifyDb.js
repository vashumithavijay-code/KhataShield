const path = require('path');
const dotenv = require('dotenv');

// Load server/.env without printing any sensitive values
const envResult = dotenv.config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');

/**
 * Safe Phase 2 verification script:
 * 1. Confirms server/.env loaded and required keys exist (booleans only).
 * 2. Connects to MongoDB Atlas.
 * 3. Creates, retrieves, verifies password hash, and cleans up a temporary User and Loan.
 */
const runVerification = async () => {
  console.log('--- KhataShield Phase 2 Verification ---');
  console.log(`.env file parsed: ${!envResult.error}`);
  console.log(`MONGODB_URI present: ${Boolean(process.env.MONGODB_URI)}`);
  console.log(`JWT_SECRET present: ${Boolean(process.env.JWT_SECRET)}`);

  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('Missing required environment variables in server/.env.');
    process.exit(1);
  }

  let createdUserId = null;
  let createdLoanId = null;

  try {
    await connectDB();

    const uniqueSuffix = Date.now();
    const testUser = await User.create({
      name: 'Verification User',
      email: `verify_${uniqueSuffix}@khatashield.test`,
      password: 'VerifyPass123',
      businessOrOccupation: 'Kirana Shop',
    });
    createdUserId = testUser._id;

    const fetchedUser = await User.findById(createdUserId).select('+password');
    const passwordMatches = await fetchedUser.comparePassword('VerifyPass123');

    const testLoan = await Loan.create({
      user: createdUserId,
      lenderName: 'Sample Local Lender',
      principalAmount: 10000,
      interestInputType: 'rate',
      interestRate: 24,
      interestRatePeriod: 'annual',
      interestMethod: 'simple',
      loanDate: new Date(),
      repaymentFrequency: 'monthly',
      repaymentAmount: 1033,
      loanDurationValue: 12,
      loanDurationUnit: 'months',
      additionalCharges: 250,
      termsClarity: 'clear',
      description: 'Phase 2 persistence verification record',
      repaymentStatus: 'active',
    });
    createdLoanId = testLoan._id;

    const fetchedLoan = await Loan.findOne({
      _id: createdLoanId,
      user: createdUserId,
    });

    console.log(`User saved & retrieved: ${Boolean(fetchedUser)}`);
    console.log(`Password hashed & verified: ${passwordMatches && fetchedUser.password !== 'VerifyPass123'}`);
    console.log(`Loan saved & retrieved: ${Boolean(fetchedLoan)}`);
  } finally {
    if (createdLoanId) {
      await Loan.deleteOne({ _id: createdLoanId });
    }
    if (createdUserId) {
      await User.deleteOne({ _id: createdUserId });
    }
    await disconnectDB();
    console.log('Cleanup complete and database disconnected.');
  }
};

runVerification().catch((error) => {
  console.error(`Verification failed: ${error.name} - ${error.message}`);
  process.exit(1);
});
