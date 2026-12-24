const moving = document.documentElement.classList.contains("moving");
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const span = (value, from, to) => clamp((value - from) / (to - from));
const ease = (value) => value * value * (3 - 2 * value);
const mix = (from, to, share) => from + (to - from) * share;
const find = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => Array.from(root.querySelectorAll(query));
const letterAt = (value) => String.fromCharCode(65 + (((value % 26) + 26) % 26));

/* Letters that turn like a combination lock. Each reel shows its own letter plus a shift, which can be a fraction. */
const letterWidths = new Map();
class Reels {
    constructor(root) {
        this.root = root;
        this.code = root.dataset.code;
        this.shifts = Array.from(this.code, () => Number(root.dataset.shift));
        const word = document.createElement("span");
        word.setAttribute("aria-hidden", "true");
        word.style.display = "flex";
        this.reels = Array.from(this.code, (letter) => {
            const reel = document.createElement("span");
            reel.className = "reel";
            if (letter === " ") reel.style.width = ".32em";
            else reel.append(...[0, 1, 2].map(() => document.createElement("span")));
            word.append(reel);
            return reel;
        });
        root.replaceChildren(word);
        this.measure();
        document.fonts?.ready.then(() => this.measure());
    }

    measure() {
        const probe = document.createElement("span");
        probe.style.cssText = "position:absolute;visibility:hidden;font-size:100px";
        this.root.append(probe);
        for (let i = 0; i < 26; i++) {
            probe.textContent = letterAt(i);
            letterWidths.set(letterAt(i), probe.getBoundingClientRect().width / 100);
        }
        probe.remove();
        this.draw(this.shifts, this.ghost ?? 0);
    }

    // The letters above and below show through while a reel is turning.
    draw(shifts, ghost = 0) {
        this.shifts = shifts;
        this.ghost = ghost;
        this.reels.forEach((reel, i) => {
            if (this.code[i] === " ") return;
            const value = this.code.charCodeAt(i) - 65 + shifts[i];
            const base = Math.round(value);
            const turned = value - base;
            const near = turned < 0 ? base - 1 : base + 1;
            const width = mix(letterWidths.get(letterAt(base)), letterWidths.get(letterAt(near)), Math.abs(turned));
            reel.style.width = `${(width - 0.045).toFixed(3)}em`;
            Array.from(reel.children).forEach((face, k) => {
                const away = k - 1 - turned;
                const letter = letterAt(base + k - 1);
                if (face.textContent !== letter) face.textContent = letter;
                const flat = clamp(1 - Math.abs(away) * 1.04);
                face.style.opacity = Math.max(flat, ghost * clamp(1.6 - Math.abs(away)) * 0.2).toFixed(3);
                face.style.transform = `translate(-50%, ${(away * 0.86).toFixed(3)}em) scaleY(${(1 - Math.abs(away) * 0.24).toFixed(3)})`;
            });
        });
    }
}

const title = new Reels(find("#cipher-title"));
if (!moving) title.draw([0, 0, 0, 0, 0, 0]);

// A phone's address bar changes the window height while scrolling. The pinned scenes keep their size, so they are the measure.
const view = { w: 0, h: 0 };
const measureView = () => {
    view.w = document.documentElement.clientWidth;
    view.h = moving ? find(".pin").offsetHeight : innerHeight;
};
measureView();
addEventListener("resize", measureView);
const narrow = () => view.w <= 760;
const show = (element, opacity, transform) => {
    element.style.opacity = opacity.toFixed(3);
    element.style.visibility = opacity > 0.001 ? "visible" : "hidden";
    if (transform !== undefined) element.style.transform = transform;
};

