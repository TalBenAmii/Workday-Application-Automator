import { scrape, defaultUrl } from './scrape.js';
import { apply } from './apply.js';
import fs from 'fs/promises';
import path from 'path';

const HREFS_FILE = path.resolve(process.cwd(), 'hrefs.json');
const INTERVAL_MS = 60_000; // default 60s for quicker testing

watch();


async function watch() {

    try {
        await runOnce(defaultUrl);
    } catch (err) {
        console.error('Watcher error during interval run:', err.message || err);
    }
    setTimeout(() =>
        watch
        , INTERVAL_MS);
}

async function loadSaved() {
    try {
        const raw = await fs.readFile(HREFS_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (err) {
        return [];
    }
}

async function saveSaved(arr) {
    await fs.writeFile(HREFS_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

async function runOnce(url = defaultUrl) {
    console.log('Running scrape for', url);
    const scraped = await scrape(url);
    const saved = await loadSaved();
    const savedSet = new Set(saved);

    const newHrefs = scraped.filter(h => !savedSet.has(h));

    if (newHrefs.length === 0) {
        console.log('No new hrefs found');
        return { newHrefs: [], saved };
    }

    console.log('Found', newHrefs.length, 'new href(s)');

    for (const href of newHrefs) {
        try {
            console.log('Running apply for new href:', href);
            const final = await apply(href);
            console.log('Apply finished, landed on:', final);
        } catch (err) {
            console.error('Error applying for', href, err.message || err);
        }
        saved.push(href);
    }

    await saveSaved(saved);
    return { newHrefs, saved };
}

export default { runOnce, watch };
