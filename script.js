const isFrench = document.documentElement.lang.startsWith("fr");
const assetRoot = document.documentElement.dataset.assetRoot || "";
const themeToggle = document.querySelector(".theme-toggle");
const updateThemeLabel = () => {
    themeToggle.textContent = document.documentElement.dataset.theme === "light"
        ? themeToggle.dataset.switchToDark
        : themeToggle.dataset.switchToLight;
};
updateThemeLabel();
themeToggle.hidden = false;
themeToggle.addEventListener("click", () => {
    const theme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    updateThemeLabel();
    document.querySelector('meta[name="theme-color"]').content = theme === "light" ? "#f3f4f7" : "#101116";
    try {
        localStorage.setItem("theme", theme);
    } catch {
        // The theme still works when storage is unavailable.
    }
});

for (const controls of document.querySelectorAll("[data-panel-controls]")) {
    const picks = Array.from(controls.querySelectorAll("a[aria-controls]"), (link) => ({
        link,
        panel: document.getElementById(link.getAttribute("aria-controls")),
    }));
    const selectPanel = (selected) => {
        for (const { link, panel } of picks) {
            const active = link === selected.link;
            if (active) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
            panel.hidden = !active;
        }
    };

    selectPanel(picks.find(({ panel }) => location.hash === `#${panel.id}`) || picks[0]);
    for (const pick of picks) {
        pick.link.addEventListener("click", (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            selectPanel(pick);
        });
    }
}

const projectFilters = document.querySelector(".project-filters");
if (projectFilters) {
    const buttons = Array.from(projectFilters.querySelectorAll("[data-project-filter]"));
    const cards = document.querySelectorAll("[data-project-kind]");
    for (const chosen of buttons) {
        chosen.addEventListener("click", () => {
            const filter = chosen.dataset.projectFilter;
            for (const button of buttons) button.setAttribute("aria-pressed", String(button === chosen));
            for (const card of cards) card.hidden = filter !== "all" && card.dataset.projectKind !== filter;
        });
    }
}

