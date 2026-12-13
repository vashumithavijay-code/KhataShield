const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const {
  validateRegisterInput,
  validateLoginInput,
} = require('../validators/authValidator');

/**
 * Formats safe user fields returned in API responses.
 */
const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  businessOrOccupation: user.businessOrOccupation || '',
  monthlyIncome: user.monthlyIncome ?? null,
  monthlyExpenses: user.monthlyExpenses ?? null,
  savingsGoal: user.savingsGoal ?? null,
  extraDebtBudget: user.extraDebtBudget ?? 0,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/register
 * Registers a new user, hashes their password via the User model, and returns a JWT.
 */
const registerUser = async (req, res, next) => {
  try {
    const { isValid, errors } = validateRegisterInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;
    const businessOrOccupation =
      typeof req.body.businessOrOccupation === 'string'
        ? req.body.businessOrOccupation.trim()
        : '';

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      businessOrOccupation,
    });

    const token = generateToken(user._id.toString());

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: {
        user: formatUserResponse(user),
        token,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates a user by email and password and returns a JWT.
 */
const loginUser = async (req, res, next) => {
  try {
    const { isValid, errors } = validateLoginInput(req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id.toString());

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        user: formatUserResponse(user),
        token,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      user: formatUserResponse(req.user),
    },
  });
};

/**
 * POST /api/auth/logout
 * Stateless JWT logout acknowledgement; clients remove the stored token.
 */
const logoutUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  logoutUser,
};
