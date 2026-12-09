const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 1,
});

export const defaultReport = {
  companyName: 'Acme Growth Partners',
  period: 'Q2 2026',
  periodMonths: 3,
  preparedBy: 'Finance Team',
  revenue: 1280000,
  costOfGoods: 465000,
  operatingExpenses: 372000,
  cash: 315000,
  currentAssets: 690000,
  currentLiabilities: 275000,
  totalAssets: 1420000,
  totalLiabilities: 640000,
  notes:
    'Revenue growth was supported by stronger renewals and a larger enterprise pipeline. Operating expenses remain controlled while cash reserves increased.',
};

export function toNumber(value) {
  const number = Number.parseFloat(String(value).replace(/[^0-9.-]/g, ''));
  return Number.isFinite(number) ? number : 0;
}

export function calculateReport(rawReport) {
  const report = {
    ...defaultReport,
    ...rawReport,
  };

  const revenue = toNumber(report.revenue);
  const costOfGoods = toNumber(report.costOfGoods);
  const operatingExpenses = toNumber(report.operatingExpenses);
  const cash = toNumber(report.cash);
  const currentAssets = toNumber(report.currentAssets);
  const currentLiabilities = toNumber(report.currentLiabilities);
  const totalAssets = toNumber(report.totalAssets);
  const totalLiabilities = toNumber(report.totalLiabilities);

  const grossProfit = revenue - costOfGoods;
  const netIncome = grossProfit - operatingExpenses;
  const equity = totalAssets - totalLiabilities;
  const currentRatio = currentLiabilities > 0 ? currentAssets / currentLiabilities : null;
  const profitMargin = revenue === 0 ? 0 : netIncome / revenue;
  const grossMargin = revenue === 0 ? 0 : grossProfit / revenue;
  const periodMonths = Number(report.periodMonths);
  const debtToAssets = totalAssets > 0 ? totalLiabilities / totalAssets : null;
  const runwayMonths = Number.isInteger(periodMonths) && periodMonths > 0 && operatingExpenses > 0
    ? cash / (operatingExpenses / periodMonths)
    : null;

  return {
    ...report,
    revenue,
    costOfGoods,
    operatingExpenses,
    cash,
    currentAssets,
    currentLiabilities,
    totalAssets,
    totalLiabilities,
    grossProfit,
    netIncome,
    equity,
    currentRatio,
    profitMargin,
    grossMargin,
    debtToAssets,
    runwayMonths,
  };
}

export function formatCurrency(value) {
  return currencyFormatter.format(toNumber(value));
}

export function formatPercent(value) {
  return value === null ? 'N/A' : percentFormatter.format(toNumber(value));
}

export function formatRatio(value) {
  return value === null ? 'N/A' : toNumber(value).toFixed(2);
}

export function getReportHealth(report) {
  const calculated = calculateReport(report);
  const score = [
    calculated.netIncome > 0,
    calculated.currentRatio >= 1.5 || (
      calculated.currentLiabilities === 0 && calculated.currentAssets > 0
      && String(report.currentLiabilities ?? defaultReport.currentLiabilities).trim() !== ''
    ),
    calculated.debtToAssets !== null && calculated.debtToAssets <= 0.6,
    calculated.runwayMonths >= 6,
  ].filter(Boolean).length;

  if (score >= 3) {
    return {
      label: 'Healthy',
      tone: 'positive',
      message: 'The report meets at least three of the four financial health criteria.',
    };
  }

  if (score === 2) {
    return {
      label: 'Watch',
      tone: 'warning',
      message: 'The report shows mixed signals. Monitor expenses, liquidity, and debt levels closely.',
    };
  }

  return {
    label: 'Attention',
    tone: 'danger',
    message: 'The company may need immediate action to improve liquidity, profitability, or leverage.',
  };
}

function spreadsheetText(value) {
  const text = String(value);
  return /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(text) ? "'" + text : text;
}

export function buildCsv(report) {
  const calculated = calculateReport(report);
  const rows = [
    ['Metric', 'Value'],
    ['Company', spreadsheetText(calculated.companyName)],
    ['Period', spreadsheetText(calculated.period)],
    ['Revenue', calculated.revenue],
    ['Cost of Goods', calculated.costOfGoods],
    ['Gross Profit', calculated.grossProfit],
    ['Operating Expenses', calculated.operatingExpenses],
    ['Net Income', calculated.netIncome],
    ['Cash', calculated.cash],
    ['Current Ratio', formatRatio(calculated.currentRatio)],
    ['Gross Margin', calculated.grossMargin.toFixed(3)],
    ['Profit Margin', calculated.profitMargin.toFixed(3)],
    ['Debt to Assets', calculated.debtToAssets?.toFixed(3) ?? 'N/A'],
    ['Equity', calculated.equity],
  ];

  return rows
    .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
    .join('\n');
}
