import Page from './page';
import { loadJsonFile } from '../utils/dataSource';
import log from '../utils/logger';
import {
    clickInputBySelector,
    clickWithJs,
    dispatchChangeAndBlur,
    focusAndSetInputValue,
    isInputChecked,
    scrollIntoViewCenter,
    setInputAttributeAndValue,
    setInputValueWithEvents
} from '../utils/domActions';

const selectors = {
    cookieAccept: "button#onetrust-accept-btn-handler, button[aria-label='Accept Cookies'], button[title='Accept All Cookies']",
    requiredAlert: '#calculator-input-alert-desc',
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
    noSocialBenefitsLabel: "label[for='no-social-benefits']",
    yesSocialBenefits: '#yes-social-benefits',
    yesSocialBenefitsLabel: "label[for='yes-social-benefits']",
    singleStatus: '#single',
    singleStatusLabel: "label[for='single']",
    marriedStatus: '#married',
    marriedStatusLabel: "label[for='married']",
    adjustDefaultsLink: "a[data-bs-target='#default-values-modal']",
    defaultModalTitle: '#default-values-modal-title',
    additionalIncome: '#additional-income',
    retirementDuration: '#retirement-duration',
    preRetirementRoi: '#pre-retirement-roi',
    saveChangesButton: "//button[contains(., 'Save changes')]",
    resultMessage: '#result-message',
    retirementAmountResults: '#retirement-amount-results'
} as const;

type RetirementCalculatorData = {
    url: string;
    messages: {
        requiredFields: string;
    };
    requiredFields: {
        currentAge: string;
        retirementAge: string;
        currentIncome: string;
        currentTotalSavings: string;
        currentAnnualSavings: string;
    };
    optionalFields: {
        spouseIncome: string;
        socialSecurityOverride: string;
    };
    savings: {
        annualIncreaseRate: string;
    };
    defaultValuesModal: {
        additionalIncome: string;
        retirementDuration: string;
        preRetirementRoi: string;
        expectedAdditionalIncome: string;
        expectedRetirementDuration: string;
        expectedPreRetirementRoi: string;
    };
};

const testData = loadJsonFile<RetirementCalculatorData>('data/retirementCalculator.data.json');

const defaultValues = {
    currentAge: testData.requiredFields.currentAge,
    retirementAge: testData.requiredFields.retirementAge,
    currentIncome: testData.requiredFields.currentIncome,
    currentTotalSavings: testData.requiredFields.currentTotalSavings,
    currentAnnualSavings: testData.requiredFields.currentAnnualSavings,
    spouseIncome: testData.optionalFields.spouseIncome,
    savingsIncreaseRate: testData.savings.annualIncreaseRate,
    socialSecurityOverride: testData.optionalFields.socialSecurityOverride
} as const;

class RetirementCalculatorPage extends Page {

