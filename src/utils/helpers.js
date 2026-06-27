/**
 * Utility helpers for Proempresa Banking System
 */

/**
 * Calculate monthly payment using French method (constant installment)
 * @param {number} principal - Loan principal amount
 * @param {number} annualRate - Annual interest rate (TEA) as decimal e.g. 0.25 for 25%
 * @param {number} months - Number of installments
 * @returns {object} - Payment details
 */
const calculateFrenchPayment = (principal, annualRate, months) => {
  const monthlyRate = annualRate / 12;

  if (monthlyRate === 0) {
    const payment = principal / months;
    return {
      monthlyPayment: Math.round(payment * 100) / 100,
      totalPayment: Math.round(payment * months * 100) / 100,
      totalInterest: 0,
    };
  }

  const payment =
    (principal * (monthlyRate * Math.pow(1 + monthlyRate, months))) /
    (Math.pow(1 + monthlyRate, months) - 1);

  const totalPayment = payment * months;
  const totalInterest = totalPayment - principal;

  return {
    monthlyPayment: Math.round(payment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
  };
};

/**
 * Generate full amortization schedule (French method)
 * @param {number} principal
 * @param {number} annualRate - TEA as decimal
 * @param {number} months
 * @param {Date} startDate - First payment date
 * @param {number} insuranceRate - Monthly insurance rate as decimal
 * @returns {Array} - Array of installments
 */
const generateAmortizationSchedule = (principal, annualRate, months, startDate, insuranceRate = 0) => {
  const monthlyRate = annualRate / 12;
  const { monthlyPayment } = calculateFrenchPayment(principal, annualRate, months);
  const schedule = [];
  let balance = principal;

  for (let i = 1; i <= months; i++) {
    const interestAmount = balance * monthlyRate;
    const capitalAmount = monthlyPayment - interestAmount;
    const insurance = principal * insuranceRate;
    const totalInstallment = monthlyPayment + insurance;

    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i);

    balance = balance - capitalAmount;
    if (Math.abs(balance) < 0.01) balance = 0;

    schedule.push({
      numero_cuota: i,
      fecha_vencimiento: dueDate.toISOString().split('T')[0],
      capital: Math.round(capitalAmount * 100) / 100,
      interes: Math.round(interestAmount * 100) / 100,
      seguro: Math.round(insurance * 100) / 100,
      cuota_total: Math.round(totalInstallment * 100) / 100,
      saldo_pendiente: Math.round(balance * 100) / 100,
      estado: 'PENDIENTE',
    });
  }

  return schedule;
};

/**
 * Calculate Debt Service Ratio (RDS)
 * @param {number} monthlyIncome - Net monthly income
 * @param {number} totalMonthlyObligations - Sum of all monthly loan payments
 * @returns {object} - RDS value and classification
 */
const calculateRDS = (monthlyIncome, totalMonthlyObligations) => {
  if (monthlyIncome <= 0) throw new Error('El ingreso mensual debe ser mayor a cero');
  const rds = (totalMonthlyObligations / monthlyIncome) * 100;
  let classification;
  let color;

  if (rds < 30) {
    classification = 'Verde';
    color = '#4CAF50';
  } else if (rds <= 50) {
    classification = 'Amarillo';
    color = '#FF9800';
  } else {
    classification = 'Rojo';
    color = '#F44336';
  }

  return { rds: Math.round(rds * 100) / 100, classification, color };
};

/**
 * Calculate credit scoring
 * @param {object} data - Scoring variables
 * @returns {object} - Score and classification
 */
const calculateCreditScore = ({ monthlyIncome, employmentMonths, creditHistory, debtIndex }) => {
  // Income score (30%) - normalized to 0-100 based on income brackets
  const incomeScore = Math.min((monthlyIncome / 15000) * 100, 100) * 0.30;

  // Employment seniority (25%) - max 100 pts at 60+ months
  const employmentScore = Math.min((employmentMonths / 60) * 100, 100) * 0.25;

  // Credit history (30%) - 0=bad, 50=neutral, 100=excellent
  const historyScore = Math.max(0, Math.min(creditHistory, 100)) * 0.30;

  // Debt index (15%) - inverse: lower debt = higher score
  const debtScore = Math.max(0, 100 - debtIndex) * 0.15;

  const totalScore = Math.round(incomeScore + employmentScore + historyScore + debtScore);

  let classification;
  if (totalScore < 40) classification = 'BAJO';
  else if (totalScore <= 69) classification = 'MEDIO';
  else classification = 'ALTO';

  return {
    score: totalScore,
    classification,
    breakdown: {
      ingreso: Math.round(incomeScore),
      antiguedad: Math.round(employmentScore),
      historial: Math.round(historyScore),
      endeudamiento: Math.round(debtScore),
    },
  };
};

/**
 * Determine approval route based on loan amount
 * @param {number} amount
 * @returns {string} - Required approver role
 */
const getApprovalRoute = (amount) => {
  if (amount <= 10000) return 'ASESOR';
  if (amount <= 30000) return 'JEFE_REGIONAL';
  if (amount <= 80000) return 'RIESGOS';
  return 'COMITE';
};

/**
 * Determine delinquency band by days overdue
 * @param {number} daysOverdue
 * @returns {string}
 */
const getDelinquencyBand = (daysOverdue) => {
  if (daysOverdue <= 0) return 'Normal';
  if (daysOverdue <= 30) return 'Preventiva';
  if (daysOverdue <= 60) return 'Temprana';
  if (daysOverdue <= 120) return 'Tardia';
  if (daysOverdue <= 179) return 'Judicial';
  return 'Castigo';
};

/**
 * Generate a unique 13-digit account number
 * @param {string} prefix - e.g. "PE"
 * @returns {string}
 */
const generateAccountNumber = () => {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0');
  return `${timestamp}${random}`.slice(0, 13);
};

/**
 * Validate Peruvian DNI (8 digits)
 * @param {string} dni
 * @returns {boolean}
 */
const isValidDNI = (dni) => /^\d{8}$/.test(dni);

/**
 * Calculate age from birthdate
 * @param {Date|string} birthdate
 * @returns {number}
 */
const calculateAge = (birthdate) => {
  const today = new Date();
  const birth = new Date(birthdate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

/**
 * Paginate query results
 * @param {number} page
 * @param {number} limit
 * @returns {object} - skip and take for Prisma
 */
const getPagination = (page = 1, limit = 20) => {
  const take = Math.min(parseInt(limit) || 20, 100);
  const skip = ((parseInt(page) || 1) - 1) * take;
  return { skip, take };
};

/**
 * Build pagination metadata
 */
const buildPaginationMeta = (total, page, limit) => ({
  total,
  page: parseInt(page),
  limit: parseInt(limit),
  totalPages: Math.ceil(total / limit),
});

module.exports = {
  calculateFrenchPayment,
  generateAmortizationSchedule,
  calculateRDS,
  calculateCreditScore,
  getApprovalRoute,
  getDelinquencyBand,
  generateAccountNumber,
  isValidDNI,
  calculateAge,
  getPagination,
  buildPaginationMeta,
};
