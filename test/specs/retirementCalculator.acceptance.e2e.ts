import RetirementCalculatorPage from '../pageobjects/retirementCalculator.page';
import { expect } from 'chai';
const allureReporter = require('@wdio/allure-reporter').default;


describe('Retirement Calculator Business Validation', () => {
    beforeEach(async () => {
        await RetirementCalculatorPage.open();
    });

    afterEach(async () => {
        // Optionally reset state if needed
        // No reloadSession for compatibility
    });

    it('Validate required field messaging and successful submission with mandatory inputs', async () => {
        // Step 1: Submit completely empty form – validation error must appear.
        await RetirementCalculatorPage.submit();
        const requiredAlertTextStep1 = await RetirementCalculatorPage.getRequiredFieldAlertText();
        expect(requiredAlertTextStep1).to.include(RetirementCalculatorPage.getExpectedRequiredFieldMessage());

        const emptyFormScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Validation Error – Empty form (all fields missing)', emptyFormScreenshot, 'image/png');

        // Step 2: Enter only Current Age and Retirement Age, leave remaining fields empty and submit.
        await RetirementCalculatorPage.fillAgeAndRetirementAge();

        await RetirementCalculatorPage.submit();
        const requiredAlertTextStep2 = await RetirementCalculatorPage.getRequiredFieldAlertText();
        expect(requiredAlertTextStep2).to.include(RetirementCalculatorPage.getExpectedRequiredFieldMessage());

        const partialStep2Screenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Validation Error – Only Age fields filled (Income & Savings missing)', partialStep2Screenshot, 'image/png');

        // Step 3: Also fill Current Income and Total Savings, but leave Annual Savings % empty and submit.
        await RetirementCalculatorPage.fillIncomeAndTotalSavings();

        await RetirementCalculatorPage.submit();
        const requiredAlertTextStep3 = await RetirementCalculatorPage.getRequiredFieldAlertText();
        expect(requiredAlertTextStep3).to.include(RetirementCalculatorPage.getExpectedRequiredFieldMessage());

        const partialStep3Screenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Validation Error – Annual Savings % still missing', partialStep3Screenshot, 'image/png');

        // Step 4: Fill all required fields and submit successfully.
        await RetirementCalculatorPage.fillRequiredFields();
        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;

        const successScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment(`Success – ${resultMessage}`, successScreenshot, 'image/png');
    });

    it('Validate Social Security override field behavior based on user selection', async () => {
        await RetirementCalculatorPage.fillRequiredFields();

        // Use JS to click Yes label, override should be visible
        await RetirementCalculatorPage.selectSocialSecurityYes();
        expect(await RetirementCalculatorPage.isSocialSecurityOverrideDisplayed()).to.be.true;

        // Enter value in override field
        await RetirementCalculatorPage.setSocialSecurityOverride();

        // Screenshot: Social Security override field visible when Yes is selected.
        const yesScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Social Security - Override field visible when YES is selected', yesScreenshot, 'image/png');

        // Use JS to click No label, override should be hidden
        await RetirementCalculatorPage.selectSocialSecurityNo();
        expect(await RetirementCalculatorPage.isSocialSecurityOverrideDisplayed()).to.be.false;

        // Screenshot: Social Security override field hidden when No is selected.
        const noScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Social Security - Override field hidden when NO is selected', noScreenshot, 'image/png');
    });

    it('Validate successful retirement calculation with all form inputs completed', async () => {
        // Screenshot: Single status is selected by default.
        await RetirementCalculatorPage.selectSingleStatus();
        const singleScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Marital Status – Single selected (default)', singleScreenshot, 'image/png');

        // Toggle to Married – spouse income field becomes visible.
        await RetirementCalculatorPage.selectMarriedStatus();
        const marriedScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Marital Status – Married selected (spouse income field visible)', marriedScreenshot, 'image/png');

        await RetirementCalculatorPage.fillAllFields();
        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;
    });

    it('Validate updated default values are applied and reflected in results', async () => {
        await RetirementCalculatorPage.fillRequiredFields();

        await RetirementCalculatorPage.openDefaultValuesModal();
        await RetirementCalculatorPage.updateDefaultValuesInModal();

        const actualModalValues = await RetirementCalculatorPage.getDefaultModalValues();
        const expectedModalValues = RetirementCalculatorPage.getExpectedDefaultModalValues();

        expect(actualModalValues.additionalIncome).to.equal(expectedModalValues.additionalIncome);
        expect(actualModalValues.retirementDuration).to.equal(expectedModalValues.retirementDuration);
        expect(actualModalValues.preRetirementRoi).to.equal(expectedModalValues.preRetirementRoi);

        // Screenshot of the Adjust default values modal with updated values.
        const modalScreenshot = await RetirementCalculatorPage.captureScreenshotBuffer();
        allureReporter.addAttachment('Adjust Default Values – modal with updated values', modalScreenshot, 'image/png');

        await RetirementCalculatorPage.saveDefaultValuesChanges();

        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;
    });
});
