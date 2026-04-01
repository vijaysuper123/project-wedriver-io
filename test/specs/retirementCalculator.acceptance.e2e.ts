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
        const requiredAlert = await browser.$('#calculator-input-alert-desc') as any;
        await requiredAlert.waitForDisplayed({ timeout: 5000 });
        expect(await requiredAlert.getText()).to.include('Please fill out all required fields');

        const emptyFormScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Validation Error – Empty form (all fields missing)', Buffer.from(emptyFormScreenshot, 'base64'), 'image/png');

        // Step 2: Enter only Current Age and Retirement Age, leave remaining fields empty and submit.
        const age = await browser.$('#current-age') as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), age);
        await age.setValue('40');

        const retirementAge = await browser.$('#retirement-age') as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), retirementAge);
        await retirementAge.setValue('68');

        await RetirementCalculatorPage.submit();
        await requiredAlert.waitForDisplayed({ timeout: 5000 });
        expect(await requiredAlert.getText()).to.include('Please fill out all required fields');

        const partialStep2Screenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Validation Error – Only Age fields filled (Income & Savings missing)', Buffer.from(partialStep2Screenshot, 'base64'), 'image/png');

        // Step 3: Also fill Current Income and Total Savings, but leave Annual Savings % empty and submit.
        const income = await browser.$('#current-income') as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), income);
        await income.setValue('100000');

        const totalSavings = await browser.$('#current-total-savings') as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), totalSavings);
        await totalSavings.setValue('500000');

        await RetirementCalculatorPage.submit();
        await requiredAlert.waitForDisplayed({ timeout: 5000 });
        expect(await requiredAlert.getText()).to.include('Please fill out all required fields');

        const partialStep3Screenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Validation Error – Annual Savings % still missing', Buffer.from(partialStep3Screenshot, 'base64'), 'image/png');

        // Step 4: Fill all required fields and submit successfully.
        await RetirementCalculatorPage.fillRequiredFields();
        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;

        const successScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment(`Success – ${resultMessage}`, Buffer.from(successScreenshot, 'base64'), 'image/png');
    });

    it('Validate Social Security override field behavior based on user selection', async () => {
        // Fill required fields first
        const age = await browser.$("#current-age") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), age);
        await age.setValue('40');

        const retirementAge = await browser.$("#retirement-age") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), retirementAge);
        await retirementAge.setValue('68');

        const income = await browser.$("#current-income") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), income);
        await income.setValue('100000');

        const totalSavings = await browser.$("#current-total-savings") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), totalSavings);
        await totalSavings.setValue('500000');

        const annualSavings = await browser.$("#current-annual-savings") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), annualSavings);
        await annualSavings.setValue('10');

        // Social Security Yes/No
        const ssYesLabel = await browser.$("label[for='yes-social-benefits']") as any;
        const ssNoLabel = await browser.$("label[for='no-social-benefits']") as any;
        const ssOverride = await browser.$('#social-security-override') as any;

        // Use JS to click Yes label, override should be visible
        await browser.execute(el => el.click(), ssYesLabel);
        await ssOverride.waitForDisplayed({ timeout: 3000 });
        expect(await ssOverride.isDisplayed()).to.be.true;

        // Enter value in override field
        await ssOverride.setValue('4000');

        // Screenshot: Social Security override field visible when Yes is selected.
        const yesScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Social Security - Override field visible when YES is selected', Buffer.from(yesScreenshot, 'base64'), 'image/png');

        // Use JS to click No label, override should be hidden
        await browser.execute(el => el.click(), ssNoLabel);
        await ssOverride.waitForDisplayed({ timeout: 3000, reverse: true });
        expect(await ssOverride.isDisplayed()).to.be.false;

        // Screenshot: Social Security override field hidden when No is selected.
        const noScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Social Security - Override field hidden when NO is selected', Buffer.from(noScreenshot, 'base64'), 'image/png');
    });

    it('Validate successful retirement calculation with all form inputs completed', async () => {
        // Screenshot: Single status is selected by default.
        const singleLabel = await browser.$("label[for='single']") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), singleLabel);
        const singleScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Marital Status – Single selected (default)', Buffer.from(singleScreenshot, 'base64'), 'image/png');

        // Toggle to Married – spouse income field becomes visible.
        const marriedLabel = await browser.$("label[for='married']") as any;
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), marriedLabel);
        await browser.execute((el: HTMLElement) => el.click(), marriedLabel);
        await browser.pause(300);
        const marriedScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Marital Status – Married selected (spouse income field visible)', Buffer.from(marriedScreenshot, 'base64'), 'image/png');

        await RetirementCalculatorPage.fillAllFields();
        await RetirementCalculatorPage.setAnnualRetirementContributionIncrease('2');
        await RetirementCalculatorPage.setSocialSecurityOverride('4000');
        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;
    });

    it('Validate updated default values are applied and reflected in results', async () => {
        await RetirementCalculatorPage.fillRequiredFields();

        const setValue = async (selector: string, value: string) => {
            const el = await browser.$(selector) as any;
            await el.waitForDisplayed({ timeout: 5000 });
            await browser.execute((e: HTMLElement) => e.scrollIntoView({ block: 'center', inline: 'nearest' }), el);
            await browser.execute((el: HTMLElement, val: HTMLElement) => {
                const input = el as unknown as HTMLInputElement;
                const v = val as unknown as string;
                input.focus();
                input.value = v;
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }, el, value);
            await browser.pause(500);
        };

        const adjustDefaultsLink = await browser.$("a[data-bs-target='#default-values-modal']") as any;
        await adjustDefaultsLink.waitForDisplayed({ timeout: 5000 });
        await browser.execute((el) => el.click(), adjustDefaultsLink);

        const defaultModalTitle = await browser.$('#default-values-modal-title') as any;
        await defaultModalTitle.waitForDisplayed({ timeout: 5000 });

        await setValue('#additional-income', '1000');
        await setValue('#retirement-duration', '25');
        await setValue('#pre-retirement-roi', '8');

        const additionalIncomeVal = await (await browser.$('#additional-income') as any).getValue();
        const retirementDurationVal = await (await browser.$('#retirement-duration') as any).getValue();
        const preRoiVal = await (await browser.$('#pre-retirement-roi') as any).getValue();

        expect(additionalIncomeVal).to.equal('$1,000');
        expect(retirementDurationVal).to.equal('25');
        expect(preRoiVal).to.equal('8%');

        // Screenshot of the Adjust default values modal with updated values.
        const modalScreenshot = await browser.takeScreenshot();
        allureReporter.addAttachment('Adjust Default Values – modal with updated values', Buffer.from(modalScreenshot, 'base64'), 'image/png');

        const saveChangesBtn = await browser.$("//button[contains(., 'Save changes')]") as any;
        await saveChangesBtn.waitForDisplayed({ timeout: 5000 });
        await browser.execute((el) => el.click(), saveChangesBtn);

        await RetirementCalculatorPage.submit();
        await RetirementCalculatorPage.waitForResults();

        const resultMessage = await RetirementCalculatorPage.getResultMessage();
        expect(resultMessage).to.not.be.empty;

        const retirementAmount = await RetirementCalculatorPage.getRetirementAmount();
        expect(retirementAmount).to.not.be.empty;
    });
});
