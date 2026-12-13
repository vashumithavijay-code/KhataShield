const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const Notification = require('../models/Notification');
const { validateLoanInput } = require('../validators/loanValidator');
const { calculateLoanMetrics } = require('../services/loanCalculatorService');
const { assessLoanRisk } = require('../services/riskAssessmentService');
const { buildRepaymentScheduleAndSummary } = require('../services/repaymentService');
const { generateNotificationsForUser } = require('../services/notificationService');

const ALLOWED_LOAN_FIELDS = [
  'lenderName',
  'principalAmount',
  'interestInputType',
  'interestRate',
  'interestRatePeriod',
  'interestAmount',
  'interestMethod',
  'loanDate',
  'repaymentFrequency',
  'repaymentAmount',
  'loanDurationValue',
  'loanDurationUnit',
  'additionalCharges',
  'termsClarity',
  'description',
  'repaymentStatus',
];

/**
 * Picks only whitelisted loan fields from the request body to prevent mass assignment.
 */
const pickLoanPayload = (body) => {
  const payload = {};
  ALLOWED_LOAN_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      payload[field] =
        typeof body[field] === 'string' ? body[field].trim() : body[field];
    }
  });
  return payload;
};

/**
 * Attaches live calculation, risk assessment, and repayment summary metrics to a loan document.
 */
const enrichLoanWithAnalysis = (loanDoc, repayments = []) => {
  const loan = loanDoc.toObject ? loanDoc.toObject() : loanDoc;
  const { calculation, repaymentSummary, scheduleSummary } =
    buildRepaymentScheduleAndSummary(loan, repayments);
  const riskAssessment = assessLoanRisk(loan, calculation);

  return {
    ...loan,
    calculation,
    riskAssessment,
    repaymentSummary,
    scheduleSummary,
  };
};

/**
 * POST /api/loans
 * Creates a new loan belonging strictly to the authenticated user.
 */
