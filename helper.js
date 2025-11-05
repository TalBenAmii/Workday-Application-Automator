export class PuppeteerHelper {
    constructor(browser) {
        this.browser = browser;
        this.disconnectListener = () => {
            PuppeteerHelper.log(`Browser has closed or crashed and we've been disconnected!`);
        };
        this.close = async () => {
            this.browser.off('disconnect', this.disconnectListener);
            if (this.page) {
                // screenshot here is a base64-encoded string of the jpeg file.
                // We don't do anything here with it since this greatly depends on your tools and tooling.
                // We also catch and return null here in case something fails
            }
            this.browser.close();
        };
        this.newPage = async () => {
            const page = await this.browser.newPage();
            page.on('pageerror', (err) => {
                PuppeteerHelper.log(`Page error emitted: "${err.message}"`);
            });
            page.on('response', (res) => {
                if (!res.ok()) {
                    PuppeteerHelper.log(`[${res.status()}]: "${res.url()}"`);
                }
            });
            this.page = page;
            return page;
        };
        browser.once('disconnected', this.disconnectListener);
    }
    static log(...messages) {
        // Use your logging library here
        console.warn(...messages);
    }
}
