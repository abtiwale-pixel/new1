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
