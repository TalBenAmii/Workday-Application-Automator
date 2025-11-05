import puppeteer from "puppeteer";
import fs from 'fs/promises';
import { EMAIL, PASS } from './information.js';
import nodemailer from 'nodemailer';
const DEBUG = process.argv.includes('--debug') || process.argv.includes('-d');
const HREFS_FILE = 'hrefs.json';
const SCRAPE_URLS = [
    'https://intel.wd1.myworkdayjobs.com/External?locations=1e4a4eb3adf1013563ba9174bf817fcd&jobFamilyGroup=dc8bf79476611087d67b36517cf17036',
    'https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite?locationHierarchy1=2fcb99c455831013ea52bbe14cf9326c&workerSubType=0c40f6bd1d8f10adf6dae42e46d44a17'
];
const SCRAPE_TIMEOUT = 30 * 1000;
const INTERVAL_MS = 60 * 1000;

main()
async function main() {
    const hrefs = await loadHrefs();
    const newHrefs = [];
    for (const SCRAPE_URL of SCRAPE_URLS) {
        const scrapedHrefs = await scrape(SCRAPE_URL);
        const existingHrefs = hrefs.map(h => h.href);
        newHrefs.push(...scrapedHrefs.filter(job => !existingHrefs.includes(job.href)));
    }
    if (newHrefs.length === 0) {
        console.log('No new href(s) found');
    }
    else {
        console.log('Found', newHrefs.length, 'new href(s)');
        for (const href of newHrefs) {
            console.log('New job:', href.href);
            hrefs.push(href);
        }
        sendEmail(newHrefs).catch(console.error);
        await saveHrefs(hrefs);
    }
    setTimeout(() => main(hrefs), INTERVAL_MS);
}
async function scrape(url) {
    console.log('Running scrape for', url);
    const browser = await puppeteer.launch({
        headless: DEBUG ? false : 'new',
        slowMo: DEBUG ? 100 : 0,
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
            const text = await page.evaluate(el => el.textContent.trim(), job);
            hrefs.push({ href, text });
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
async function loadHrefs() {
    try {
        const raw = await fs.readFile(HREFS_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (err) {
        return [];
    }
}
async function saveHrefs(hrefs) {
    await fs.writeFile(HREFS_FILE, JSON.stringify(hrefs, null, 2), 'utf8');
}
async function sendEmail(jobs) {
    let transporter = nodemailer.createTransport({
        host: "smtp.gmail.com", 
        port: 587,
        secure: false, 
        auth: {
            user: EMAIL, 
            pass: PASS, 

        },
    });

    let mailOptions = {
        from: '"NEW JOBS!" <' + EMAIL + '>', 
        to: EMAIL, 
        
        subject: `NEW JOBS! - ${new Date().toLocaleDateString()}`,
        text: jobs.map(job => `${job.text}\n${job.href}`).join('\n\n'), 
        html: jobs.map(job => `<p><strong>${job.text}</strong><br><a href="${job.href}">${job.href}</a></p>`).join(''), 
    };

    let info = await transporter.sendMail(mailOptions);
    console.log("Message sent: %s", info.messageId);
}