/* First the word turns into place, then the phone rises, spins from screen to screen and opens onto the sea. */
function stageScene(root) {
    const hero = find(".hero", root);
    const word = find("h1", root);
    const below = find(".hero-below", root);
    const shift = find(".hero-shift b", root);
    const phone = find(".phone", root);
    const front = find(".phone-front", root);
    const night = find(".phone-night", root);
    const curtain = find(".curtain", root);
    const washes = all(".washes i", root);
    const features = all(".feature", root);
    const screens = features.map((feature) => find("img", feature));
    front.prepend(...screens);
    // Decoded ahead of time, so the first spin doesn't stutter.
    for (const screen of screens) screen.decode().catch(() => {});
    const faces = [...screens, night];
    const slot = 0.92;
    const begin = 1.95;
    const end = begin + slot * features.length;

    return (t) => {
        const turns = title.reels.map((_, i) => 7 * (1 - ease(span(t, 0.04 + i * 0.09, 0.5 + i * 0.09))));
        const solved = span(t, 0.85, 1);
        title.draw(turns, 1 - solved);
        word.style.color = `color-mix(in srgb, var(--ink) ${Math.round(solved * 100)}%, var(--accent-text))`;
        shift.textContent = Math.ceil(turns.reduce((sum, turn) => sum + turn, 0) / turns.length - 0.05);
        const rise = ease(span(t, 1.05, 1.9));
        show(below, 1 - span(t, 0.95, 1.2), `translateY(${span(t, 0.95, 1.4) * -8}vh)`);
        show(hero, 1 - span(t, 1.55, 1.95));
        word.style.transform = `translateY(${mix(0, 9, rise)}vh) scale(${mix(1, 1.18, rise)})`;

        const at = clamp((t - begin) / slot, 0, features.length);
        const turn = ease(span(at % 1, 0.6, 1));
        const index = Math.min(Math.floor(at), features.length);
        const spin = at >= features.length ? features.length : index + turn;
        const leave = span(t, end, end + 0.9);
        const side = (i) => (narrow() || i >= features.length ? 0 : i % 2 ? -1 : 1);
        const lean = mix(side(index), side(index + 1), turn);
        const enter = narrow() ? 1 : ease(span(t, 1.5, 2.0));
        const x = lean * enter * Math.min(view.w * 0.17, 270);
        const swing = Math.sin(at * Math.PI * 2) * 5;
        const angle = -(spin * 360) - lean * enter * 17 + swing * (1 - leave) * (t > begin ? 1 : 0);
        const cover = Math.max(view.w / phone.offsetWidth, view.h / phone.offsetHeight) * 1.35;
        const scale = mix(1, cover, leave ** 2.4) * (1 - 0.1 * Math.sin(turn * Math.PI));
        const y = mix(105, 0, rise) + (narrow() ? leave * 9 : 0);
        phone.style.visibility = t > 1.04 ? "visible" : "hidden";
        phone.style.transform = `perspective(1500px) translate3d(${x}px, ${y}vh, 0) rotateX(${mix(58, 5 * (1 - leave), rise)}deg) rotateY(${angle}deg) rotateZ(${lean * enter * -2}deg) scale(${scale})`;
        const face = Math.min(Math.round(spin), faces.length - 1);
        faces.forEach((item, i) => item.classList.toggle("is-on", i === face));
        night.style.visibility = face === faces.length - 1 ? "visible" : "hidden";

        features.forEach((feature, i) => {
            const own = (t - begin) / slot - i;
            const seen = span(own, i ? -0.16 : -0.3, 0.04) * (1 - span(own, 0.6, 0.78));
            const drift = mix(5, 0, ease(span(own, -0.2, 0.1))) - span(own, 0.55, 0.85) * 5;
            show(feature, i === index || i === index + 1 ? seen : 0, narrow() ? `translateY(${drift}vh)` : `translateY(calc(-50% + ${drift}vh))`);
        });
        // Each spin floods the page with the next color, from the phone outwards.
        washes.forEach((wash, i) => {
            const flood = i ? span(at, i - 0.3, i + 0.02) : span(t, 1.45, 1.95);
            wash.style.visibility = flood > 0 && at < i + 1.05 ? "visible" : "hidden";
            wash.style.clipPath = flood < 1 ? `circle(${(ease(flood) * 120).toFixed(1)}% at ${(50 + (x / view.w) * 100).toFixed(1)}% ${50 + y}%)` : "none";
        });
        curtain.style.opacity = span(leave, 0.72, 0.96);
    };
}

