const locales = require("./locales.js");

module.exports = locales.map((ui) => ({ ui, project: ui.projects.find((project) => project.slug === "pastebounce") }));
