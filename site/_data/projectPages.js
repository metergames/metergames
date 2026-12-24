const locales = require("./locales.js");

// Cipher has its own page in cipher.njk.
module.exports = locales.flatMap((ui) => ui.projects
    .filter((project) => project.slug !== "cipher")
    .map((project) => ({ ui, project })));
