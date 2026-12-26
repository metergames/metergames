const contributions = require("./contributions.json");
const projects = require("./openSource.json");

// The daily sync rewrites contributions.json, so names and descriptions live in openSource.json.
module.exports = contributions
    .map((repo) => ({ ...repo, name: repo.repository.split("/")[1], ...projects[repo.repository] }))
    .sort((a, b) => b.pulls.length - a.pulls.length || a.name.localeCompare(b.name));
