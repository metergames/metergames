import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";

const contributionFile = new URL("../site/_data/contributions.json", import.meta.url);
const repositories = JSON.parse(readFileSync(contributionFile, "utf8"));

async function searchGitHub(query) {
    const request = () => fetch(`https://api.github.com/search/issues?${query}`, {
        headers: { Accept: "application/vnd.github+json", "User-Agent": "metergames-contribution-sync" },
        signal: AbortSignal.timeout(15_000),
    });
    const response = await request();
    const retryAfter = response.headers.get("retry-after");
    const rateLimited = response.status === 429 || (response.status === 403 &&
        (retryAfter !== null || response.headers.get("x-ratelimit-remaining") === "0"));
    if (!rateLimited) return response;

    const reset = response.headers.get("x-ratelimit-reset");
    const resetIn = reset ? Number(reset) - Date.now() / 1000 : 60;
    const seconds = retryAfter === null ? resetIn : Number(retryAfter);
    if (!Number.isFinite(seconds) || seconds > 60) return response;

    console.log("GitHub search is rate-limited. Waiting for the rate limit to reset.");
    await response.body?.cancel();
    await setTimeout((Math.max(0, seconds) + 1) * 1000);
    return request();
}

async function findMergedPulls(repository, since) {
    const pageSize = 100;
    const query = new URLSearchParams({
        q: `repo:${repository} type:pr is:merged author:metergames merged:>=${since}`,
        sort: "created",
        order: "asc",
        per_page: String(pageSize),
    });
    const pulls = new Map();

    for (let page = 1; ; page++) {
        query.set("page", String(page));
        const response = await searchGitHub(query);
        if (!response.ok) throw new Error(`GitHub search for ${repository} returned HTTP ${response.status}.`);

        const { items, total_count: total, incomplete_results: incomplete } = await response.json();
        if (incomplete || !Array.isArray(items) || !Number.isInteger(total) || total < 0 || total > 1000) {
            throw new Error(`GitHub search did not return a complete result for ${repository}.`);
        }

        for (const { number, title, pull_request: pull } of items) {
            if (!Number.isInteger(number) || typeof title !== "string" || !Number.isFinite(Date.parse(pull?.merged_at))) {
                throw new Error(`GitHub search returned an invalid merged PR for ${repository}.`);
            }
            pulls.set(number, { number, title, mergedAt: pull.merged_at });
        }

        if (page * pageSize >= total) {
            if (pulls.size !== total) throw new Error(`GitHub search results changed during pagination for ${repository}. Run the sync again.`);
            return [...pulls.values()];
        }
    }
}

// A star count is worth a new version of the site once it has moved by about 5%.
async function findStars({ repository, stars }) {
    try {
        const response = await fetch(`https://api.github.com/repos/${repository}`, {
            headers: { Accept: "application/vnd.github+json", "User-Agent": "metergames-contribution-sync" },
            signal: AbortSignal.timeout(15_000),
        });
        const { stargazers_count: now } = response.ok ? await response.json() : {};
        if (Number.isInteger(now)) return { now, moved: !stars || Math.abs(now - stars) >= Math.max(5, stars * 0.05) };
    } catch {
        // The saved number stays until the next run.
    }
    console.log(`${repository}: no star count this time.`);
    return { now: stars, moved: false };
}

let addedCount = 0;
for (const repo of repositories) {
    // Include the most recent saved day so PRs merged later that day are picked up.
    const since = repo.pulls.map(({ date }) => date).sort().at(-1);
    if (!since) continue;

    const savedNumbers = new Set(repo.pulls.map(({ number }) => number));
    const matches = await findMergedPulls(repo.repository, since);
    const added = matches
        .filter(({ number }) => !savedNumbers.has(number))
        .map(({ number, title, mergedAt }) => ({ number, title, date: mergedAt.slice(0, 10) }));
    if (!added.length) continue;

    if (added.some(({ number }) => number === repo.other)) delete repo.other;
    const mergeTimes = new Map(matches.map(({ number, mergedAt }) => [number, mergedAt]));
    repo.pulls.push(...added);
    repo.pulls.sort((a, b) => (mergeTimes.get(b.number) ?? b.date).localeCompare(mergeTimes.get(a.number) ?? a.date));
    addedCount += added.length;
    console.log(`${repo.repository}: added ${added.map(({ number }) => `#${number}`).join(", ")}`);
}

const stars = await Promise.all(repositories.map(findStars));
const moved = stars.some((count) => count.moved);
if (addedCount || moved) {
    repositories.forEach((repo, i) => { repo.stars = stars[i].now; });
    // Keep language arrays and PR entries on one line to match the checked-in data.
    const formatted = JSON.stringify(repositories, null, 2)
        .replace(/^(    "languages": \[)\n([\s\S]*?)^    \]/gm,
            (_, start, entries) => `${start}${entries.trim().replace(/\n\s*/g, " ")}]`)
        .replace(/^      \{\n([\s\S]*?)^      \}/gm,
            (_, fields) => `      { ${fields.trim().replace(/\n\s*/g, " ")} }`);
    writeFileSync(contributionFile, `${formatted}\n`);
}
console.log(`Added ${addedCount} merged PR${addedCount === 1 ? "" : "s"}.${moved ? " Updated the star counts." : ""}`);