const createLoan = async (req, res, next) => {
  try {
    const { isValid, errors } = validateLoanInput(req.body, false);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const loanPayload = pickLoanPayload(req.body);
    loanPayload.user = req.user._id;

    const loan = await Loan.create(loanPayload);

    // Generate smart loan/schedule notifications safely without blocking loan creation
    await generateNotificationsForUser(req.user._id).catch(() => {});

    return res.status(201).json({
      success: true,
      message: 'Loan recorded successfully.',
      data: {
        loan: enrichLoanWithAnalysis(loan),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/loans
 * Retrieves loans belonging to the authenticated user with search, filters, sorting, and pagination.
 */
const getLoans = async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      frequency = '',
      method = '',
      riskCategory = '',
      sortBy = 'createdAt',
      order = 'desc',
      page = '1',
      limit = '20',
    } = req.query;

    const ALLOWED_STATUSES = new Set(['active', 'completed', 'overdue', 'defaulted']);
    const ALLOWED_FREQUENCIES = new Set(['daily', 'weekly', 'monthly', 'lump_sum']);
    const ALLOWED_METHODS = new Set(['simple', 'compound', 'flat_amount']);

    const query = { user: req.user._id };

    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(
        search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      query.$or = [{ lenderName: regex }, { description: regex }];
    }

    if (typeof status === 'string' && status) {
      if (!ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status filter.' });
      }
      query.repaymentStatus = status;
    }

    if (typeof frequency === 'string' && frequency) {
      if (!ALLOWED_FREQUENCIES.has(frequency)) {
        return res.status(400).json({ success: false, message: 'Invalid frequency filter.' });
      }
      query.repaymentFrequency = frequency;
    }

    if (typeof method === 'string' && method) {
      if (!ALLOWED_METHODS.has(method)) {
        return res.status(400).json({ success: false, message: 'Invalid interest method filter.' });
      }
      query.interestMethod = method;
    }

    const rawLoans = await Loan.find(query).sort({ createdAt: -1 });
    const loanIds = rawLoans.map((l) => l._id);
    const allRepayments =
      loanIds.length > 0
        ? await Repayment.find({
            loan: { $in: loanIds },
            user: req.user._id,
          }).sort({ paymentDate: 1, createdAt: 1 })
        : [];

    const repaymentsByLoan = new Map();
    allRepayments.forEach((rep) => {
      const key = rep.loan.toString();
      const list = repaymentsByLoan.get(key) || [];
      list.push(rep);
      repaymentsByLoan.set(key, list);
    });

    let enrichedLoans = rawLoans.map((loanDoc) =>
      enrichLoanWithAnalysis(loanDoc, repaymentsByLoan.get(loanDoc._id.toString()) || [])
    );

    // Filter by computed risk category if requested
    if (riskCategory) {
      enrichedLoans = enrichedLoans.filter(
        (item) =>
          item.riskAssessment.riskCategory.toLowerCase() === riskCategory.toLowerCase()
      );
    }

    // Sort results
    const sortDirection = order === 'asc' ? 1 : -1;
    enrichedLoans.sort((a, b) => {
      switch (sortBy) {
        case 'principalAmount':
          return (a.principalAmount - b.principalAmount) * sortDirection;
        case 'loanDate':
          return (new Date(a.loanDate) - new Date(b.loanDate)) * sortDirection;
        case 'riskScore':
          return (a.riskAssessment.riskScore - b.riskAssessment.riskScore) * sortDirection;
        case 'totalRepayment':
          return (a.calculation.totalRepayment - b.calculation.totalRepayment) * sortDirection;
        case 'createdAt':
        default:
          return (new Date(a.createdAt) - new Date(b.createdAt)) * sortDirection;
      }
    });

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const total = enrichedLoans.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedLoans = enrichedLoans.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      success: true,
      data: {
        loans: paginatedLoans,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Finds a loan by ID and verifies it belongs to the authenticated user.
 */
const findOwnedLoanOrFail = async (loanId, userId, res) => {
  const loan = await Loan.findById(loanId);

  if (!loan) {
    res.status(404).json({
      success: false,
      message: 'Loan not found.',
    });
    return null;
  }

  if (loan.user.toString() !== userId.toString()) {
    res.status(403).json({
      success: false,
      message: 'You are not authorized to access or modify this loan.',
    });
    return null;
  }

  return loan;
};

/**
 * GET /api/loans/:id
 * Retrieves a single loan owned by the authenticated user.
 */
const getLoanById = async (req, res, next) => {
  try {
    const loan = await findOwnedLoanOrFail(req.params.id, req.user._id, res);
    if (!loan) return undefined;

    const repayments = await Repayment.find({
      loan: loan._id,
      user: req.user._id,
    }).sort({ paymentDate: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      data: {
        loan: enrichLoanWithAnalysis(loan, repayments),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/loans/:id
 * Updates a loan owned by the authenticated user.
 */
const updateLoan = async (req, res, next) => {
  try {
    const loan = await findOwnedLoanOrFail(req.params.id, req.user._id, res);
    if (!loan) return undefined;

    const { isValid, errors } = validateLoanInput(req.body, true);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors,
      });
    }

    const updates = pickLoanPayload(req.body);
    Object.assign(loan, updates);
    await loan.save();

    const repayments = await Repayment.find({
      loan: loan._id,
      user: req.user._id,
    }).sort({ paymentDate: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      message: 'Loan updated successfully.',
      data: {
        loan: enrichLoanWithAnalysis(loan, repayments),
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/loans/:id
 * Deletes a loan owned by the authenticated user.
 */
const deleteLoan = async (req, res, next) => {
  try {
    const loan = await findOwnedLoanOrFail(req.params.id, req.user._id, res);
    if (!loan) return undefined;

    await Notification.deleteMany({ loan: loan._id, user: req.user._id });
    await Repayment.deleteMany({ loan: loan._id, user: req.user._id });
    await Loan.deleteOne({ _id: loan._id, user: req.user._id });

    return res.status(200).json({
      success: true,
      message: 'Loan deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createLoan,
  getLoans,
  getLoanById,
  updateLoan,
  deleteLoan,
  enrichLoanWithAnalysis,
  findOwnedLoanOrFail,
};
