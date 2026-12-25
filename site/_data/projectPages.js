const locales = require("./locales.js");

// Cipher and Tightbay have their own pages in cipher.njk and tightbay.njk.
module.exports = locales.flatMap((ui) => ui.projects
    .filter((project) => !["cipher", "tightbay"].includes(project.slug))
    .map((project) => ({ ui, project })));
