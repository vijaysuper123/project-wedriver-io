# Retirement Calculator Business Validation Suite

This project validates the Retirement Calculator flow at https://www.securian.com/insights-tools/retirement-calculator.html using WebdriverIO, TypeScript, Jasmine, and the Page Object Model.

## Business Value
- Confirms that the core retirement planning journey is working as expected.
- Produces an Allure HTML report that is suitable for business review.
- Provides pass/fail evidence with screenshots attached to each scenario.

## Validated Scenarios
- Required field validation appears when mandatory inputs are missing.
- Social Security override fields show and hide correctly based on user selection.
- Retirement results are calculated successfully when all inputs are completed.
- Updated default values are applied correctly and reflected in the results.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Run tests
```bash
npm test
```

### 3. Generate and open report
```bash
npm run report:quick
```

### 4. Run everything in one command (test + report)
```bash
npm run business:report
```

## Report Commands
- `npm run report:generate` generates Allure report files from `allure-results`.
- `npm run report:open` opens the generated Allure report in browser.
- `npm run report:quick` generates and opens report using existing test results.
- `npm run report` runs tests, generates report, then opens report.

## Project Structure
- `test/pageobjects/` page object classes and reusable UI actions.
- `test/specs/` acceptance test specifications.
- `wdio.conf.js` WebdriverIO runner and reporter configuration.
- `allure-results/` raw test result data.
- `allure-report/` generated HTML report output.

## Prerequisites
- Node.js 18+
- Google Chrome installed

## Share With Business
1. Run `npm run business:report`.
2. Open the Allure dashboard and review the scenario screenshots and outcome summary.
3. Share key outcomes from the `Overview`, `Suites`, and `Timeline` tabs.

## Notes
- If the application UI changes, selectors in page objects may need updates.
- If `allure-report/` is stale, regenerate with `npm run report:generate`.
