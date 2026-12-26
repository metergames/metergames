const projects = require("./projects.json");
const frenchProjects = require("./projectsFr.json");
const copy = require("./copy.json");

const english = {
    lang: "en",
    prefix: "",
    assets: "",
    projects,
    copy: copy.en,
    work: "Projects",
    about: "About",
    resume: "Résumé",
    resumeLabel: "Résumé (PDF, opens in a new tab)",
    navLabel: "Main navigation",
    footerLabel: "Profiles and policies",
    skip: "Skip to content",
    privacy: "Privacy Policy",
    terms: "Terms of Use",
    studio: "I publish my games and apps as Meter Games.",
    switchToLight: "Light theme",
    switchToDark: "Dark theme",
    switchLabel: "Voir cette page en français",
    homeTitle: "Ryan Morov · AI tools, web apps and games",
    homeDescription: "Ryan Morov is a software developer in Montréal, working on AI and computer vision at CAE and making Tightbay, Cipher and Parker.",
    aboutDescription: "Ryan Morov’s work at CAE, education, tools and open-source contributions.",
    sourceCode: "See the code",
    launch: "To run it",
    launchSteps: "Download the ZIP, extract it, and open",
    context: "Context",
    contribution: "My work",
    stack: "Built with",
    gallery: "Screenshots",
    enlarge: "Enlarge",
    overview: "overview",
    galleryThemes: "Cipher screenshot theme",
    dark: "Dark",
    light: "Light",
    changelog: "Update log",
};

const french = {
    lang: "fr-CA",
    fr: true,
    prefix: "fr/",
    assets: "../",
    projects: projects.map((project) => {
        const translated = frenchProjects[project.slug];
        return {
            ...project,
            ...translated,
            action: project.action && { ...project.action, label: translated.actionLabel },
            notes: project.notes.map((note, index) => {
                const translation = translated.notes[index];
                return {
                    ...note,
                    ...translation,
                    link: note.link && { ...note.link, label: translation.linkLabel },
                };
            }),
            slides: project.slides?.map((slide, index) => ({ ...slide, ...translated.slides[index] })),
            gallery: project.gallery?.map((shot, index) => ({ ...shot, ...translated.gallery[index] })),
        };
    }),
    copy: copy["fr-CA"],
    work: "Projets",
    about: "À propos",
    resume: "CV",
    resumeLabel: "CV (PDF, s’ouvre dans un nouvel onglet)",
    navLabel: "Navigation principale",
    footerLabel: "Profils et politiques",
    skip: "Aller au contenu",
    privacy: "Politique de confidentialité",
    terms: "Conditions d’utilisation",
    studio: "Je publie mes jeux et mes applications sous le nom Meter Games.",
    switchToLight: "Thème clair",
    switchToDark: "Thème sombre",
    switchLabel: "View this page in English",
    homeTitle: "Ryan Morov · Outils d’IA, applications Web et jeux",
    homeDescription: "Ryan Morov développe des logiciels à Montréal. Il travaille en IA et en vision par ordinateur chez CAE et a créé Tightbay, Cipher et Parker.",
    aboutDescription: "Le travail de Ryan Morov chez CAE, ses études, ses outils et ses contributions à des logiciels libres.",
    sourceCode: "Voir le code",
    launch: "Pour lancer l’application",
    launchSteps: "Téléchargez le fichier ZIP, extrayez son contenu, puis ouvrez",
    context: "Contexte",
    contribution: "Mon travail",
    stack: "Technologies",
    gallery: "Captures d’écran",
    enlarge: "Agrandir",
    overview: "aperçu",
    galleryThemes: "Thème des captures de Cipher",
    dark: "Sombre",
    light: "Clair",
    changelog: "Notes de version (anglais)",
};

module.exports = [english, french];
