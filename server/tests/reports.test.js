const path = require('path');
const dotenv = require('dotenv');
const ExcelJS = require('exceljs');
const request = require('supertest');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Repayment = require('../models/Repayment');
const ReportHistory = require('../models/ReportHistory');
const {
  sanitizeFileName,
  sanitizeSpreadsheetText,
} = require('../utils/reportSanitizer');

const binaryParser = (res, callback) => {
  res.setEncoding('binary');
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    callback(null, Buffer.from(data, 'binary'));
  });
};

describe('Report Sanitizer & Formula Injection Protection', () => {
  test('neutralizes formula-like strings to prevent spreadsheet formula injection', () => {
    expect(sanitizeSpreadsheetText('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(sanitizeSpreadsheetText('+cmd|calc')).toBe("'+cmd|calc");
    expect(sanitizeSpreadsheetText('-2+3')).toBe("'-2+3");
    expect(sanitizeSpreadsheetText('@SUM(1,2)')).toBe("'@SUM(1,2)");
    expect(sanitizeSpreadsheetText('Normal Lender')).toBe('Normal Lender');
  });

  test('produces safe download filenames without path traversal or quotes', () => {
    const safe = sanitizeFileName('../../bad"name/with spaces', 'PDF');
    expect(safe).toBe('bad-name-with-spaces.pdf');
    expect(safe).not.toContain('..');
    expect(safe).not.toContain('/');
  });
});

describe('PDF & Excel Reporting API Integration Tests', () => {
  const tag = Date.now();
  const userAEmail = `rep_pdf_a_${tag}@khatashield.test`;
  const userBEmail = `rep_pdf_b_${tag}@khatashield.test`;
  const password = 'Password123';

  let tokenA = '';
  let tokenB = '';
  let userAId = null;
  let userBId = null;
  let loanId = null;

  beforeAll(async () => {
    await connectDB();

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Report User A',
      email: userAEmail,
      password,
    });
    tokenA = regA.body.data.token;
    userAId = regA.body.data.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Report User B',
      email: userBEmail,
      password,
    });
    tokenB = regB.body.data.token;
    userBId = regB.body.data.user.id;

    // Include formula-like notes/lender name to test Excel injection neutralization end-to-end
    const loanRes = await request(app)
      .post('/api/loans')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        lenderName: '=HYPERLINK("http://evil.test","Financier")',
        principalAmount: 12000,
        interestInputType: 'rate',
        interestRate: 12,
        interestRatePeriod: 'annual',
        interestMethod: 'simple',
        loanDate: '2026-11-01',
        repaymentFrequency: 'monthly',
        loanDurationValue: 6,
        loanDurationUnit: 'months',
        additionalCharges: 200,
        termsClarity: 'clear',
      });
    loanId = loanRes.body.data.loan._id;

    await request(app)
      .post(`/api/loans/${loanId}/repayments`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        amount: 2200,
        paymentDate: '2026-12-01',
        paymentMethod: 'UPI',
        transactionReference: '+UTR12345',
        notes: '=1+1 formula note',
      });
  });

  afterAll(async () => {
    const userIds = [userAId, userBId].filter(Boolean);
    if (userIds.length > 0) {
      await ReportHistory.deleteMany({ user: { $in: userIds } });
      await Repayment.deleteMany({ user: { $in: userIds } });
      await Loan.deleteMany({ user: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }
    await disconnectDB();
  });

  test('rejects unauthorized requests with 401 across report endpoints', async () => {
    const endpoints = [
      `/api/reports/loans/${loanId}/pdf`,
      '/api/reports/repayments/pdf',
      '/api/reports/financial-health/pdf',
      '/api/reports/analytics/pdf',
      '/api/reports/complete/pdf',
      '/api/reports/complete/excel',
      '/api/reports/history',
    ];

    for (const url of endpoints) {
      const res = await request(app).get(url);
      expect(res.statusCode).toBe(401);
    }
  });

  test('rejects invalid loan IDs, invalid date ranges, and cross-user loan statements', async () => {
    const invalidLoan = await request(app)
      .get('/api/reports/loans/bad-id/pdf')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidLoan.statusCode).toBe(400);

    const invalidRange = await request(app)
      .get('/api/reports/analytics/pdf?range=invalid')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(invalidRange.statusCode).toBe(400);

    const crossUser = await request(app)
      .get(`/api/reports/loans/${loanId}/pdf`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossUser.statusCode).toBe(403);
  });

  test('generates valid PDF documents with proper headers and PDF magic bytes', async () => {
    const pdfEndpoints = [
      `/api/reports/loans/${loanId}/pdf`,
      '/api/reports/repayments/pdf',
      '/api/reports/financial-health/pdf',
      '/api/reports/analytics/pdf?range=all',
      '/api/reports/complete/pdf?range=all',
    ];

    for (const url of pdfEndpoints) {
      const res = await request(app)
        .get(url)
        .set('Authorization', `Bearer ${tokenA}`)
        .buffer(true)
        .parse(binaryParser);

      expect(res.statusCode).toBe(200);
      expect(res.headers['content-type']).toMatch(/application\/pdf/);
      expect(res.headers['content-disposition']).toMatch(/attachment; filename=".*\.pdf"/);
      expect(res.body.subarray(0, 4).toString('utf8')).toBe('%PDF');
    }
  });

  test('generates valid 4-sheet Excel workbook with real values and formula-injection protection', async () => {
    const res = await request(app)
      .get('/api/reports/complete/excel?range=all')
      .set('Authorization', `Bearer ${tokenA}`)
      .buffer(true)
      .parse(binaryParser);

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(
      /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/
    );
    expect(res.headers['content-disposition']).toMatch(/attachment; filename=".*\.xlsx"/);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(res.body);

    const sheetNames = workbook.worksheets.map((ws) => ws.name);
    expect(sheetNames).toEqual([
      'Loan Summary',
      'Repayment History',
      'Installment Schedule',
      'Financial Overview',
    ]);

    const loanSheet = workbook.getWorksheet('Loan Summary');
    expect(loanSheet.getRow(2).getCell(1).value).toBe(
      '\'=HYPERLINK("http://evil.test","Financier")'
    );
    expect(loanSheet.getRow(2).getCell(2).value).toBe(12000);
    expect(loanSheet.getRow(2).getCell(5).value).toBe(2200);

    const repaymentSheet = workbook.getWorksheet('Repayment History');
    expect(repaymentSheet.getRow(2).getCell(5).value).toBe("'+UTR12345");
    expect(repaymentSheet.getRow(2).getCell(6).value).toBe("'=1+1 formula note");
  });

  test('handles empty datasets cleanly for User B and isolates report history', async () => {
    const emptyExcel = await request(app)
      .get('/api/reports/complete/excel?range=all')
      .set('Authorization', `Bearer ${tokenB}`)
      .buffer(true)
      .parse(binaryParser);

    expect(emptyExcel.statusCode).toBe(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(emptyExcel.body);
    expect(workbook.getWorksheet('Financial Overview').getRow(2).getCell(2).value).toBe(0);

    const histA = await request(app)
      .get('/api/reports/history')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(histA.statusCode).toBe(200);
    expect(histA.body.data.history.length).toBeGreaterThanOrEqual(6);

    const histB = await request(app)
      .get('/api/reports/history')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(histB.statusCode).toBe(200);
    expect(histB.body.data.history).toHaveLength(1);
  });
});
