import {
  buildCsv,
  calculateReport,
  defaultReport,
  formatCurrency,
  formatPercent,
  formatRatio,
  getReportHealth,
} from './finance.js';

const storageKey = 'financial-report-app:data';
const form = document.querySelector('#report-form');
const resetButton = document.querySelector('#reset-report');
const sampleButton = document.querySelector('#load-sample');
const exportButton = document.querySelector('#export-csv');
const reportTitle = document.querySelector('#report-title');
const healthBadge = document.querySelector('#health-badge');
const healthMessage = document.querySelector('#health-message');
const metricGrid = document.querySelector('#metric-grid');
const reportBody = document.querySelector('#report-body');
const chartBars = document.querySelector('#chart-bars');
const snapshotDate = document.querySelector('#snapshot-date');

function getFormData() {
  return Object.fromEntries(new FormData(form).entries());
}

function loadSavedReport() {
  try {
    const savedReport = JSON.parse(localStorage.getItem(storageKey));
    return savedReport ? { ...defaultReport, ...savedReport } : defaultReport;
  } catch {
    return defaultReport;
  }
}

function saveReport(report) {
  localStorage.setItem(storageKey, JSON.stringify(report));
}

function populateForm(report) {
  Object.entries(report).forEach(([key, value]) => {
    const field = form.elements.namedItem(key);
    if (field) {
      field.value = value;
    }
  });
}

function createMetric(label, value, hint, tone = 'neutral') {
  const article = document.createElement('article');
  article.className = `metric-card metric-card--${tone}`;
  article.innerHTML = `
    <span>${label}</span>
    <strong>${value}</strong>
    <small>${hint}</small>
  `;
  return article;
}

function updateChart(report) {
  const values = [
    ['Revenue', report.revenue, 'var(--blue)'],
    ['Gross profit', report.grossProfit, 'var(--green)'],
    ['Operating expenses', report.operatingExpenses, 'var(--orange)'],
    ['Net income', report.netIncome, report.netIncome >= 0 ? 'var(--purple)' : 'var(--red)'],
  ];
  const largest = Math.max(...values.map(([, value]) => Math.abs(value)), 1);

  chartBars.innerHTML = '';
  values.forEach(([label, value, color]) => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `
      <span>${label}</span>
      <div class="bar-track" aria-hidden="true">
        <div class="bar-fill" style="width: ${(Math.abs(value) / largest) * 100}%; background: ${color}"></div>
      </div>
      <strong>${formatCurrency(value)}</strong>
    `;
    chartBars.append(row);
  });
}

function renderReport() {
  const formData = getFormData();
  const report = calculateReport(formData);
  const health = getReportHealth(formData);
  const generatedAt = new Date().toLocaleString([], {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  saveReport(formData);
  reportTitle.textContent = `${report.companyName} · ${report.period}`;
  snapshotDate.textContent = `Prepared by ${report.preparedBy || 'Finance Team'} · ${generatedAt}`;
  healthBadge.textContent = health.label;
  healthBadge.dataset.tone = health.tone;
  healthMessage.textContent = health.message;

  metricGrid.innerHTML = '';
  metricGrid.append(
    createMetric('Revenue', formatCurrency(report.revenue), 'Top-line sales for the period', 'positive'),
    createMetric('Gross profit', formatCurrency(report.grossProfit), `${formatPercent(report.grossMargin)} gross margin`, 'positive'),
    createMetric('Net income', formatCurrency(report.netIncome), `${formatPercent(report.profitMargin)} profit margin`, report.netIncome >= 0 ? 'positive' : 'danger'),
    createMetric('Current ratio', formatRatio(report.currentRatio), 'Current assets / current liabilities', report.currentRatio >= 1.5 ? 'positive' : 'warning'),
    createMetric('Debt to assets', formatPercent(report.debtToAssets), 'Lower indicates less leverage', report.debtToAssets !== null && report.debtToAssets <= 0.6 ? 'positive' : 'warning'),
    createMetric('Cash runway', report.runwayMonths === null ? 'N/A' : `${formatRatio(report.runwayMonths)} mo`, 'Cash divided by monthly operating expense', report.runwayMonths >= 6 ? 'positive' : 'warning'),
  );

  reportBody.innerHTML = `
    <p></p>
    <ul>
      <li><strong>Profitability:</strong> ${report.netIncome >= 0 ? 'Positive' : 'Negative'} net income of ${formatCurrency(report.netIncome)}.</li>
      <li><strong>Liquidity:</strong> Current ratio is ${formatRatio(report.currentRatio)}, based on ${formatCurrency(report.currentAssets)} in current assets and ${formatCurrency(report.currentLiabilities)} in current liabilities.</li>
      <li><strong>Balance sheet:</strong> Estimated equity is ${formatCurrency(report.equity)} after ${formatCurrency(report.totalLiabilities)} in liabilities.</li>
    </ul>
  `;

  reportBody.querySelector('p').textContent = report.notes || 'No management notes were provided.';
  updateChart(report);
}

function downloadCsv() {
  const csv = buildCsv(getFormData());
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${form.companyName.value || 'financial'}-${form.period.value || 'report'}.csv`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') + '.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}

form.addEventListener('input', renderReport);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  renderReport();
});

resetButton.addEventListener('click', () => {
  localStorage.removeItem(storageKey);
  populateForm(defaultReport);
  renderReport();
});

sampleButton.addEventListener('click', () => {
  populateForm({
    ...defaultReport,
    companyName: 'Northstar Retail Group',
    period: 'FY 2025',
    periodMonths: 12,
    revenue: 3650000,
    costOfGoods: 1840000,
    operatingExpenses: 970000,
    cash: 740000,
    currentAssets: 1250000,
    currentLiabilities: 520000,
    totalAssets: 4280000,
    totalLiabilities: 1660000,
    notes: 'New store openings increased revenue. Inventory controls improved gross margin, while hiring for regional managers increased operating expenses.',
  });
  renderReport();
});

exportButton.addEventListener('click', downloadCsv);

populateForm(loadSavedReport());
renderReport();