const walkthrough = document.querySelector("[data-walkthrough]");
if (walkthrough) {
    const delay = 6000;
    const swipeDuration = 680;
    const track = walkthrough.querySelector(".walkthrough-slides");
    const slides = Array.from(track.children);
    const pagination = walkthrough.querySelector(".slide-steps");
    const steps = Array.from(pagination.querySelectorAll("[data-slide-step]"));
    const fills = steps.map((step) => ({
        body: step.querySelector(".slide-progress-body"),
        start: step.querySelector(".slide-progress-start"),
        end: step.querySelector(".slide-progress-end"),
    }));
    const labels = steps.map((step) => step.getAttribute("aria-label"));
    const capTravel = "translateX(calc(var(--progress-width) - var(--dot-size)))";
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = matchMedia("(hover: hover)");
    let active = -1;
    let paused = false;
    let onScreen = typeof IntersectionObserver === "undefined";
    let countdown = [];
    let frame = 0;
    let bridge;
    let departingStep;

    const clampIndex = (index) => Math.max(0, Math.min(index, slides.length - 1));
    const visibleIndex = () => clampIndex(Math.round(track.scrollLeft / track.clientWidth));
    const stopProgress = () => {
        for (const animation of countdown) {
            if (animation.playState === "running") animation.pause();
        }
    };
    const updateLabels = () => {
        const action = paused
            ? (isFrench ? "Reprendre le diaporama" : "Resume slideshow")
            : (isFrench ? "Mettre le diaporama en pause" : "Pause slideshow");
        steps.forEach((step, index) => {
            const describesPlayback = index === active && !reducedMotion.matches;
            step.setAttribute("aria-label", describesPlayback ? `${labels[index]} · ${action}` : labels[index]);
            step.title = describesPlayback ? action : labels[index];
        });
        pagination.classList.toggle("is-paused", paused);
    };
    const showPosition = (index) => {
        if (active === index) return;
        if (slides[active]?.contains(document.activeElement)) track.focus({ preventScroll: true });
        stopProgress();
        if (countdown.length) countdown[0].onfinish = null;
        active = index;
        slides.forEach((slide, i) => {
            slide.inert = i !== index;
            steps[i].setAttribute("aria-pressed", String(i === index));
        });
        updateLabels();

        const { body, start, end } = fills[index];
        // Leave the previous fill in place while its track fades out.
        for (const part of [body, start, end]) {
            for (const animation of part.getAnimations()) animation.cancel();
        }
        const timing = { duration: delay, fill: "both" };
        const bodyFrames = [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }];
        const endFrames = [{ transform: "translateX(0) scale(1)" }, { transform: `${capTravel} scale(1)` }];
        countdown = [];
        if (index === steps.length - 1) {
            // A dot is two fifths of the short rail, so its right edge travels at a constant speed.
            const dotOffset = .4;
            bodyFrames[0].offset = dotOffset;
            bodyFrames.unshift({ transform: "scaleX(0)", offset: 0 });
            endFrames[0].offset = dotOffset;
            endFrames.unshift({ transform: "translateX(0) scale(0)", offset: 0 });
            countdown.push(start.animate([
                { transform: "scale(0)", offset: 0 },
                { transform: "scale(1)", offset: dotOffset },
                { transform: "scale(1)", offset: 1 },
            ], timing));
        }
        countdown.unshift(body.animate(bodyFrames, timing), end.animate(endFrames, timing));
        stopProgress();
        countdown[0].onfinish = schedule;
    };

    const canAdvance = () => (
        slides.length > 1 && onScreen && !paused && !reducedMotion.matches && !frame && !document.hidden
        && !(canHover.matches && walkthrough.matches(":hover"))
        && !walkthrough.querySelector(":focus-visible")
        && !document.querySelector(".lightbox[open]")
    );
    const schedule = () => {
        if (!canAdvance()) {
            stopProgress();
        } else if (countdown[0].playState === "finished") {
            moveTo((active + 1) % slides.length, true);
        } else if (countdown[0].playState === "paused") {
            for (const animation of countdown) animation.play();
        }
    };

    const stopMotion = () => {
        cancelAnimationFrame(frame);
        frame = 0;
        steps[active]?.removeAttribute("data-arriving");
        departingStep?.removeAttribute("data-handoff");
        departingStep = null;
        if (bridge) {
            track.scrollLeft = slides[active].offsetLeft;
            bridge.remove();
            bridge = null;
        }
        delete track.dataset.moving;
    };

    const moveTo = (index, autoplay = false) => {
        if (index === active) return;
        const from = active;
        const wrap = autoplay && index === 0;
        stopMotion();
        showPosition(index);
        if (reducedMotion.matches) {
            track.scrollLeft = slides[index].offsetLeft;
            return;
        }

        steps[index].dataset.arriving = "";
        if (autoplay && !wrap) {
            departingStep = steps[from];
            departingStep.dataset.handoff = "";
            const { body, start } = fills[from];
            const timing = { duration: 460, easing: "cubic-bezier(.3, .05, .35, 1)", fill: "forwards" };
            body.animate([
                { transform: "translateX(0%) scaleX(1)" },
                { transform: "translateX(100%) scaleX(0)" },
            ], timing);
            start.animate([{ transform: "translateX(0)" }, { transform: capTravel }], timing);
        }

        if (wrap) {
            // Slide forward into a temporary copy, then settle on the real first slide.
            bridge = slides[0].cloneNode(true);
            bridge.removeAttribute("id");
            bridge.removeAttribute("aria-labelledby");
            bridge.querySelector("[id]").removeAttribute("id");
            bridge.inert = true;
            track.append(bridge);
        }

        track.dataset.moving = "";
        const start = track.scrollLeft;
        const end = (bridge || slides[index]).offsetLeft;
        const startedAt = performance.now();
        const slideFrame = (now) => {
            const fraction = Math.min(1, (now - startedAt) / swipeDuration);
            const eased = 1 - (1 - fraction) ** 3;
            track.scrollLeft = start + (end - start) * eased;
            if (fraction < 1) {
                frame = requestAnimationFrame(slideFrame);
                return;
            }
            stopMotion();
            schedule();
        };
        frame = requestAnimationFrame(slideFrame);
    };

    track.tabIndex = 0;
    const linkedSlide = slides.findIndex((slide) => `#${slide.id}` === location.hash);
    if (linkedSlide >= 0) track.scrollLeft = slides[linkedSlide].offsetLeft;
    showPosition(linkedSlide >= 0 ? linkedSlide : visibleIndex());

    if (typeof IntersectionObserver !== "undefined") {
        new IntersectionObserver(([entry]) => {
            onScreen = entry.intersectionRatio >= 0.15;
            schedule();
        }, { threshold: 0.15 }).observe(track);
    }

    track.addEventListener("scroll", () => {
        if (frame || !track.clientWidth) return;
        showPosition(visibleIndex());
        schedule();
    }, { passive: true });
    for (const type of ["pointerdown", "wheel"]) {
        track.addEventListener(type, () => {
            stopProgress();
            if (frame) stopMotion();
        }, { passive: true });
    }
    for (const type of ["pointerenter", "pointerleave", "pointerup", "pointercancel"]) {
        walkthrough.addEventListener(type, () => requestAnimationFrame(schedule));
    }
    for (const type of ["focusin", "focusout"]) {
        document.addEventListener(type, () => requestAnimationFrame(schedule));
    }
    document.addEventListener("visibilitychange", schedule);
    document.addEventListener("close", schedule, true);
    reducedMotion.addEventListener("change", () => {
        updateLabels();
        schedule();
    });

    steps.forEach((step, index) => {
        step.addEventListener("click", () => {
            if (index === active) {
                if (reducedMotion.matches) return;
                paused = !paused;
                updateLabels();
                schedule();
                return;
            }
            moveTo(index);
        });
    });
    walkthrough.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        moveTo(clampIndex(active + (event.key === "ArrowLeft" ? -1 : 1)));
    });
    schedule();
}

