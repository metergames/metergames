async function getGitHubData(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    return response.json();
}

async function refreshRepository(section, endpoint) {
    const data = await getGitHubData(endpoint);
    if (!isFrench && typeof data.description === "string" && data.description) {
        section.querySelector("[data-repo-description]").textContent = data.description;
    }
    if (Number.isInteger(data.stargazers_count)) {
        const stars = section.querySelector("[data-repo-stars]");
        const label = isFrench ? (data.stargazers_count === 1 ? "étoile" : "étoiles") : (data.stargazers_count === 1 ? "star" : "stars");
        stars.textContent = `${data.stargazers_count.toLocaleString(document.documentElement.lang)} ${label} · `;
        stars.hidden = false;
    }
}

async function refreshLanguages(section, endpoint) {
    const data = await getGitHubData(`${endpoint}/languages`);
    const languages = Object.entries(data)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name]) => name);
    if (languages.length) section.querySelector("[data-repo-languages]").textContent = languages.join(" · ");
}

async function refreshPullRequests(section, repository) {
    const query = encodeURIComponent(`repo:${repository} type:pr is:merged author:metergames`);
    const result = await getGitHubData(`https://api.github.com/search/issues?q=${query}&sort=updated&order=desc&per_page=4`);
    if (!Array.isArray(result.items) || !Number.isInteger(result.total_count) || result.incomplete_results) return;

    const list = section.querySelector("[data-contribution-pulls]");
    const history = section.querySelector("[data-contribution-history]");
    const recentLimit = list.childElementCount;
    const entries = new Map(Array.from(section.querySelectorAll("[data-pull-number]"), (entry) => [Number(entry.dataset.pullNumber), entry]));
    const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "medium", timeZone: "UTC" });

    for (const pull of result.items.slice().reverse()) {
        const mergedAt = new Date(pull.pull_request?.merged_at ?? "");
        if (!Number.isInteger(pull.number) || !Number.isFinite(mergedAt.getTime())) continue;

        const existing = entries.get(pull.number);
        const entry = existing || document.createElement("li");
        if (existing && !entry.hasAttribute("data-landed")) continue;

        const link = existing ? entry.querySelector("a") : document.createElement("a");
        link.href = `https://github.com/${repository}/pull/${pull.number}`;
        link.target = "_blank";
        link.rel = "noopener";
        link.lang = "en";
        link.textContent = pull.title;

        const meta = document.createElement("p");
        meta.className = "contribution-meta";
        meta.textContent = `#${pull.number} · ${isFrench ? "Fusionnée" : "Merged"} · `;
        const date = document.createElement("time");
        date.dateTime = mergedAt.toISOString();
        date.textContent = dateFormat.format(mergedAt);
        meta.append(date);

        entry.dataset.pullNumber = pull.number;
        entry.removeAttribute("data-landed");
        if (existing) {
            entry.querySelector(".contribution-meta").replaceWith(meta);
        } else {
            entry.append(link, meta);
            list.prepend(entry);
        }
    }

    if (history) history.prepend(...Array.from(list.children).slice(recentLimit));

    const listedCount = section.querySelectorAll("[data-pull-number]").length;
    const githubCount = result.total_count + section.querySelectorAll("[data-landed]").length;
    const count = Math.max(listedCount, githubCount);
    const counter = section.querySelector("[data-contribution-count]");
    counter.dataset.contributionCount = count;
    counter.textContent = `${count} ${count === 1 ? "contribution" : "contributions"}`;

    const counters = Array.from(document.querySelectorAll("[data-contribution-count]"));
    const total = counters.reduce((sum, entry) => sum + Number(entry.dataset.contributionCount), 0);
    document.querySelector("[data-contribution-total]").textContent = total.toLocaleString(document.documentElement.lang);
}

for (const section of document.querySelectorAll("[data-contribution-repo]")) {
    const repository = section.dataset.contributionRepo;
    const endpoint = `https://api.github.com/repos/${repository}`;
    // Each request can fail independently. The page already includes verified links and details.
    void Promise.allSettled([
        refreshRepository(section, endpoint),
        refreshLanguages(section, endpoint),
        refreshPullRequests(section, repository),
    ]);
}
