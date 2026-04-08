type BrowserElement = any;

export async function scrollIntoViewCenter(element: BrowserElement): Promise<void> {
    await browser.execute((el: HTMLElement) => {
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
    }, element);
}

export async function clickWithJs(element: BrowserElement): Promise<void> {
    await browser.execute((el: HTMLElement) => {
        el.click();
    }, element);
}

export async function isInputChecked(selector: string): Promise<boolean> {
    return browser.execute((targetSelector) => {
        const input = document.querySelector(targetSelector) as HTMLInputElement | null;
        return !!input?.checked;
    }, selector);
}

export async function clickInputBySelector(selector: string): Promise<void> {
    await browser.execute((targetSelector) => {
        const input = document.querySelector(targetSelector) as HTMLInputElement | null;
        input?.click();
    }, selector);
}

export async function setInputValueWithEvents(element: BrowserElement, value: string): Promise<void> {
    await browser.execute((el, val) => {
        const input = el as HTMLInputElement;
        const nextValue = val as unknown as string;
        input.value = nextValue;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }, element, value);
}

export async function dispatchChangeAndBlur(element: BrowserElement): Promise<void> {
    await browser.execute((el) => {
        const input = el as HTMLInputElement;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        input.dispatchEvent(new Event('blur', { bubbles: true }));
    }, element);
}

export async function focusAndSetInputValue(element: BrowserElement, value: string): Promise<void> {
    await browser.execute((el, val) => {
        const input = el as HTMLInputElement;
        const nextValue = val as unknown as string;
        input.focus();
        input.value = nextValue;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    }, element, value);
}

export async function setInputAttributeAndValue(element: BrowserElement, value: string): Promise<void> {
    await browser.execute((el, val) => {
        const input = el as HTMLInputElement;
        const nextValue = val as unknown as string;
        input.setAttribute('value', nextValue);
        input.value = nextValue;
    }, element, value);
}
