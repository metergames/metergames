const locales = require("./locales.js");

// Tightbay, Cipher and Parker have pages of their own.
module.exports = locales.flatMap((ui) => ui.projects
    .filter((project) => !["tightbay", "cipher", "parker"].includes(project.slug))
    .map((project) => ({ ui, project })));
