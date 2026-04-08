export default class Page {
    // Opens the given URL path in the active browser session.
    public async open(path: string): Promise<void> {
        try {
            await browser.url(path);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Page.open failed for path '${path}': ${message}`);
        }
    }
}
