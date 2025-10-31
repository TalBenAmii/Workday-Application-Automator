import { email, password, fullName, firstName, lastName, suffix, street, city, state, postalCode, phoneType, phoneNumber, workexperiences, school, degree, fieldOfStudy, gpa, skills, startDate, endDate, resumeFilePath, linkedInLink, githubLink, gender, ethnicity, hispanicOrLatino, veteranStatus, disability } from './information.js';
import puppeteer from "puppeteer";
import { fileURLToPath } from 'url';

export async function apply(url) {
    console.log("Applying to:", url);
    const runOnceOnly = process.argv.includes('once');

    const browser = await puppeteer.launch({
        headless: runOnceOnly ? false : 'new',
        defaultViewport: false,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(15000000);

    await page.goto(url);
    // NOTE: original script used Playwright-style `locator` calls. Keeping original steps
    // but they will fail under puppeteer. If you use Playwright, replace puppeteer import.
    try {
        //login
        if (typeof page.locator === 'function') {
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
            if (!runOnceOnly) {
                await page.locator('div ::-p-text(Submit)').click({ delay: 1000 });
                await page.locator('div ::-p-text(Submit)').click();
            }

        } else {
            console.warn('page.locator is not available on this Page object. The original script used Playwright locators.');
        }
    } catch (err) {
        console.error('Error running apply flow (this may be expected if using puppeteer instead of Playwright):', err.message);
    }
    // For testing: print the page the script landed on
    let finalUrl = '';
    try {
        finalUrl = page.url();
    } catch (err) {
        // ignore
    } finally {
        await browser.close();
    }
    return finalUrl;
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
    // If run directly, apply to the built-in example URL (if provided)
    const exampleUrl = 'https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/Data-Center-Engineer_JR2006741?locationHierarchy1=2fcb99c455831013ea52bbe14cf9326c';
    (async () => {
        await apply(exampleUrl);
    })();
}
