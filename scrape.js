import puppeteer from "puppeteer";
import { fileURLToPath } from 'url';

// Default URL used by the original script. Exported so watcher can reuse it.
export const defaultUrl = 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?locations=970bf8c909a701c749f87bdcd4008607&workerSubType=0c40f6bd1d8f10adf6dae42e46d44a17';

export async function scrape(url = defaultUrl) {
    console.log("Getting page");

    const browser = await puppeteer.launch({
        headless: 'new',
        defaultViewport: false,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);

    await page.goto(url);
    await page.waitForSelector('a[data-automation-id="jobTitle"]');
    const jobs = await page.$$('a[data-automation-id="jobTitle"]');

    const hrefs = [];
    for (const job of jobs) {
        const href = await page.evaluate((el) => el.href, job);
        console.log(href);
        hrefs.push(href);
    }

    // For testing: print the page the script ended on
    try {
        console.log('Scrape ended on page:', page.url());
    } catch (err) {
        // ignore
    }

    await browser.close();
    return hrefs;
}

// Allow running directly: `node scrape.js`
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
    // top-level await is fine in ESM
    (async () => {
        await scrape();
    })();
}