/* The water falls and leaves a village behind. The camera follows the lanterns to the bell, then the sea comes back. */
function tideScene(root) {
    const pin = find(".pin", root);
    const world = find(".world", root);
    const sea = find(".sea", root);
    const bell = find(".bell", root);
    const lanterns = all(".lantern", root);
    const spots = lanterns.map((lantern) => [parseFloat(lantern.style.left) / 100, parseFloat(lantern.style.top) / 100]);
    const heading = find("h2", root);
    const lines = all(".tale-lines p", root);
    const tag = find(".tale-tag", root);
    const moon = find(".sky-moon", root);
    const tale = find(".tale", root);
    const curtain = find(".curtain", root);
    const zoom = 1.4;
    let width = 0;

    const size = () => {
        const height = view.h * (narrow() ? 0.72 : 1);
        width = Math.max(view.w, (height * 16) / 9) * zoom;
        world.style.width = `${width}px`;
        return height;
    };
    const draw = (t) => {
        const area = size();
        const walk = clamp((t - 1.5) / 0.115, 0, spots.length - 1);
        const from = Math.floor(walk);
        const [ax, ay] = spots[from];
        const [bx, by] = spots[Math.min(from + 1, spots.length - 1)];
        const follow = ease(span(t, 1.2, 1.6));
        const fx = mix(narrow() ? 0.56 : 0.5, mix(ax, bx, walk - from), follow);
        const fy = mix(0.5, mix(ay, by, walk - from) - 0.12, follow);
        const scale = mix(1 / zoom, 1, ease(span(t, 1.35, 2.6)));
        const w = width * scale;
        const h = (w * 9) / 16;
        const tx = clamp(view.w * (narrow() ? 0.5 : 0.62) - fx * w, view.w - w, 0);
        const ty = clamp((1 - fy) * h - area * 0.5, 0, h - area);
        world.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
        moon.style.transform = `translate(${tx * 0.03}px, ${ty * 0.05}px)`;

        const back = span(t, 3.05, 3.65);
        const level = back ? mix(1.0, -0.15, back ** 1.6) : mix(0.3, 1.0, ease(span(t, 0.3, 1.75)));
        sea.style.transform = `translateY(${((level * width * 9) / 16).toFixed(1)}px)`;
        lanterns.forEach((lantern, i) => lantern.classList.toggle("is-lit", t > 1.5 + i * 0.115 && spots[i][1] < level));
        bell.style.transform = `rotate(${(Math.sin((t - 2.55) * 15) * 24 * span(t, 2.5, 2.62) * (1 - span(t, 3.1, 3.4))).toFixed(2)}deg)`;

        show(heading, span(t, -0.45, 0), `translateY(${mix(10, 0, ease(span(t, -0.5, 0.05)))}vh)`);
        [[0.1, 1.15], [1.2, 2.2], [2.25, 9]].forEach(([start, stop], i) => show(lines[i], span(t, start, start + 0.14) * (1 - span(t, stop - 0.12, stop))));
        show(tag, span(t, 2.55, 2.7));
        tale.style.opacity = 1 - span(t, 3.25, 3.5);
        curtain.style.opacity = span(t, 3.5, 3.68);
    };
    draw.pin = pin;
    return draw;
}