    // Converts unknown errors into a safe string for reporting.
    private toErrorMessage(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    // Throws a consistent method-level error message for debugging.
    private throwMethodError(methodName: string, error: unknown): never {
        const message = `RetirementCalculatorPage.${methodName} failed: ${this.toErrorMessage(error)}`;
        log.error(message);
        throw new Error(message);
    }

    // Waits for a selector to be displayed and returns the matching element.
    private async waitForSelectorDisplayed(selector: string, timeout = 5000, reverse = false) {
        const element = await browser.$(selector);
        await element.waitForDisplayed({ timeout, reverse });
        return element;
    }

    // Reads text content from a displayed selector.
    private async getTextFromSelector(selector: string): Promise<string> {
        return (await this.waitForSelectorDisplayed(selector)).getText();
    }

    // Reads an input value from a displayed selector.
    private async getValueFromSelector(selector: string): Promise<string> {
        return String(await (await this.waitForSelectorDisplayed(selector)).getValue());
    }

    // Applies a list of input values sequentially using the shared input setter.
    private async setInputValues(fields: Array<{ selector: string; value: string }>): Promise<void> {
        for (const field of fields) {
            await this.setInputValue(field.selector, field.value);
        }
    }

    // Returns the first displayed element for a selector, waiting briefly when needed.
    private async findDisplayedElement(selector: string, timeout = 0) {
        if (timeout > 0) {
            await browser.waitUntil(
                async () => {
                    const elements = await browser.$$(selector);

                    for (const element of elements) {
                        if (await element.isDisplayed()) {
                            return true;
                        }
                    }

                    return false;
                },
                {
                    timeout,
                    interval: 250,
                    timeoutMsg: `No displayed element found for selector ${selector}`
                }
            ).catch(() => false);
        }

        const elements = await browser.$$(selector);

        for (const element of elements) {
            if (await element.isDisplayed()) {
                return element;
            }
        }

        return null;
    }

    // Locates an element and ensures it exists, is visible, and is scrolled into view.
    private async getElement(selector: string) {
        try {
            const element = await browser.$(selector);
            await element.waitForExist({ timeout: 5000 });
            await element.waitForDisplayed({ timeout: 5000 });
            await scrollIntoViewCenter(element);
            return element;
        } catch (error) {
            this.throwMethodError('getElement', error);
        }
    }

    // Returns the first displayed element for a selector, with fallback to standard lookup.
    private async getVisibleElement(selector: string) {
        try {
            const elements = await browser.$$(selector);
            for (const element of elements) {
                if (await element.isDisplayed()) {
                    await scrollIntoViewCenter(element);
                    return element;
                }
            }

            return this.getElement(selector);
        } catch (error) {
            this.throwMethodError('getVisibleElement', error);
        }
    }

    // Clicks a target element using JavaScript when normal click behavior is unreliable.
    private async clickUsingJs(selector: string) {
        try {
            const element = await this.getElement(selector);
            await clickWithJs(element);
        } catch (error) {
            this.throwMethodError('clickUsingJs', error);
        }
    }



    // Ensures the given radio option is selected, using label click when needed.
    private async ensureRadioSelected(inputSelector: string, labelSelector?: string) {
        try {
            const isSelected = await isInputChecked(inputSelector);

            if (isSelected) {
                return;
            }

            if (labelSelector) {
                try {
                    await this.clickUsingJs(labelSelector);
                    return;
                } catch (error) {
                    log.warn(`Label click failed for ${labelSelector}. Falling back to input selector ${inputSelector}.`);
                }
            }

            await clickInputBySelector(inputSelector);
        } catch (error) {
            this.throwMethodError('ensureRadioSelected', error);
        }
    }

    // Sets an input value and waits until the masked/formatted value is committed.
    private async setInputValue(selector: string, value: string) {
        try {
            const input = await this.getElement(selector);

            await input.click();
            await input.clearValue();
            await input.setValue(value);

            const typedValue = String(await input.getValue());
            if (!typedValue || typedValue.replace(/[^0-9.]/g, '') !== value.replace(/[^0-9.]/g, '')) {
                await setInputValueWithEvents(input, value);
            }

            // Commit masked/validated inputs before moving to the next field.
            await dispatchChangeAndBlur(input);

            // Dynamically wait until the input reflects a committed value.
            await browser.waitUntil(
                async () => {
                    const currentValue = String(await input.getValue());
                    const normalizedCurrent = currentValue.replace(/[^0-9.]/g, '');
                    const normalizedExpected = value.replace(/[^0-9.]/g, '');
                    return normalizedCurrent.length > 0 && normalizedCurrent === normalizedExpected;
                },
                { timeout: 3000, timeoutMsg: `Input ${selector} did not settle with expected value` }
            );
        } catch (error) {
            this.throwMethodError('setInputValue', error);
        }
    }



    // Handles cookie consent pop-up if it appears on page load.
    async handleCookies() {
        try {
            log.info('Checking for cookie consent banner');
            const cookieAcceptBtn = await this.findDisplayedElement(selectors.cookieAccept, 4000);

            if (!cookieAcceptBtn) {
                return;
            }

            await scrollIntoViewCenter(cookieAcceptBtn);
            await clickWithJs(cookieAcceptBtn);

            await browser.waitUntil(
                async () => {
                    const visibleCookieButton = await this.findDisplayedElement(selectors.cookieAccept);
                    return visibleCookieButton === null;
                },
                {
                    timeout: 5000,
                    interval: 250,
                    timeoutMsg: 'Cookie consent banner remained visible after attempting to dismiss it'
                }
            );
        } catch (error) {
            this.throwMethodError('handleCookies', error);
        }
    }

    // Opens the retirement calculator page and prepares the browser session.
    async open() {
        try {
            log.info(`Opening retirement calculator: ${testData.url}`);
            await super.open(testData.url);
            await browser.maximizeWindow();
            await this.handleCookies();
        } catch (error) {
            this.throwMethodError('open', error);
        }
    }

    // Returns expected validation text from centralized test data.
    getExpectedRequiredFieldMessage(): string {
        return testData.messages.requiredFields;
    }

    // Returns expected modal field values from centralized test data.
    getExpectedDefaultModalValues() {
        return {
            additionalIncome: testData.defaultValuesModal.expectedAdditionalIncome,
            retirementDuration: testData.defaultValuesModal.expectedRetirementDuration,
            preRetirementRoi: testData.defaultValuesModal.expectedPreRetirementRoi
        };
    }


    // Fills all mandatory calculator fields with default test data.
    async fillRequiredFields() {
        try {
            log.info('Filling all required form fields');
            await this.setInputValues([
                { selector: selectors.currentAge, value: defaultValues.currentAge },
                { selector: selectors.retirementAge, value: defaultValues.retirementAge },
                { selector: selectors.currentIncome, value: defaultValues.currentIncome },
                { selector: selectors.currentTotalSavings, value: defaultValues.currentTotalSavings },
                { selector: selectors.currentAnnualSavings, value: defaultValues.currentAnnualSavings }
            ]);
            await this.setAnnualRetirementContributionIncrease(defaultValues.savingsIncreaseRate);
            await this.ensureRadioSelected(selectors.noSocialBenefits);
            await this.ensureRadioSelected(selectors.singleStatus);
        } catch (error) {
            this.throwMethodError('fillRequiredFields', error);
        }
    }

    // Fills only age fields used in partial validation scenarios.
    async fillAgeAndRetirementAge() {
        try {
            log.info('Filling age and retirement age fields');
            await this.setInputValues([
                { selector: selectors.currentAge, value: defaultValues.currentAge },
                { selector: selectors.retirementAge, value: defaultValues.retirementAge }
            ]);
        } catch (error) {
            this.throwMethodError('fillAgeAndRetirementAge', error);
        }
    }

    // Fills income and total savings used in partial validation scenarios.
    async fillIncomeAndTotalSavings() {
        try {
            log.info('Filling current income and total savings fields');
            await this.setInputValues([
                { selector: selectors.currentIncome, value: defaultValues.currentIncome },
                { selector: selectors.currentTotalSavings, value: defaultValues.currentTotalSavings }
            ]);
        } catch (error) {
            this.throwMethodError('fillIncomeAndTotalSavings', error);
        }
    }

    // Sets the annual savings increase value using a resilient DOM update path.
    async setAnnualRetirementContributionIncrease(value: string = defaultValues.savingsIncreaseRate) {
        try {
            log.info(`Setting annual savings increase rate to ${value}%`);
            const input = await this.getElement(selectors.savingsIncreaseRate);

            // Keep focus and avoid blur normalization that can rewrite decimal values to 0.
            await focusAndSetInputValue(input, value);

            const current = String(await input.getValue()).replace(/[^0-9.]/g, '');
            if (current !== value.replace(/[^0-9.]/g, '')) {
                await setInputAttributeAndValue(input, value);
            }
        } catch (error) {
            this.throwMethodError('setAnnualRetirementContributionIncrease', error);
        }
    }

    // Populates Social Security override value after ensuring input visibility.
    async setSocialSecurityOverride(value: string = defaultValues.socialSecurityOverride) {
        try {
            log.info(`Setting social security override to $${value}`);
            await this.waitForSelectorDisplayed(selectors.socialSecurityOverride);
            await this.setInputValue(selectors.socialSecurityOverride, value);
        } catch (error) {
            this.throwMethodError('setSocialSecurityOverride', error);
        }
    }

    // Selects YES for Social Security and waits for override field visibility.
    async selectSocialSecurityYes() {
        try {
            log.info('Selecting YES for social security benefits');
            const yesLabel = await this.getElement(selectors.yesSocialBenefitsLabel);
            await clickWithJs(yesLabel);
            await this.waitForSelectorDisplayed(selectors.socialSecurityOverride);
        } catch (error) {
            this.throwMethodError('selectSocialSecurityYes', error);
        }
    }

    // Selects NO for Social Security and waits for override field to hide.
    async selectSocialSecurityNo() {
        try {
            log.info('Selecting NO for social security benefits');
            const noLabel = await this.getElement(selectors.noSocialBenefitsLabel);
            await clickWithJs(noLabel);
            await this.waitForSelectorDisplayed(selectors.socialSecurityOverride, 5000, true);
        } catch (error) {
            this.throwMethodError('selectSocialSecurityNo', error);
        }
    }

    // Returns whether Social Security override input is currently visible.
    async isSocialSecurityOverrideDisplayed(): Promise<boolean> {
        try {
            return (await browser.$(selectors.socialSecurityOverride)).isDisplayed();
        } catch (error) {
            this.throwMethodError('isSocialSecurityOverrideDisplayed', error);
        }
    }

    // Ensures single marital status is selected.
    async selectSingleStatus() {
        try {
            log.info('Selecting single marital status');
            await this.ensureRadioSelected(selectors.singleStatus, selectors.singleStatusLabel);
        } catch (error) {
            this.throwMethodError('selectSingleStatus', error);
        }
    }

    // Selects married status and waits for spouse income visibility.
    async selectMarriedStatus() {
        try {
            log.info('Selecting married marital status');
            await this.ensureRadioSelected(selectors.marriedStatus, selectors.marriedStatusLabel);
            await this.waitForSelectorDisplayed(selectors.spouseIncome);
        } catch (error) {
            this.throwMethodError('selectMarriedStatus', error);
        }
    }

    // Opens the default values modal.
    async openDefaultValuesModal() {
        try {
            log.info('Opening default values modal');
            const adjustDefaultsLink = await this.getElement(selectors.adjustDefaultsLink);
            await clickWithJs(adjustDefaultsLink);
            await this.waitForSelectorDisplayed(selectors.defaultModalTitle);
        } catch (error) {
            this.throwMethodError('openDefaultValuesModal', error);
        }
    }

    // Updates all editable fields in the default values modal.
    async updateDefaultValuesInModal() {
        try {
            log.info('Updating fields in default values modal');
            await this.setInputValues([
                { selector: selectors.additionalIncome, value: testData.defaultValuesModal.additionalIncome },
                { selector: selectors.retirementDuration, value: testData.defaultValuesModal.retirementDuration },
                { selector: selectors.preRetirementRoi, value: testData.defaultValuesModal.preRetirementRoi }
            ]);
        } catch (error) {
            this.throwMethodError('updateDefaultValuesInModal', error);
        }
    }

    // Reads current values from the default values modal fields.
    async getDefaultModalValues() {
        try {
            const additionalIncome = await this.getValueFromSelector(selectors.additionalIncome);
            const retirementDuration = await this.getValueFromSelector(selectors.retirementDuration);
            const preRetirementRoi = await this.getValueFromSelector(selectors.preRetirementRoi);

            return { additionalIncome, retirementDuration, preRetirementRoi };
        } catch (error) {
            this.throwMethodError('getDefaultModalValues', error);
        }
    }

    // Saves changes in the default values modal.
    async saveDefaultValuesChanges() {
        try {
            log.info('Saving default values changes');
            const saveChangesBtn = await this.getElement(selectors.saveChangesButton);
            await clickWithJs(saveChangesBtn);
        } catch (error) {
            this.throwMethodError('saveDefaultValuesChanges', error);
        }
    }

    // Waits for required-field alert and returns text.
    async getRequiredFieldAlertText(): Promise<string> {
        try {
            log.info('Reading required field validation alert');
            return this.getTextFromSelector(selectors.requiredAlert);
        } catch (error) {
            this.throwMethodError('getRequiredFieldAlertText', error);
        }
    }

    // Captures current browser screenshot as a Buffer for report attachments.
    async captureScreenshotBuffer(): Promise<Buffer> {
        try {
            log.info('Capturing screenshot');
            const base64 = await browser.takeScreenshot();
            return Buffer.from(base64, 'base64');
        } catch (error) {
            this.throwMethodError('captureScreenshotBuffer', error);
        }
    }

    // Fills required and optional fields for a complete calculator submission.
    async fillAllFields() {
        try {
            log.info('Filling all form fields (required and optional)');
            await this.fillRequiredFields();
            await this.setInputValue(selectors.spouseIncome, defaultValues.spouseIncome);
            await this.setAnnualRetirementContributionIncrease(defaultValues.savingsIncreaseRate);
            await this.ensureRadioSelected(selectors.yesSocialBenefits, selectors.yesSocialBenefitsLabel);
            await this.ensureRadioSelected(selectors.marriedStatus, selectors.marriedStatusLabel);
            await this.setSocialSecurityOverride(defaultValues.socialSecurityOverride);
        } catch (error) {
            this.throwMethodError('fillAllFields', error);
        }
    }

    // Clicks the calculate/submit button after ensuring it's visible and clickable.
    async submit() {
        try {
            log.info('Clicking the calculate / submit button');
            await this.handleCookies();
            const button = await this.waitForSelectorDisplayed(selectors.submitButton);
            // Scroll to center so sticky header cannot intercept the click.
            await scrollIntoViewCenter(button);
            await button.waitForClickable({ timeout: 5000 });
            await button.click();
        } catch (error) {
            this.throwMethodError('submit', error);
        }
    }

    // Waits for calculation results to render and verifies the result message is populated.
    async waitForResults() {
        try {
            log.info('Waiting for calculation results to appear');
            await this.waitForSelectorDisplayed(selectors.resultsSection, 15000);

            // Verify the result message is populated — confirms calculation actually ran.
            await browser.waitUntil(
                async () => {
                    const text = await this.getTextFromSelector(selectors.resultMessage);
                    return text.trim().length > 0;
                },
                { timeout: 10000, timeoutMsg: 'Result message was still empty after calculation completed' }
            );
        } catch (error) {
            this.throwMethodError('waitForResults', error);
        }
    }

    // Returns the result message text shown after calculation.
    async getResultMessage(): Promise<string> {
        try {
            log.info('Reading calculation result message');
            return this.getTextFromSelector(selectors.resultMessage);
        } catch (error) {
            this.throwMethodError('getResultMessage', error);
        }
    }

    // Returns the retirement amount text shown in the results section.
    async getRetirementAmount(): Promise<string> {
        try {
            log.info('Reading retirement amount from results');
            return this.getTextFromSelector(selectors.retirementAmountResults);
        } catch (error) {
            this.throwMethodError('getRetirementAmount', error);
        }
    }
}


export default new RetirementCalculatorPage();
