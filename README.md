# Financial Report Builder

A lightweight browser app for preparing a financial report. Enter company results and the dashboard instantly summarizes profitability, liquidity, leverage, and cash runway.

## Features

- Live financial KPI cards for revenue, gross profit, net income, current ratio, debt-to-assets, and runway.
- Executive summary generated from the entered report details.
- Visual performance bars for revenue, gross profit, operating expenses, and net income.
- CSV export for sharing the report with stakeholders.
- Local browser storage so edits persist between sessions.

Enter the length of the reporting period in months to calculate cash runway from monthly operating expenses. Existing saved reports without a period length use the previous three-month default.

## Run locally

```bash
npm start
```

Then open http://127.0.0.1:4173 in your browser.

## Validate

```bash
npm test
npm run check
```
