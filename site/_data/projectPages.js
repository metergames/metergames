const locales = require("./locales.js");

module.exports = locales.flatMap((ui) => ui.projects.map((project) => ({ ui, project })));
