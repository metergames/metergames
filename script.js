const isFrench = document.documentElement.lang.startsWith("fr");
const assetRoot = document.documentElement.dataset.assetRoot || "";
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const themeToggle = document.querySelector(".theme-toggle");
if (themeToggle) {
    const systemDark = matchMedia("(prefers-color-scheme: dark)");
    const theme = () => document.documentElement.dataset.theme || (systemDark.matches ? "dark" : "light");
    const label = () => (themeToggle.textContent = theme() === "dark" ? themeToggle.dataset.light : themeToggle.dataset.dark);
    label();
    themeToggle.hidden = false;
    systemDark.addEventListener("change", label);
    themeToggle.addEventListener("click", () => {
        const next = theme() === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        label();
        try {
            localStorage.setItem("theme", next);
        } catch {
            // The theme still works when storage is unavailable.
        }
    });
}

const header = document.querySelector(".site-header[data-follow]");
if (header) {
    let away = false;
    let turn = scrollY; // Where the visitor last changed direction.
    const move = (gone) => {
        away = gone;
        turn = scrollY;
        header.toggleAttribute("data-away", away);
    };
    const follow = () => {
        // Safari scrolls a little past both ends and back, which isn't the visitor turning around.
        const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
        const top = y <= header.offsetHeight;
        header.toggleAttribute("data-floating", y > 4);
        turn = away ? Math.max(turn, y) : Math.min(turn, y);
        if (away ? top || turn - y > 24 : !top && y - turn > 10) move(!away);
    };
    addEventListener("scroll", follow, { passive: true });
    header.addEventListener("focusin", () => move(false));
    follow();
}

/* A name that arrives as a shifted code and turns back into itself. */
for (const word of document.querySelectorAll("[data-decode]")) {
    if (calm.matches) break;
    const plain = word.dataset.decode;
    const shifted = (by) => Array.from(plain, (letter, i) => String.fromCharCode(65 + ((letter.charCodeAt(0) - 65 + Math.max(0, by - (plain.length - 1 - i))) % 26))).join("");
    let left = plain.length + 9;
    word.textContent = shifted(left);
    new IntersectionObserver(([entry], watcher) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        const turn = setInterval(() => {
            word.textContent = shifted(--left);
            if (left <= 0) clearInterval(turn);
        }, 85);
    }, { threshold: 1 }).observe(word);
}

const cipherImages = document.querySelectorAll("img[data-cipher-image]");
const themes = document.querySelector(".gallery-themes");
if (themes) {
    themes.hidden = false;
    const buttons = Array.from(themes.querySelectorAll("button"));
    for (const chosen of buttons) {
        chosen.addEventListener("click", () => {
            for (const button of buttons) button.setAttribute("aria-pressed", String(button === chosen));
            for (const image of cipherImages) {
                image.src = `${assetRoot}images/cipher/${chosen.dataset.galleryTheme}/${image.dataset.cipherImage}.webp`;
                const link = image.closest(".gallery-link");
                if (link) link.href = image.src;
            }
        });
    }
}

if (document.querySelector(".gallery-link") && typeof HTMLDialogElement !== "undefined") {
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", isFrench ? "Capture d’écran agrandie" : "Enlarged screenshot");
    dialog.innerHTML = `
        <form method="dialog">
            <button class="button" type="submit" autofocus>${isFrench ? "Fermer" : "Close"}</button>
        </form>
        <img alt="">
    `;
    const image = dialog.querySelector("img");
    document.body.append(dialog);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let source = null;
    let closing = false;
    // Where the picture itself is drawn, without the empty space beside it.
    const pictureBox = (img) => {
        const box = img.getBoundingClientRect();
        const width = Math.min(box.width, box.height * (img.naturalWidth / img.naturalHeight || 1));
        return { x: box.left + box.width / 2, y: box.top + box.height / 2, width };
    };
    const fly = (opening) => {
        const from = pictureBox(source);
        const to = pictureBox(image);
        const small = {
            transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width})`,
        };
        const big = { transform: "none" };
        return image.animate(opening ? [small, big] : [big, small], {
            duration: opening ? 420 : 300,
            easing: opening ? "cubic-bezier(.2, .85, .25, 1)" : "cubic-bezier(.4, 0, .2, 1)",
            fill: opening ? "none" : "forwards",
        });
    };

    const open = async (link) => {
        source = link.querySelector("img");
        image.src = link.href;
        image.alt = source.alt;
        image.style.opacity = "0";
        dialog.showModal();
        try { await image.decode(); } catch { /* The browser shows its own missing image. */ }
        if (!dialog.open) return;
        image.style.opacity = "";
        dialog.dataset.shown = "";
        if (calm.matches || !source.naturalWidth) return;
        source.style.visibility = "hidden";
        fly(true);
    };
    const shut = async () => {
        if (closing || !dialog.open) return;
        closing = true;
        delete dialog.dataset.shown;
        if (!calm.matches && source?.naturalWidth) {
            for (const motion of image.getAnimations()) motion.cancel();
            source.style.visibility = "hidden";
            await fly(false).finished.catch(() => {});
        }
        dialog.close();
    };

    document.addEventListener("click", (event) => {
        const link = event.target.closest(".gallery-link");
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (!dialog.open) open(link);
    });
    dialog.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
    dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        shut();
    });
    // A click anywhere puts the picture back.
    dialog.addEventListener("click", shut);
    dialog.addEventListener("close", () => {
        if (source) source.style.visibility = "";
        for (const motion of image.getAnimations()) motion.cancel();
        image.removeAttribute("src");
        delete dialog.dataset.shown;
        closing = false;
    });
}

const updates = document.querySelector(".changelog-box");
if (updates) {
    const entries = Array.from(updates.querySelectorAll(".version-entry"));
    const earlier = entries.slice(2);
    if (earlier.length > 1) {
        updates.id = "version-history";
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "button button-quiet changelog-toggle";
        toggle.lang = document.documentElement.lang;
        toggle.setAttribute("aria-controls", updates.id);
        const showHistory = (expanded) => {
            for (const entry of earlier) entry.hidden = !expanded;
            toggle.setAttribute("aria-expanded", String(expanded));
            toggle.textContent = isFrench
                ? (expanded ? "Afficher moins de versions" : `Afficher les ${entries.length} versions`)
                : (expanded ? "Show fewer versions" : `Show all ${entries.length} versions`);
        };
        showHistory(false);
        toggle.addEventListener("click", () => showHistory(toggle.getAttribute("aria-expanded") === "false"));
        updates.after(toggle);
    }
}
