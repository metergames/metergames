const { createHash } = require("node:crypto");
const { readFileSync } = require("node:fs");

module.exports = function (eleventyConfig) {
    const assets = ["style.css", "script.js", "home.css", "tightbay.css", "tightbay.js", "cipher.css", "cipher.js", "parker.css", "parker.js", "pastebounce.css", "meter-games.css", "about.css", "contributions.js"];
    for (const asset of ["images", "fonts", "ryan-morov-resume.pdf", "app-ads.txt", ...assets]) {
        eleventyConfig.addPassthroughCopy(asset);
    }

    for (const watched of assets) eleventyConfig.addWatchTarget(`./${watched}`);
    eleventyConfig.addFilter("assetVersion", (path) =>
        createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 12));

    eleventyConfig.addFilter("localeRoute", (url, prefix = "") => {
        const route = url.replace(/^\/(?:fr\/)?/, "").replace(/(?:^|\/)index\.html$|\.html$/g, "");
        return `/${prefix}${route}`;
    });
    // "Tightbay, a daily trailer parking game"
    eleventyConfig.addFilter("pageTitle", ({ name, tagline }) => `${name}, ${tagline[0].toLowerCase()}${tagline.slice(1)}`);
    // 19809 becomes 19.8k in English and 19,8 k in French.
    eleventyConfig.addFilter("shortCount", (count, language) =>
        new Intl.NumberFormat(language, { notation: "compact", maximumFractionDigits: 1 }).format(count).replace("K", "k"));
    eleventyConfig.addFilter("localCount", (count, language) => count.toLocaleString(language));
    eleventyConfig.addFilter("localDate", (date, language) => {
        return new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
    });

    for (const name of ["mona-sans", "jetbrains-mono"]) {
        const packagePath = `node_modules/@fontsource-variable/${name}`;
        eleventyConfig.addPassthroughCopy({
            [`${packagePath}/files/${name}-latin-wght-normal.woff2`]: `fonts/${name}.woff2`,
            [`${packagePath}/LICENSE`]: `fonts/${name}-LICENSE.txt`,
        });
    }

    return {
        dir: { input: "site", output: "_site" },
        templateFormats: ["njk"],
    };
};
