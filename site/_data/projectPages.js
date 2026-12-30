const locales = require("./locales.js");

// Tightbay, Cipher, Parker and PasteBounce have pages of their own.
module.exports = locales.flatMap((ui) => ui.projects
    .filter((project) => !["tightbay", "cipher", "parker", "pastebounce"].includes(project.slug))
    .map((project) => ({ ui, project })));
