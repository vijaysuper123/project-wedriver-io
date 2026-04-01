import Page from './page';

const RETIREMENT_CALCULATOR_URL = 'https://www.securian.com/insights-tools/retirement-calculator.html';

const selectors = {
    cookieAccept: "button#onetrust-accept-btn-handler, button[aria-label='Accept Cookies'], button[title='Accept All Cookies']",
    currentAge: '#current-age',
    retirementAge: '#retirement-age',
    currentIncome: '#current-income',
    spouseIncome: '#spouse-income',
    currentTotalSavings: '#current-total-savings',
    currentAnnualSavings: '#current-annual-savings',
    savingsIncreaseRate: '#savings-increase-rate',
    socialSecurityOverride: '#social-security-override',
    submitButton: "button[data-tag-id='submit']",
    resultsSection: '#calculator-results-section',
    noSocialBenefits: '#no-social-benefits',
    yesSocialBenefits: '#yes-social-benefits',
    yesSocialBenefitsLabel: "label[for='yes-social-benefits']",
    singleStatus: '#single',
    marriedStatus: '#married',
    marriedStatusLabel: "label[for='married']"
} as const;

const defaultValues = {
    currentAge: '40',
    retirementAge: '68',
    currentIncome: '100000',
    currentTotalSavings: '500000',
    currentAnnualSavings: '10',
    spouseIncome: '75000',
    savingsIncreaseRate: '2',
    socialSecurityOverride: '4000'
} as const;

class RetirementCalculatorPage extends Page {

    private async getElement(selector: string) {
        const element = await browser.$(selector);
        await element.waitForExist({ timeout: 5000 });
        await element.waitForDisplayed({ timeout: 5000 });
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), element);
        return element;
    }

    private async getVisibleElement(selector: string) {
        const elements = await browser.$$(selector);
        for (const element of elements) {
            if (await element.isDisplayed()) {
                await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), element);
                return element;
            }
        }

        return this.getElement(selector);
    }

    private async clickUsingJs(selector: string) {
        const element = await this.getElement(selector);
        await browser.execute((el) => el.click(), element);
    }



    private async ensureRadioSelected(inputSelector: string, labelSelector?: string) {
        const isSelected = await browser.execute((selector) => {
            const input = document.querySelector(selector) as HTMLInputElement | null;
            return !!input?.checked;
        }, inputSelector);

        if (isSelected) {
            return;
        }

        if (labelSelector) {
            await this.clickUsingJs(labelSelector);
            return;
        }

        await browser.execute((selector) => {
            const input = document.querySelector(selector) as HTMLInputElement | null;
            input?.click();
        }, inputSelector);
    }

    private async setInputValue(selector: string, value: string) {
        const input = await this.getElement(selector);

        await input.click();
        await input.clearValue();
        await input.setValue(value);

        const typedValue = String(await input.getValue());
        if (!typedValue || typedValue.replace(/[^0-9.]/g, '') !== value.replace(/[^0-9.]/g, '')) {
            await browser.execute((el, val) => {
                const element = el as HTMLInputElement;
                element.value = val;
                element.dispatchEvent(new Event('input', { bubbles: true }));
                element.dispatchEvent(new Event('change', { bubbles: true }));
            }, input, value);
        }

        // Commit masked/validated inputs before moving to the next field.
        await browser.execute((el) => {
            const element = el as HTMLInputElement;
            element.dispatchEvent(new Event('change', { bubbles: true }));
            element.dispatchEvent(new Event('blur', { bubbles: true }));
        }, input);
        await browser.pause(200);
    }



    async handleCookies() {
        // Try to find and accept cookie consent if present
        const cookieAcceptBtn = await browser.$(selectors.cookieAccept);
        try {
            if (await cookieAcceptBtn.waitForDisplayed({ timeout: 3000 })) {
                await cookieAcceptBtn.click();
            }
        } catch (e) {
            // Button not found or not displayed, ignore
        }
    }

    async open() {
        await super.open(RETIREMENT_CALCULATOR_URL);
        await browser.maximizeWindow();
        await this.handleCookies();
    }


    async fillRequiredFields() {
        await this.setInputValue(selectors.currentAge, defaultValues.currentAge);
        await this.setInputValue(selectors.retirementAge, defaultValues.retirementAge);
        await this.setInputValue(selectors.currentIncome, defaultValues.currentIncome);
        await this.setInputValue(selectors.currentTotalSavings, defaultValues.currentTotalSavings);
        await this.setInputValue(selectors.currentAnnualSavings, defaultValues.currentAnnualSavings);
        await this.setAnnualRetirementContributionIncrease(defaultValues.savingsIncreaseRate);
        await this.ensureRadioSelected(selectors.noSocialBenefits);
        await this.ensureRadioSelected(selectors.singleStatus);
    }

    async setAnnualRetirementContributionIncrease(value: string = defaultValues.savingsIncreaseRate) {
        const input = await this.getElement(selectors.savingsIncreaseRate);

        // Keep focus and avoid blur normalization that can rewrite decimal values to 0.
        await browser.execute((el, val) => {
            const element = el as HTMLInputElement;
            element.focus();
            element.value = val;
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
        }, input, value);

        const current = String(await input.getValue()).replace(/[^0-9.]/g, '');
        if (current !== value.replace(/[^0-9.]/g, '')) {
            await browser.execute((el, val) => {
                const element = el as HTMLInputElement;
                element.setAttribute('value', val);
                element.value = val;
            }, input, value);
        }
    }

    async setSocialSecurityOverride(value: string = defaultValues.socialSecurityOverride) {
        const ssOverride = await browser.$(selectors.socialSecurityOverride);
        await ssOverride.waitForDisplayed({ timeout: 5000 });
        await this.setInputValue(selectors.socialSecurityOverride, value);
    }

    async fillAllFields() {
        await this.fillRequiredFields();
        await this.setInputValue(selectors.spouseIncome, defaultValues.spouseIncome);
        await this.setAnnualRetirementContributionIncrease(defaultValues.savingsIncreaseRate);
        await this.ensureRadioSelected(selectors.yesSocialBenefits, selectors.yesSocialBenefitsLabel);
        await this.ensureRadioSelected(selectors.marriedStatus, selectors.marriedStatusLabel);
        await this.setSocialSecurityOverride(defaultValues.socialSecurityOverride);
    }

    async submit() {
        const button = await browser.$(selectors.submitButton);
        await button.waitForDisplayed({ timeout: 5000 });
        // Scroll to center so sticky header cannot intercept the click.
        await browser.execute((el: HTMLElement) => el.scrollIntoView({ block: 'center', inline: 'nearest' }), button);
        await browser.pause(400);
        await button.click();
    }

    async waitForResults() {
        const resultsSection = await browser.$(selectors.resultsSection);
        await resultsSection.waitForDisplayed({ timeout: 15000 });

        // Verify the result message is populated — confirms calculation actually ran.
        await browser.waitUntil(
            async () => {
                const text = await (await browser.$('#result-message')).getText();
                return text.trim().length > 0;
            },
            { timeout: 10000, timeoutMsg: 'Result message was still empty after calculation completed' }
        );
    }

    async getResultMessage(): Promise<string> {
        return (await browser.$('#result-message')).getText();
    }

    async getRetirementAmount(): Promise<string> {
        return (await browser.$('#retirement-amount-results')).getText();
    }
}


export default new RetirementCalculatorPage();
