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

    // The letters above and below show through while a reel is turning. Those below stay faint: there is text under them.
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
                face.style.opacity = Math.max(flat, ghost * clamp(1.6 - Math.abs(away)) * (away > 0 ? 0.05 : 0.2)).toFixed(3);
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

// Seconds since the page opened. The letters roll in first, and scrolling can take over at any moment.
const arrival = { now: 0, length: 1.35 };
const landing = (i, from, to) => span(arrival.now, from + i * 0.07, to + i * 0.07);

/* First the word turns into place, then the phone rises, spins from screen to screen and opens onto the night. */
function stageScene(root) {
    const hero = find(".hero", root);
    const word = find("h1", root);
    const below = find(".hero-below", root);
    const shift = find(".hero-shift b", root);
    const phone = find(".phone", root);
    const front = find(".phone-front", root);
    const night = find(".phone-night", root);
    const pin = find(".pin", root);
    const phoneMoon = find("svg", night);
    const moon = find(".stage-moon", root);
    const skyMoon = find(".inn-moon");
    const features = all(".feature", root);
    const screens = features.map((feature) => find("img", feature));
    front.prepend(...screens);
    // Decoded ahead of time, so the first spin doesn't stutter.
    for (const screen of screens) screen.decode().catch(() => {});
    const faces = [...screens, night];
    const slot = 0.84;
    const begin = 1.95;
    const end = begin + slot * features.length;

    return (t) => {
        const turns = title.reels.map((_, i) => 7 * (1 - ease(span(t, 0.04 + i * 0.09, 0.5 + i * 0.09))));
        const solved = span(t, 0.85, 1);
        title.draw(turns.map((turn, i) => turn + 1.4 * (1 - landing(i, 0.18, 0.88)) ** 3), (1 - solved) * span(arrival.now, 0.75, 1.35));
        title.reels.forEach((reel, i) => (reel.style.opacity = landing(i, 0.18, 0.6)));
        word.style.color = `color-mix(in srgb, var(--ink) ${Math.round(solved * 100)}%, var(--accent))`;
        shift.textContent = Math.ceil(turns.reduce((sum, turn) => sum + turn, 0) / turns.length - 0.05);
        const rise = ease(span(t, 1.05, 1.9));
        show(below, 1 - span(t, 0.95, 1.2), `translateY(${span(t, 0.95, 1.4) * -8}vh)`);
        show(hero, 1 - span(t, 1.55, 1.95));
        word.style.transform = `translateY(${mix(0, 9, rise)}vh) scale(${mix(1, 1.18, rise)})`;

        const at = clamp((t - begin) / slot, 0, features.length);
        const turn = ease(span(at % 1, 0.6, 1));
        const index = Math.min(Math.floor(at), features.length);
        const spin = at >= features.length ? features.length : index + turn;
        const leave = span(t, end, end + 0.75);
        const enlarge = span(leave, 0, 0.62);
        const side = (i) => (narrow() || i >= features.length ? 0 : i % 2 ? -1 : 1);
        const lean = mix(side(index), side(index + 1), turn);
        const enter = narrow() ? 1 : ease(span(t, 1.5, 2.0));
        const x = lean * enter * Math.min(view.w * 0.17, 270);
        const swing = Math.sin(at * Math.PI * 2) * 5;
        const angle = -(spin * 360) - lean * enter * 17 + swing * (1 - leave) * (t > begin ? 1 : 0);
        const cover = Math.max(view.w / phone.offsetWidth, view.h / phone.offsetHeight) * 1.35;
        const scale = mix(1, cover, enlarge ** 2.4) * (1 - 0.1 * Math.sin(turn * Math.PI));
        const y = mix(105, 0, rise) + (narrow() ? enlarge * 9 : 0);
        const tilt = 5 * (1 - span(spin, features.length - 0.5, features.length));
        phone.style.visibility = t > 1.04 ? "visible" : "hidden";
        phone.style.transform = `perspective(1500px) translate3d(${x}px, ${y}vh, 0) rotateX(${mix(58, tilt, rise)}deg) rotateY(${angle}deg) rotateZ(${lean * enter * -2}deg) scale(${scale})`;
        const face = Math.min(Math.round(spin), faces.length - 1);
        faces.forEach((item, i) => item.classList.toggle("is-on", i === face));
        night.style.visibility = face === faces.length - 1 ? "visible" : "hidden";

        features.forEach((feature, i) => {
            const own = (t - begin) / slot - i;
            const seen = span(own, i ? -0.16 : -0.3, 0.04) * (1 - span(own, 0.6, 0.78));
            const drift = mix(5, 0, ease(span(own, -0.2, 0.1))) - span(own, 0.55, 0.85) * 5;
            show(feature, i === index || i === index + 1 ? seen : 0, narrow() ? `translateY(${drift}vh)` : `translateY(calc(-50% + ${drift}vh))`);
        });
        // The phone grows until its night is all there is. Its moon keeps its size and drifts over to the hotel's.
        const adrift = leave > 0;
        phoneMoon.style.visibility = adrift ? "hidden" : "";
        moon.style.visibility = adrift ? "visible" : "hidden";
        if (adrift) {
            const near = 1500 / 1490;
            const [w, h] = [phone.offsetWidth, phone.offsetHeight];
            const edge = h * 0.0105;
            const middle = view.h * (narrow() ? 0.41 : 0.5);
            const size = (w - 2 * edge) * 0.46 * near;
            const left = view.w / 2 + (w / 2 - edge - (w - 2 * edge) * 0.1) * near - size;
            const top = middle + (edge + (h - 2 * edge) * 0.12 - h / 2) * near;
            const way = ease(span(leave, 0.05, 0.72));
            const across = mix(left, skyMoon.offsetLeft, way);
            // It never gets ahead of the phone's own edge.
            const inside = view.w / 2 + (w / 2 - edge) * scale * near - mix(size, skyMoon.offsetWidth, way) * 0.8;
            moon.style.width = `${skyMoon.offsetWidth}px`;
            moon.style.transform = `translate(${(leave < 0.02 ? across : Math.min(across, Math.max(left, inside))).toFixed(1)}px, ${mix(top, skyMoon.offsetTop, way).toFixed(1)}px) scale(${mix(size / skyMoon.offsetWidth, 1, way).toFixed(4)})`;
        }
        const gone = ease(span(leave, 0.56, 1));
        pin.style.opacity = gone ? 1 - gone : "";
        pin.style.visibility = gone === 1 ? "hidden" : "";
    };
}