/* A dark hotel in the snow. The camera climbs with the lights and steps back once all ten are on. */
function innScene(root) {
    const hotel = find(".hotel", root);
    const hills = find(".inn-hills", root);
    const rooms = all(".room", root);
    const names = all(".inn-rooms li", root);
    const count = find(".inn-count b", root);
    const counter = find(".inn-count", root);
    const text = find(".inn-text", root);
    const tag = find(".tale-tag", root);
    const middles = [[0.28, 0.89], [0.72, 0.89], [0.72, 0.734], [0.28, 0.734], [0.28, 0.576], [0.72, 0.576], [0.72, 0.42], [0.28, 0.42], [0.5, 0.274], [0.5, 0.14]];
    const first = 0.55;
    const each = 0.27;

    return (t) => {
        const small = narrow();
        const width = small ? view.w * 1.7 : Math.min(view.w * 0.6, view.h * 1.05);
        hotel.style.width = `${width}px`;
        const height = (width * 1560) / 860;
        const at = clamp((t - first) / each, 0, rooms.length - 1);
        const from = Math.floor(at);
        const share = ease(at - from);
        const [ax, ay] = middles[from];
        const [bx, by] = middles[Math.min(from + 1, rooms.length - 1)];
        const out = ease(span(t, first + each * 10, first + each * 10 + 0.75));
        // Room for the bar at the top and for the weathervane, which stands above the roof.
        const fit = (view.h * (small ? 0.6 : 0.93) - (small ? 0 : 76)) / (height * 1.04);
        const scale = mix(1, fit, out);
        const focusX = mix(small ? mix(ax, bx, share) : mix(0.5, mix(ax, bx, share), 0.35), 0.5, out);
        const centre = small ? 0.5 : 0.69;
        const ground = view.h * 0.93;
        const h = height * scale;
        const x = view.w * centre - focusX * width * scale;
        const y = Math.max(view.h * (small ? 0.62 : 0.52) - mix(ay, by, share) * h, ground - h);
        hotel.style.transform = `translate(${x.toFixed(1)}px, ${mix(y, ground - h, out).toFixed(1)}px) scale(${scale.toFixed(4)})`;
        hills.style.transform = `translateY(${mix((y - (ground - h)) * 0.07, 0, out).toFixed(1)}px)`;

        const lit = clamp(Math.floor((t - first) / each) + 1, 0, rooms.length);
        rooms.forEach((room, i) => room.classList.toggle("is-lit", i < lit));
        names.forEach((name, i) => name.classList.toggle("is-now", i === lit - 1 && !out));
        if (count.textContent !== String(lit)) count.textContent = lit;
        const told = small ? 1 - span(t, first - 0.12, first) : 1;
        show(text, span(t, -0.2, 0.05) * told);
        show(counter, span(t, first - 0.05, first + 0.08));
        show(tag, span(out, 0.6, 1));
    };
}

/* Snow only falls while someone is there to see it. */
function snowfall(root) {
    const canvas = find(".snow", root);
    const pen = canvas.getContext("2d");
    const flakes = Array.from({ length: 110 }, (_, i) => ({ x: Math.random(), y: Math.random(), size: 1 + (i % 5) * 0.7, sway: Math.random() * 6 }));
    let running = 0;
    const fall = (now) => {
        const ratio = Math.min(devicePixelRatio, 2);
        const [w, h] = [canvas.clientWidth, canvas.clientHeight];
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
            canvas.width = Math.round(w * ratio);
            canvas.height = Math.round(h * ratio);
        }
        pen.setTransform(ratio, 0, 0, ratio, 0, 0);
        pen.clearRect(0, 0, w, h);
        pen.fillStyle = "#fff";
        const lift = scrollY * 0.12;
        for (const flake of flakes) {
            const y = (((flake.y * h + now * 0.018 * flake.size - lift * flake.size * 0.5) % h) + h) % h;
            pen.globalAlpha = 0.35 + flake.size * 0.14;
            pen.beginPath();
            pen.arc(flake.x * w + Math.sin(now / 1400 + flake.sway) * 14, y, flake.size, 0, 7);
            pen.fill();
        }
        running = requestAnimationFrame(fall);
    };
    new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(running);
        if (entry.isIntersecting) running = requestAnimationFrame(fall);
    }).observe(canvas);
}

