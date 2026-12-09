import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCsv, calculateReport, getReportHealth } from '../src/finance.js';

test('calculates core report totals and ratios', () => {
  const report = calculateReport({
    revenue: 1000,
    costOfGoods: 300,
    operatingExpenses: 250,
    cash: 500,
    currentAssets: 800,
    currentLiabilities: 400,
    totalAssets: 2000,
    totalLiabilities: 900,
  });

  assert.equal(report.grossProfit, 700);
  assert.equal(report.netIncome, 450);
  assert.equal(report.equity, 1100);
  assert.equal(report.currentRatio, 2);
  assert.equal(report.profitMargin, 0.45);
  assert.equal(report.debtToAssets, 0.45);
});

test('assigns attention health to weak reports', () => {
  const health = getReportHealth({
    revenue: 100,
    costOfGoods: 120,
    operatingExpenses: 90,
    cash: 10,
    currentAssets: 50,
    currentLiabilities: 100,
    totalAssets: 100,
    totalLiabilities: 90,
  });

  assert.equal(health.label, 'Attention');
});

test('exports report data as escaped csv', () => {
  const csv = buildCsv({ companyName: 'A "Quoted" Co', period: 'Q1' });

  assert.match(csv, /"A ""Quoted"" Co"/);
  assert.match(csv, /"Net Income"/);
});

test('calculates cash runway from monthly, quarterly, and annual expenses', () => {
  for (const periodMonths of [1, 3, 12]) {
    assert.equal(calculateReport({ cash: 600, operatingExpenses: 100 * periodMonths, periodMonths }).runwayMonths, 6);
  }
  assert.equal(calculateReport({ cash: 740000, operatingExpenses: 970000, periodMonths: 12 }).runwayMonths.toFixed(2), '9.15');
  assert.equal(calculateReport({ cash: 600, operatingExpenses: 300 }).runwayMonths, 6);
  assert.equal(calculateReport({ periodMonths: '' }).runwayMonths, null);
  assert.equal(calculateReport({ operatingExpenses: 0 }).runwayMonths, null);
});

test('handles undefined ratios without treating missing balances as favorable', () => {
  const report = { currentAssets: 100, currentLiabilities: 0, totalAssets: 100, totalLiabilities: 10 };
  assert.equal(calculateReport(report).currentRatio, null);
  assert.equal(getReportHealth(report).label, 'Healthy');
  assert.equal(getReportHealth({ ...report, currentLiabilities: '' }).label, 'Watch');
  assert.equal(getReportHealth({ ...report, totalAssets: 0 }).label, 'Watch');
  assert.match(buildCsv({ ...report, totalAssets: 0 }), /"Current Ratio","N\/A"/);
  assert.match(buildCsv({ ...report, totalAssets: 0 }), /"Debt to Assets","N\/A"/);
});

test('exports formula-like labels as text while keeping negative figures numeric', () => {
  const csv = buildCsv({ companyName: ' =1+1', period: '@Period', revenue: 10, costOfGoods: 11 });
  assert.ok(csv.includes(`"Company","' =1+1"`));
  assert.ok(csv.includes(`"Period","'@Period"`));
  assert.ok(csv.includes('"Gross Profit","-1"'));
});
