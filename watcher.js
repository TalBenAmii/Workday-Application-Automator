import { scrape, defaultUrl } from './scrape.js';
import { apply } from './apply.js';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const HREFS_FILE = path.resolve(process.cwd(), 'hrefs.json');
const INTERVAL_MS = Number(process.env.WATCH_INTERVAL_MS) || 60_000; // default 60s for quicker testing

// Only start watching if this is the main module
const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] === __filename) {
    console.log('watcher.js started (main):', new Date().toISOString(), 'PID:', process.pid);
    watch();
}


async function watch() {
    const runOnceOnly = process.argv.includes('once');
    try {
        await runOnce(defaultUrl);
    } catch (err) {
        console.error('Watcher initial run error:', err.message || err);
    }
    if (runOnceOnly) return;

    console.log(`Starting periodic watcher, interval ${INTERVAL_MS}ms`);
    // Log memory usage every interval
    const startHeap = process.memoryUsage();
    console.log('Initial memory:', JSON.stringify(startHeap));

    setInterval(async () => {
        try {
            await runOnce(defaultUrl);
            // Log current memory usage and diff from start
            const currentHeap = process.memoryUsage();
            const heapDiff = {
                rss: (currentHeap.rss - startHeap.rss) / 1024 / 1024,
                heapTotal: (currentHeap.heapTotal - startHeap.heapTotal) / 1024 / 1024,
                heapUsed: (currentHeap.heapUsed - startHeap.heapUsed) / 1024 / 1024
            };
            console.log('Memory diff (MB):', JSON.stringify(heapDiff));

            // Force garbage collection if available (requires --expose-gc)
            if (global.gc) {
                global.gc();
                console.log('Garbage collection triggered');
            }
        } catch (err) {
            console.error('Watcher error during interval run:', err.message || err);
        }
    }, INTERVAL_MS);
}

function sleep(time) {
    return new Promise((resolve) => setTimeout(resolve, time));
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