/* The screenshots. Moving down the page moves them sideways, and dragging them moves the page. */
function galleryScene(root) {
    const row = find(".cipher-shots", root);
    const cards = Array.from(row.children);
    const bar = find(".gallery-foot b", root);
    let travel = 0;
    let shift = 0;
    const size = () => {
        travel = Math.max(0, row.scrollWidth - view.w);
        root.style.height = `${view.h + travel}px`;
    };
    const top = () => root.getBoundingClientRect().top + scrollY;
    const goTo = (left, behavior = "smooth") => scrollTo({ top: top() + clamp(left, 0, travel), behavior });
    const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
    size();
    addEventListener("resize", size);
    new ResizeObserver(size).observe(row);

    // The row is wider than the page, so all of its pictures load together shortly before it arrives.
    new IntersectionObserver(([entry], watcher) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        for (const picture of all("img", row)) picture.loading = "eager";
    }, { rootMargin: "200% 0px" }).observe(root);

    cards.forEach((card, i) => card.addEventListener("focusin", () => {
        if (card.matches(":has(:focus-visible)")) goTo(cards[i].offsetLeft - (view.w - cards[i].offsetWidth) / 2);
    }));

    let hold = null;
    row.addEventListener("dragstart", (event) => event.preventDefault());
    row.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        hold = { id: event.pointerId, x: event.clientX, from: scrollY, last: event.clientX, at: event.timeStamp, speed: 0, moved: false };
    });
    addEventListener("pointermove", (event) => {
        if (!hold || event.pointerId !== hold.id) return;
        if (!hold.moved && Math.abs(event.clientX - hold.x) < 7) return;
        hold.moved = true;
        row.classList.add("is-held");
        const pace = (event.clientX - hold.last) / Math.max(1, event.timeStamp - hold.at);
        Object.assign(hold, { speed: hold.speed * 0.6 + pace * 0.4, last: event.clientX, at: event.timeStamp });
        goTo(hold.from - top() - (event.clientX - hold.x), "instant");
    });
    const drop = (event) => {
        if (!hold || event.pointerId !== hold.id) return;
        const { moved, speed, at } = hold;
        hold = null;
        row.classList.remove("is-held");
        if (!moved) return;
        // Letting go of a screenshot must not open it.
        addEventListener("click", (click) => {
            click.preventDefault();
            click.stopPropagation();
        }, { capture: true, once: true, signal: AbortSignal.timeout(80) });
        const glide = event.timeStamp - at < 80 ? speed * 260 : 0;
        goTo(Math.round((scrollY - top() - glide) / step()) * step());
    };
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);

    return (t) => {
        shift = clamp(t * view.h, 0, travel);
        row.style.transform = `translate3d(${-shift}px, 0, 0)`;
        bar.style.transform = `scaleX(${travel ? shift / travel : 1})`;
        const middle = view.w / 2 + shift;
        const arrive = 1 - ease(span(t, -0.75, 0));
        cards.forEach((card, i) => {
            const away = clamp((card.offsetLeft + card.offsetWidth / 2 - middle) / view.w, -1.2, 1.2);
            const picture = card.firstElementChild;
            picture.style.transform = `perspective(1100px) translateY(${arrive * (8 + i * 7)}vh) rotateY(${(-away * 34).toFixed(2)}deg) scale(${(1 - Math.abs(away) * 0.1).toFixed(3)})`;
        });
    };
}

/* The same message in six forms. */
const morse = ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..".split(" ");
const forms = [
    (n) => letterAt(n),
    (n) => letterAt(n + 3),
    (n) => letterAt(25 - n),
    (n) => String(n + 1),
    (n) => morse[n].replaceAll(".", "•").replaceAll("-", "–"),
    (n) => (n + 1).toString(2).padStart(5, "0"),
];
const disguise = find(".disguise");
const cells = find(".cells", disguise);
const message = find("input", disguise);
const nameButtons = all(".disguise-names button", disguise);
const hint = find(".disguise-hint", disguise);
const hints = JSON.parse(hint.dataset.hints);
let form = -1;
let written = "";
function hide(next) {
    const text = message.value.normalize("NFD").toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim() || message.defaultValue;
    if (next === form && text === written) return;
    const flip = next !== form && form !== -1;
    form = next;
    written = text;
    const words = text.split(/\s+/).map((word) => Array.from(word, (letter) => (/[A-Z]/.test(letter) ? forms[form](letter.charCodeAt(0) - 65) : letter)));
    cells.setAttribute("aria-label", words.map((word) => word.join(" ")).join(", "));
    cells.toggleAttribute("data-long", form > 3);
    cells.replaceChildren(...words.map((word) => {
        const group = document.createElement("span");
        group.append(...word.map((letter) => Object.assign(document.createElement("b"), { textContent: letter })));
        return group;
    }));
    nameButtons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === form)));
    if (hint.textContent !== hints[form]) hint.textContent = hints[form];
    if (!flip || !moving) return;
    all("b", cells).forEach((cell, i) => cell.animate(
        [{ transform: "rotateX(-95deg)", opacity: 0 }, { transform: "rotateX(18deg)", opacity: 1, offset: 0.7 }, { transform: "none" }],
        { duration: 420, delay: i * 20, easing: "ease-out", fill: "backwards" },
    ));
}
hide(0);
message.addEventListener("input", () => hide(form));
const formStep = 0.52;
nameButtons.forEach((button, i) => button.addEventListener("click", () => {
    if (moving) scrollTo({ top: disguise.getBoundingClientRect().top + scrollY + (i + 0.45) * formStep * view.h, behavior: "smooth" });
    else hide(i);
}));

