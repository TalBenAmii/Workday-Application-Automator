import puppeteer from "puppeteer";
import { email, password } from './information.js';

const DEBUG = process.argv.includes('--debug') || process.argv.includes('-d');
const HREFS_FILE = 'hrefs.json';

const SCRAPE_URL = 'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?locationHierarchy1=2fcb99c455831013ea52bbe14cf9326c&workerSubType=0c40f6bd1d8f10adf6dae42e46d44a17';
const SCRAPE_TIMEOUT = 30 * 1000;

const APPLY_TIMEOUT = 2 * 60 * 1000;

const INTERVAL_MS = 60 * 1000;

(async () => {
    let hrefs: string[] = []
    try {
        hrefs = await loadHrefs();
    }
    catch (err) {
        console.error(`ERROR: ${err}`);
        return;
    }
    main(hrefs);
})()

async function main(hrefs: string[]) {
    const scrapedHrefs = await scrape(SCRAPE_URL);
    const newHrefs = scrapedHrefs.filter(h => !hrefs.includes(h));

    if (newHrefs.length === 0) {
        console.log('No new href(s) found');
    }
    else {
        console.log('Found', newHrefs.length, 'new href(s)');
        for (const href of newHrefs) {
            await apply(href);
            hrefs.push(href);
        }
        await saveHrefs(hrefs);
    }

    setTimeout(() =>
        main(hrefs)
        , INTERVAL_MS);
}

async function scrape(url: string) {
    console.log('Running scrape for', url);

    const browser = await puppeteer.launch({
        headless: DEBUG ? false : 'new',
        timeout: SCRAPE_TIMEOUT
    });
    const page = await browser.newPage();
    const hrefs = [];

    try {
        await page.goto(url);
        await page.waitForSelector('a[data-automation-id="jobTitle"]');
        const jobs = await page.$$('a[data-automation-id="jobTitle"]');

        for (const job of jobs) {
            const href = await page.evaluate((el) => el.href, job);
            hrefs.push(href);
        }
    }
    catch {
        await page.screenshot({ type: 'jpeg', quality: 50, fullPage: true }).catch(() => null);
        console.error(`ERROR SCRAPING: ${url}`);

    }
    finally {
        await browser.close();
        return hrefs;
    }
}

async function apply(url: string) {
    console.log('Running apply for new href:', url);

    const browser = await puppeteer.launch({
        headless: DEBUG ? false : 'new',
        timeout: APPLY_TIMEOUT
    });
    const page = await browser.newPage();

    try {
        await page.goto(url);
        //login
        await page.locator('button[data-automation-id="utilityButtonSignIn"]').click();
        await page.locator('input[data-automation-id="email"]').fill(email);
        await page.locator('input[data-automation-id="password"]').fill(password);
        await page.locator('button[data-automation-id="signInSubmitButton"]').click({ delay: 500 });
        //apply
        await page.locator('a ::-p-text(Apply)').click({ delay: 500 });
        await page.locator('a ::-p-text(Apply)').click();
        await page.locator('a[data-automation-id="useMyLastApplication"]').click();
        // contact
        await page.locator('div[data-automation-id="formField-source"]').click({ delay: 200 });
        await page.locator('div[data-automation-id="promptOption"]').click({ delay: 200 });
        await page.locator('div[data-automation-id="promptOption"]').click({ delay: 200 });
        await page.locator('div ::-p-text(Save and Continue)').click({ delay: 1000 });
        //experience
        await page.locator('div ::-p-text(Save and Continue)').click({ delay: 1000 });
        //volt
        await page.locator('button[id="personalInfoPerson--gender"]').click({ delay: 500 });
        await page.locator('div ::-p-text(Male)').click();
        await page.locator('input[id="termsAndConditions--acceptTermsAndAgreements"]').click({ delay: 200 });
        await page.locator('div ::-p-text(Save and Continue)').click({ delay: 1000 });
        if (!DEBUG) {
            await page.locator('div ::-p-text(Submit)').click({ delay: 1000 });
            await page.locator('div ::-p-text(Submit)').click();
        }
    } catch (err) {
        await page.screenshot({ type: 'jpeg', quality: 50, fullPage: true });
        console.error(`ERROR APPLYING: ${url}`);
    } finally {
        await browser.close();
    }

}

async function loadHrefs() {
    const fs = require('fs');

    try {
        const raw = await fs.readFile(HREFS_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (err) {
        throw err;
    }
}

async function saveHrefs(hrefs: string[]) {
    const fs = require('fs');
    fs.writeFile(HREFS_FILE, JSON.stringify(hrefs, null, 2), 'utf8', (err: any) => {
        if (err) {
            console.error(`ERROR SAVING HREFS: ${err}`);
        }
    });
}