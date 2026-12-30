// The PasteBounce page shows pictures that live on the PasteBounce site and links to the Windows
// download on GitHub. This reads the live page and fails if one of them can't be opened any more.
import { setTimeout } from "node:timers/promises";

const pages = ["https://ryan.morov.ca/pastebounce/", "https://ryan.morov.ca/fr/pastebounce/"];
const used = /(?:src|srcset|href)="(https:\/\/(?:metergames\.github\.io|github\.com\/metergames)\/pastebounce[^"]*)"/g;

async function open(url) {
    let problem;
    for (let attempt = 1; attempt <= 3; attempt++) {
        if (attempt > 1) await setTimeout(10_000);
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
            if (response.ok) return response;
            problem = `answered ${response.status}`;
            await response.body?.cancel();
        } catch (error) {
            problem = error.message;
        }
    }
    throw new Error(problem);
}

async function check(url) {
    const response = await open(url);
    const type = response.headers.get("content-type") ?? "";
    const { byteLength } = await response.arrayBuffer();
    if (/\.(png|gif|svg|webp|jpe?g)$/.test(url) && !type.startsWith("image/")) throw new Error(`is not a picture (${type})`);
    if (byteLength === 0) throw new Error("is empty");
    return `${Math.round(byteLength / 1024)} KB`;
}

const addresses = new Set(pages);
for (const page of pages) {
    const html = await open(page).then((response) => response.text()).catch(() => "");
    for (const [, address] of html.matchAll(used)) addresses.add(address);
}

let missing = 0;
await Promise.all([...addresses].map(async (address) => {
    try {
        console.log(`OK       ${address} (${await check(address)})`);
    } catch (error) {
        missing++;
        console.log(`::error title=Missing on the PasteBounce page::${address} ${error.message}`);
    }
}));

// A page without its pictures or download would otherwise pass with nothing to check.
if (![...addresses].some((address) => address.endsWith(".exe")) || ![...addresses].some((address) => address.endsWith(".png"))) {
    missing++;
    console.log("::error title=PasteBounce page changed::The page no longer has its pictures or the Windows download.");
}
console.log(missing ? `${missing} problem(s) found.` : "Everything on the page still opens.");
process.exitCode = missing ? 1 : 0;
