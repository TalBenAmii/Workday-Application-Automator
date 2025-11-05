import puppeteer from "puppeteer";
import { fileURLToPath } from 'url';

export const defaultUrl = 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?locationHierarchy1=2fcb99c455831013ea52bbe14cf9326c&workerSubType=0c40f6bd1d8f10adf6dae42e46d44a17';

export async function scrape(url = defaultUrl) {
    console.log("Getting page");
    const runOnceOnly = process.argv.includes('once');

    const browser = await puppeteer.launch({
        headless: runOnceOnly ? false : 'new',
        defaultViewport: false,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(20000);

    try {
        await page.goto(url);
        await page.waitForSelector('a[data-automation-id="jobTitle"]');
        const jobs = await page.$$('a[data-automation-id="jobTitle"]');

        const hrefs = [];
        for (const job of jobs) {
            const href = await page.evaluate((el) => el.href, job);
            console.log(href);
            hrefs.push(href);
        }

        return hrefs;
    } finally {
        await browser.close();
    }
}