const cipherImages = document.querySelectorAll("img[data-cipher-image]");
if (cipherImages.length) {
    const themes = document.querySelector(".gallery-themes");
    const setScreens = (theme) => {
        for (const image of cipherImages) {
            const source = `${assetRoot}images/cipher/${theme}/${image.dataset.cipherImage}.webp`;
            if (image.getAttribute("src") !== source) image.src = source;
            const link = image.closest(".gallery-link");
            if (link) link.href = source;
        }
        for (const button of themes?.querySelectorAll("button") ?? []) {
            button.setAttribute("aria-pressed", String(button.dataset.galleryTheme === theme));
        }
    };
    // A preview choice is local to this page. Changing the site theme resynchronizes it.
    const matchSite = () => setScreens(document.documentElement.dataset.theme || "dark");
    matchSite();
    themeToggle.addEventListener("click", matchSite);
    if (themes) {
        themes.hidden = false;
        for (const button of themes.querySelectorAll("button")) {
            button.addEventListener("click", () => setScreens(button.dataset.galleryTheme));
        }
    }
}

const cipherShots = document.querySelector(".cipher-shots");
if (cipherShots) {
    const controls = document.querySelector(".cipher-paging");
    const previous = controls.querySelector('[data-direction="prev"]');
    const next = controls.querySelector('[data-direction="next"]');
    const count = controls.querySelector("span");
    const cards = Array.from(cipherShots.children);
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
    const pageSize = () => Number(getComputedStyle(cipherShots).getPropertyValue("--columns"));
    const update = () => {
        const size = pageSize();
        const first = Math.max(0, Math.min(Math.round(cipherShots.scrollLeft / step()), cards.length - size));
        const last = first + size;
        const label = `${first + 1}${size > 1 ? "–" + last : ""} / ${cards.length}`;
        if (count.textContent !== label) {
            count.textContent = label;
            cards.forEach((card, i) => card.toggleAttribute("data-preview", i < first || i >= last));
        }
        previous.disabled = cipherShots.scrollLeft < 1;
        next.disabled = cipherShots.scrollLeft + cipherShots.clientWidth >= cipherShots.scrollWidth - 1;
    };
    const move = (by) => cipherShots.scrollBy({ left: by * step() });
    previous.addEventListener("click", () => move(-pageSize()));
    next.addEventListener("click", () => move(pageSize()));
    cipherShots.addEventListener("keydown", (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        const target = event.key === "ArrowLeft" ? "previousElementSibling" : "nextElementSibling";
        const card = event.target.closest("figure")?.[target];
        if (card) {
            event.preventDefault();
            card.querySelector("a").focus({ preventScroll: true });
            card.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
    });
    // A wheel turn over the screenshots moves through them, one per notch. A turn that
    // started elsewhere on the page keeps scrolling the page, and so does one past either end.
    let lastWheel = 0;
    let fresh = true;
    let turning = false;
    let turned = 0;
    let target = 0;
    window.addEventListener("wheel", (event) => {
        fresh = event.timeStamp - lastWheel > 220;
        lastWheel = event.timeStamp;
    }, { capture: true, passive: true });
    cipherShots.addEventListener("wheel", (event) => {
        const box = cards[0].querySelector(".gallery-link").getBoundingClientRect();
        const over = event.clientY <= box.bottom;
        const inView = box.top > -box.height * 0.2 && box.top < window.innerHeight * 0.6;
        const left = cipherShots.scrollLeft;
        const room = event.deltaY > 0 ? left + cipherShots.clientWidth < cipherShots.scrollWidth - 1 : left > 1;
        if (fresh) {
            turning = over && inView && room;
            turned = 0;
            target = Math.round(left / step());
        }
        if (!turning || !over || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        event.preventDefault();
        turned += event.deltaY * (event.deltaMode ? 40 : 1);
        const cardsTurned = Math.trunc(turned / 60);
        if (!cardsTurned) return;
        turned = 0;
        target = Math.max(0, Math.min(target + Math.sign(cardsTurned), cards.length - pageSize()));
        cipherShots.scrollTo({ left: target * step() });
    }, { passive: false });

    // Touch and trackpads scroll natively. This gives a mouse the same drag.
    let drag = null;
    let settling = 0;
    cipherShots.addEventListener("dragstart", (event) => event.preventDefault());
    cipherShots.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        drag = { x: event.clientX, left: cipherShots.scrollLeft, speed: 0, at: event.timeStamp, last: event.clientX, moved: false };
    });
    window.addEventListener("pointermove", (event) => {
        if (!drag) return;
        if (!drag.moved) {
            if (Math.abs(event.clientX - drag.x) < 6) return;
            drag.moved = true;
            clearTimeout(settling);
            cipherShots.dataset.dragging = "";
        }
        const elapsed = Math.max(1, event.timeStamp - drag.at);
        drag.speed = drag.speed * 0.6 + ((event.clientX - drag.last) / elapsed) * 0.4;
        drag.at = event.timeStamp;
        drag.last = event.clientX;
        cipherShots.scrollLeft = drag.left - (event.clientX - drag.x);
    });
    const drop = (event) => {
        const { moved, speed, at } = drag ?? {};
        drag = null;
        if (!moved) return;
        // A drag ends on a screenshot without opening it.
        window.addEventListener("click", (click) => {
            click.preventDefault();
            click.stopPropagation();
        }, { capture: true, once: true, signal: AbortSignal.timeout(80) });
        const throwBy = event.timeStamp - at < 80 ? speed * 220 : 0;
        const card = Math.max(0, Math.min(Math.round((cipherShots.scrollLeft - throwBy) / step()), cards.length - pageSize()));
        cipherShots.dataset.dragging = "settling";
        cipherShots.scrollTo({ left: card * step() });
        settling = setTimeout(() => delete cipherShots.dataset.dragging, 700);
    };
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);

    controls.hidden = false;
    cipherShots.addEventListener("scroll", update, { passive: true });
    new ResizeObserver(update).observe(cipherShots);
    update();
}

if (document.querySelector(".gallery-link") && typeof HTMLDialogElement !== "undefined") {
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";
    dialog.setAttribute("aria-label", isFrench ? "Capture d’écran agrandie" : "Enlarged screenshot");
    dialog.innerHTML = `
        <form method="dialog">
            <button class="button button-outline" type="submit" autofocus>${isFrench ? "Fermer" : "Close"}</button>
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
        if (still.matches || !source.naturalWidth) return;
        source.style.visibility = "hidden";
        fly(true);
    };
    const shut = async () => {
        if (closing || !dialog.open) return;
        closing = true;
        delete dialog.dataset.shown;
        if (!still.matches && source?.naturalWidth) {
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
    dialog.querySelector("form").addEventListener("submit", (event) => {
        event.preventDefault();
        shut();
    });
    dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        shut();
    });
    if (cipherShots) {
        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) shut();
        });
    }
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
    const earlier = entries.slice(5);
    if (earlier.length > 1) {
        updates.id = "version-history";
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "button button-outline changelog-toggle";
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