/* A dark hotel in the snow, first seen whole. The camera moves in, climbs with the lights and steps back once all ten are on. */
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
    const first = 1.42;
    const each = 0.27;
    let measured = "";
    let crowded = false;

    return (t) => {
        const small = narrow();
        // On a short window the story makes way for the counter below it. The font decides how many lines it takes.
        const size = `${view.w} ${view.h} ${document.fonts.status}`;
        if (size !== measured) {
            measured = size;
            crowded = small || text.offsetTop + text.offsetHeight + 16 > Math.min(names[0].parentElement.offsetTop, tag.offsetTop);
        }
        const width = small ? view.w * 1.7 : Math.min(view.w * 0.6, view.h * 1.05);
        hotel.style.width = `${width}px`;
        const height = (width * 1560) / 860;
        const at = clamp((t - first) / each, 0, rooms.length - 1);
        const from = Math.floor(at);
        const share = ease(at - from);
        const [ax, ay] = middles[from];
        const [bx, by] = middles[Math.min(from + 1, rooms.length - 1)];
        const out = ease(span(t, first + each * 10, first + each * 10 + 0.75));
        const wide = Math.max(1 - ease(span(t, 0.92, first + 0.06)), out);
        // Room for the bar at the top and for the weathervane, which stands above the roof.
        const fit = (view.h * (small ? 0.6 : 0.93) - (small ? 0 : 76)) / (height * 1.04);
        const scale = mix(1, fit, wide);
        const focusX = mix(small ? mix(ax, bx, share) : mix(0.5, mix(ax, bx, share), 0.35), 0.5, wide);
        const centre = small ? 0.5 : 0.69;
        const ground = view.h * 0.93;
        const h = height * scale;
        const x = view.w * centre - focusX * width * scale;
        const y = Math.max(view.h * (small ? 0.62 : 0.52) - mix(ay, by, share) * h, ground - h);
        hotel.style.transform = `translate(${x.toFixed(1)}px, ${mix(y, ground - h, wide).toFixed(1)}px) scale(${scale.toFixed(4)})`;
        // On a phone the words sit above the hotel, and only need a dark backing once it comes close.
        root.style.setProperty("--close", (1 - wide).toFixed(3));
        hills.style.transform = `translateY(${mix((y - (ground - h)) * 0.07, 0, wide).toFixed(1)}px)`;

        const lit = clamp(Math.floor((t - first) / each) + 1, 0, rooms.length);
        rooms.forEach((room, i) => room.classList.toggle("is-lit", i < lit));
        names.forEach((name, i) => name.classList.toggle("is-now", i === lit - 1 && !out));
        if (count.textContent !== String(lit)) count.textContent = lit;
        const told = crowded ? 1 - span(t, first - 0.17, first - 0.05) : 1;
        show(text, span(t, 0.62, 0.86) * told);
        show(counter, span(t, first - 0.05, first + 0.08));
        show(tag, span(out, 0.6, 1));
    };
}

/* Snow only falls while someone is there to see it. */
function snowfall(root) {
    const canvas = find(".snow", root);
    const pen = canvas.getContext("2d");
    const flakes = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), y: Math.random(), size: 1 + (i % 5) * 0.7, sway: Math.random() * 6 }));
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
    const scenes = { stage: stageScene, inn: innScene };
    // How many screen heights of scrolling one unit of a scene takes.
    const paces = { stage: 0.64, inn: 0.52 };
    const tracks = all("[data-track]").map((element) => ({ element, draw: scenes[element.dataset.track](element), pace: paces[element.dataset.track], now: null }));
    snowfall(find(".inn"));
    const bar = find(".story-bar");
    const stage = find(".stage");
    const last = find(".last");
    let frame = 0;
    let before = 0;
    let opened = 0;
    const update = (time) => {
        const elapsed = Math.min(64, time - before);
        before = time;
        let settling = false;
        if (arrival.now < arrival.length) {
            opened ||= time;
            // Back at a place further down, the page is simply there.
            arrival.now = scrollY > view.h ? arrival.length : (time - opened) / 1000;
            tracks[0].stale = settling = true;
        }
        for (const track of tracks) {
            const box = track.element.getBoundingClientRect();
            const goal = clamp(-box.top / view.h, -1.2, box.height / view.h) / track.pace;
            const near = box.bottom > -view.h * 0.3 && box.top < view.h * 1.2;
            const gap = goal - (track.now ?? goal);
            // A long jump lands at once.
            const direct = track.now === null || !near || Math.abs(gap) > 1.5;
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
    // The letters wait for their font, or they would change shape on the way in.
    Promise.race([document.fonts.ready, new Promise((done) => setTimeout(done, 1200))]).then(() => {
        document.documentElement.classList.add("arrives");
        wake();
    });
}