/* Your turn */
const lastCode = find(".last-code");
const dial = find("#last-dial");
const right = find(".last-right");
const code = new Reels(lastCode);
document.documentElement.classList.add("has-dial");
let turnedBy = 0;
let turning = 0;
const turnCode = () => {
    const goal = Number(dial.value);
    turnedBy = moving && Math.abs(goal - turnedBy) > 0.01 ? mix(turnedBy, goal, 0.2) : goal;
    code.draw(code.reels.map(() => -turnedBy), Math.min(1, Math.abs(goal - turnedBy) * 2));
    turning = turnedBy === goal ? 0 : requestAnimationFrame(turnCode);
};
dial.addEventListener("input", () => {
    find(".dial output").textContent = dial.value;
    const solved = dial.value === "3";
    lastCode.classList.toggle("is-solved", solved);
    right.textContent = solved ? right.dataset.right : "";
    if (solved && moving) code.reels.forEach((reel, i) => reel.animate(
        [{ transform: "none" }, { transform: "translateY(-.16em)" }, { transform: "none" }],
        { duration: 460, delay: 160 + i * 55, easing: "ease-in-out" },
    ));
    if (!turning) turning = requestAnimationFrame(turnCode);
});

/* Every scene gets its scroll position in screen heights, slightly smoothed so a mouse wheel doesn't jerk it. */
if (moving) {
    const scenes = { stage: stageScene, tide: tideScene, inn: innScene, gallery: galleryScene, disguise: () => (t) => hide(clamp(Math.floor(t / formStep), 0, forms.length - 1)) };
    const tracks = all("[data-track]").map((element) => ({ element, draw: scenes[element.dataset.track](element), now: null }));
    snowfall(find(".inn"));
    const bar = find(".story-bar");
    const stage = find(".stage");
    const last = find(".last");
    let frame = 0;
    let before = 0;
    const update = (time) => {
        const elapsed = Math.min(64, time - before);
        before = time;
        let settling = false;
        for (const track of tracks) {
            const box = track.element.getBoundingClientRect();
            const goal = clamp(-box.top / view.h, -1.2, box.height / view.h);
            const near = box.bottom > -view.h * 0.3 && box.top < view.h * 1.2;
            const gap = goal - (track.now ?? goal);
            // A long jump lands at once. Holding a screenshot must not lag behind the hand.
            const direct = track.now === null || !near || Math.abs(gap) > 1.5 || find(".is-held", track.element);
            const next = direct || Math.abs(gap) < 0.0006 ? goal : track.now + gap * (1 - Math.exp(-elapsed / 85));
            if (next === track.now && !track.stale) continue;
            track.now = next;
            track.stale = false;
            track.draw(next);
            if (next !== goal) settling = true;
        }
        bar.classList.toggle("is-shown", stage.getBoundingClientRect().top < -view.h * 1.2 && last.getBoundingClientRect().top > view.h * 0.5);
        frame = settling ? requestAnimationFrame(update) : 0;
    };
    const wake = () => {
        if (frame) return;
        before = performance.now() - 16;
        frame = requestAnimationFrame(update);
    };
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", () => {
        for (const track of tracks) track.stale = true;
        wake();
    });
    new ResizeObserver(wake).observe(find(".cipher-shots"));
    wake();

    const facts = all(".last-facts dd");
    new IntersectionObserver((entries, watcher) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watcher.disconnect();
        const started = performance.now();
        const goals = facts.map((fact) => Number(fact.textContent));
        const climb = (time) => {
            const share = 1 - (1 - clamp((time - started) / 1100)) ** 3;
            facts.forEach((fact, i) => { fact.textContent = Math.round(goals[i] * share); });
            if (share < 1) requestAnimationFrame(climb);
        };
        requestAnimationFrame(climb);
    }, { threshold: 0.6 }).observe(find(".last-facts"));
}
