const moving = document.documentElement.classList.contains("moving");
const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const span = (value, from, to) => clamp((value - from) / (to - from));
const ease = (value) => value * value * (3 - 2 * value);
const mix = (from, to, share) => from + (to - from) * share;
const find = (query, root = document) => root.querySelector(query);
const all = (query, root = document) => Array.from(root.querySelectorAll(query));
const wrap = (angle) => angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
const pictures = `${document.documentElement.dataset.assetRoot ?? ""}images/tightbay/`;
const run = JSON.parse(find("#tightbay-run").textContent);

/* Everything is in metres, the way the game has it: x to the right, y up, headings counter-clockwise.
   The truck is where its rear axle is. */
const RIG = { wheelbase: 3.6, hitch: 1.3, trailerAxle: 3.4, steer: 0.5934, steerRate: 0.8727 };
const BAY = { x: 3, y: 6.3, length: 4.6, width: 2.8 };
const GREEN = "#4cc96a";

// Unpacked once and kept so: an ordinary picture may be unpacked again for every frame it is drawn in.
const load = (name) => fetch(`${pictures}${name}.webp`).then((answer) => answer.blob()).then((blob) => createImageBitmap(blob));

/* The pictures the small street is drawn with. */
let art = null;
const loadArt = () => (art ??= Promise.all(["truck", "trailer", "truck-shadow", "trailer-shadow", "street"].map(load))
    .then(([truck, trailer, truckShadow, trailerShadow, street]) => ({ truck, trailer, truckShadow, trailerShadow, street })));

const put = (ctx, image, x, y, heading, from, to, side) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.scale(1, -1);
    ctx.drawImage(image, from, -side, to - from, side * 2);
    ctx.restore();
};
const hitchOf = (pose) => [pose.x - RIG.hitch * Math.cos(pose.h), pose.y - RIG.hitch * Math.sin(pose.h)];

function drawRig(ctx, images, pose, reversing) {
    const [hx, hy] = hitchOf(pose);
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.5;
    put(ctx, images.trailerShadow, hx + 0.32, hy - 0.28, pose.t, -5.15, 0.64, 1.52);
    put(ctx, images.truckShadow, pose.x + 0.38, pose.y - 0.34, pose.h, -1.92, 5.12, 1.53);
    ctx.globalAlpha = alpha;
    if (reversing) {
        for (const side of [-0.8, 0.8]) {
            const x = hx - 4.7 * Math.cos(pose.t) - side * Math.sin(pose.t);
            const y = hy - 4.7 * Math.sin(pose.t) + side * Math.cos(pose.t);
            const glow = ctx.createRadialGradient(x, y, 0, x, y, 0.8);
            glow.addColorStop(0, "#fff6dc90");
            glow.addColorStop(1, "#fff6dc00");
            ctx.fillStyle = glow;
            ctx.fillRect(x - 1.1, y - 1.1, 2.2, 2.2);
        }
    }
    put(ctx, images.trailer, hx, hy, pose.t, -4.75, 0.24, 1.12);
    put(ctx, images.truck, pose.x, pose.y, pose.h, -1.52, 4.72, 1.13);
}

/* The bay once the trailer is in, over the yellow one in the picture. */
function drawBay(ctx) {
    const { x, y, length, width } = BAY;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = ctx.strokeStyle = GREEN;
    ctx.globalAlpha = 0.42;
    ctx.fillRect(-width / 2, -length / 2, width, length);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 0.13;
    ctx.strokeRect(-width / 2, -length / 2, width, length);
    ctx.restore();
}

/* Where a drive is at a moment, between two of its written places. */
const poseAt = (track, at, unit = [0.01, 0.001]) => {
    const last = track.length - 1;
    const i = clamp(Math.floor(at), 0, last);
    const a = track[i];
    const b = track[Math.min(i + 1, last)];
    const share = clamp(at - i);
    return {
        x: mix(a[0], b[0], share) * unit[0],
        y: mix(a[1], b[1], share) * unit[0],
        h: a[2] * unit[1] + wrap((b[2] - a[2]) * unit[1]) * share,
        t: a[3] * unit[1] + wrap((b[3] - a[3]) * unit[1]) * share,
    };
};

/* Sets the drawing up so that metres land where the camera says: the point it looks at, where that
   is on the screen, pixels a metre and how far the picture is turned. */
function aim(ctx, density, camera) {
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.translate(camera.sx, camera.sy);
    ctx.rotate(-camera.turn);
    ctx.scale(camera.m, -camera.m);
    ctx.translate(-camera.x, -camera.y);
}
const onScreen = (camera, x, y) => {
    const dx = (x - camera.x) * camera.m;
    const dy = (camera.y - y) * camera.m;
    const [c, s] = [Math.cos(camera.turn), Math.sin(camera.turn)];
    return [camera.sx + dx * c + dy * s, camera.sy - dx * s + dy * c];
};
const drawStreet = (ctx, images) => put(ctx, images.street, 0, 0, 0, -36, 36, 22);

/* The canvas as big as it is shown, and as sharp as the screen up to about two million dots. */
function fit(canvas) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2e6 / (w * h || 1))));
    const [pw, ph] = [Math.round(w * density), Math.round(h * density)];
    if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
    }
    return { w, h, density };
}

/* The first section. TIGHT and BAY part, the truck backs its trailer in between, and the letters turn
   into the street that drive was made on. */
const OPEN = [0.08, 0.5];
const DRIVE = [0.42, 2.05];
const STREET = [2.2, 2.75];

/* Every piece of the picture is a layer of its own that only moves, turns and fades, which a graphics card
   does without drawing anything again. A layer's size is in metres, at this many pixels each. */
const UNIT = 40;
function layer(lot, element, from, to, side) {
    element.setAttribute("class", "layer");
    element.style.width = `${(to - from) * UNIT}px`;
    element.style.height = `${side * 2 * UNIT}px`;
    lot.append(element);
    let shown = null;
    let drawn = "";
    return (camera, x, y, heading, opacity = 1, size = 1) => {
        const seen = opacity > 0.001;
        const value = seen ? opacity.toFixed(3) : "0";
        if (shown !== value) {
            shown = value;
            element.style.opacity = value;
            element.style.visibility = seen ? "inherit" : "hidden";
        }
        if (!seen) return;
        const [sx, sy] = onScreen(camera, x, y);
        const next = `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) rotate(${(-camera.turn - heading).toFixed(5)}rad) scale(${((camera.m / UNIT) * size).toFixed(5)}) translate(${from * UNIT}px, ${-side * UNIT}px)`;
        if (next !== drawn) element.style.transform = drawn = next;
    };
}
const picture = (name) => {
    const image = new Image();
    image.alt = "";
    image.src = `${pictures}${name}.webp`;
    return image;
};
const shape = (markup, viewBox) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.innerHTML = markup;
    return svg;
};

async function stageScene(root) {
    const lot = find(".lot", root);
    const wear = await load("wear");
    await document.fonts.load('100px "Saira Stencil One"');
    const words = [painted("TIGHT", wear), painted("BAY", wear)];
    const [below, time, text] = [find(".hero-below", root), find(".stage-time", root), find(".beat", root)];
    const show = (element, opacity) => {
        element.style.opacity = opacity.toFixed(3);
        element.style.visibility = opacity > 0.001 ? "inherit" : "hidden";
    };

    // The layers, from the ground up.
    const ground = document.createElement("div");
    const letters = words.map((word) => layer(lot, word.image, -word.pad, word.w + word.pad, BAY.length / 2 + word.pad));
    lot.prepend(ground);
    ground.className = "ground";
    const streetImage = picture("street");
    const streetLayer = layer(lot, streetImage, -36, 36, 22);
    const bayShape = shape('<rect class="bay-fill" x="-1.4" y="-2.3" width="2.8" height="4.6"/><path class="bay-line" pathLength="1" d="M-1.4 2.3H1.4V-2.3H-1.4Z"/><path class="bay-mark" d="M0 1.69L.54 .79H.27L0 1.285-.27 .79H-.54Z"/>', "-2.4 -2.4 4.8 4.8");
    const bayLayer = layer(lot, bayShape, -2.4, 2.4, 2.4);
    const rigPictures = ["trailer-shadow", "truck-shadow", "trailer", "truck"].map(picture);
    const [trailerShadow, truckShadow] = [layer(lot, rigPictures[0], -5.15, 0.64, 1.52), layer(lot, rigPictures[1], -1.92, 5.12, 1.53)];
    const lamps = document.createElement("div");
    const lampLayer = layer(lot, lamps, -5.7, -3.7, 1.8);
    lamps.classList.add("lamps");
    const [trailer, truck] = [layer(lot, rigPictures[2], -4.75, 0.24, 1.12), layer(lot, rigPictures[3], -1.52, 4.72, 1.13)];
    const ringLayer = layer(lot, shape('<circle r="8" fill="none" stroke="#4cc96a" stroke-width=".5"/>', "-8.4 -8.4 16.8 16.8"), -8.4, 8.4, 8.4);
    await Promise.all(rigPictures.map((image) => image.decode()));
    streetImage.decode().catch(() => {});

    // A camera for the word and one for the street. A narrow screen stacks the word and turns the street on its side.
    const cameras = ({ w, h }) => {
        const tall = w < h;
        // The middle of the word once its two halves stand apart.
        const middle = BAY.x + (words[1].w - words[0].w) / 2;
        const word = tall ? { x: 1.6 + words[0].w / 2, y: 6.3, sx: w / 2, sy: h * 0.44, m: Math.min(w / (words[0].w + 1.7), h / 30), turn: 0 } : { x: middle, y: 6.3, sx: w / 2, sy: h * 0.39, m: Math.min(w / 37, h / 19), turn: 0 };
        const street = tall ? { x: 1, y: -1, sx: w / 2, sy: h / 2, m: Math.max(w / 33, h / 69), turn: Math.PI / 2 } : { x: 0, y: 0.6, sx: w / 2, sy: h / 2, m: Math.max(w / 58, h / 36), turn: 0 };
        return { tall, word, street };
    };
    const between = (a, b, share) => ({ x: mix(a.x, b.x, share), y: mix(a.y, b.y, share), sx: mix(a.sx, b.sx, share), sy: mix(a.sy, b.sy, share), m: a.m * (b.m / a.m) ** share, turn: mix(a.turn, b.turn, share) });

    const view = { w: 0, h: 0 };
    const size = () => {
        view.w = lot.clientWidth;
        view.h = lot.clientHeight;
        const { tall, word, street } = cameras(view);
        root.style.setProperty("--word-end", `${onScreen(word, 0, 4)[1]}px`);
        root.style.setProperty("--lane", `${((tall ? 16.3 : 10.7) * UNIT).toFixed(0)}px`);
        // The ground is a little more than a screenful, with the word at its middle.
        ground.style.width = `${((view.w * 1.2) / word.m) * UNIT}px`;
        ground.style.height = `${((view.h * 1.5) / word.m) * UNIT}px`;
    };
    size();
    addEventListener("resize", size);

    const placeWords = (camera, tall, open, arrive) => {
        const [tight, bay] = words;
        // Closed, the two halves touch where the bay will be; open, they stand clear of it.
        const edges = tall ? [1.6, mix(1.6, BAY.x + 1.72, open)] : [mix(BAY.x - 0.12, BAY.x - 1.72, open) - tight.w, mix(BAY.x + 0.12, BAY.x + 1.72, open)];
        const come = 1 - (1 - arrive) ** 3;
        letters.forEach((put, i) => put(camera, edges[i] + (1 - come) * (i ? 5 : -5), BAY.y + (tall && !i ? 5.5 : 0), 0, arrive));
    };

    return (t, arrived) => {
        const { h } = view;
        const { tall, word, street } = cameras(view);
        const seconds = mix(-2.4, run.seconds + 0.6, span(t, ...DRIVE));
        const parked = seconds >= run.seconds;
        const closer = tall ? 0 : ease(span(seconds, 7, 13.5)) * (1 - ease(span(t, STREET[0], STREET[1] + 0.2)));
        const near = { ...word, x: 3.4, y: 4, sy: h * 0.46, m: word.m * 1.3 };
        const camera = between(between(word, near, closer), street, ease(span(t, STREET[0] + 0.15, STREET[1] + 0.25)));
        const city = ease(span(t, ...STREET));
        const [gx, gy] = onScreen(camera, word.x, BAY.y);
        ground.style.visibility = city < 1 ? "inherit" : "hidden";
        ground.style.transform = `translate(${gx}px, ${gy}px) rotate(${-camera.turn}rad) scale(${camera.m / UNIT}) translate(-50%, -50%)`;
        placeWords(camera, tall, ease(span(t, ...OPEN)), city < 1 ? arrived : 0);
        streetLayer(camera, 0, 0, 0, city);
        const share = span(t, 0.42, 0.8);
        bayShape.style.setProperty("--share", share);
        bayShape.classList.toggle("is-in", parked);
        bayLayer(camera, BAY.x, BAY.y, 0, share > 0 ? 1 : 0);

        const pose = seconds < 0 ? { ...poseAt(run.track, 0), x: run.track[0][0] / 100 + seconds * 3.6 } : poseAt(run.track, seconds * 10);
        const [hx, hy] = hitchOf(pose);
        const here = seconds > -2.4 ? 1 : 0;
        trailerShadow(camera, hx + 0.32, hy - 0.28, pose.t, here * 0.5);
        truckShadow(camera, pose.x + 0.38, pose.y - 0.34, pose.h, here * 0.5);
        lampLayer(camera, hx, hy, pose.t, seconds > 6.7 && !parked ? here : 0);
        trailer(camera, hx, hy, pose.t, here);
        truck(camera, pose.x, pose.y, pose.h, here);
        // A ring as the trailer comes to rest.
        const ring = span(t, DRIVE[1] - 0.08, DRIVE[1] + 0.35);
        ringLayer(camera, BAY.x, BAY.y, 0, ring < 1 && ring > 0 ? 1 - ring : 0, 0.3 + ring * 0.75);

        const clock = clamp(seconds, 0, run.seconds).toFixed(1);
        if (time.textContent !== clock) time.textContent = clock;
        time.classList.toggle("is-in", parked);

        show(below, 1 - span(t, 0.14, 0.42));
        show(time, span(t, 0.8, 1));
        const told = span(t, STREET[1] - 0.15, STREET[1] + 0.15);
        show(text, told);
        text.firstElementChild.style.transform = `translateY(${mix(4, 0, ease(told))}vh)`;
    };
}

/* The word in paint that years of tyres went over. */
function painted(text, wear) {
    const scale = 72;
    const pad = 0.1;
    const image = document.createElement("canvas");
    const ctx = image.getContext("2d");
    ctx.font = '100px "Saira Stencil One"';
    const letters = ctx.measureText(text);
    const size = (BAY.length * scale * 100) / letters.actualBoundingBoxAscent;
    const w = ((letters.actualBoundingBoxLeft + letters.actualBoundingBoxRight) * size) / 100 / scale;
    image.width = Math.round((w + pad * 2) * scale);
    image.height = Math.round((BAY.length + pad * 2) * scale);
    ctx.font = `${size}px "Saira Stencil One"`;
    ctx.fillStyle = "#f2f0e6";
    ctx.fillText(text, pad * scale + (letters.actualBoundingBoxLeft * size) / 100, (BAY.length + pad) * scale);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = ctx.createPattern(wear, "repeat");
    ctx.fillRect(0, 0, image.width, image.height);
    return { image, w, pad };
}

/* The forty drives: how many places each one wrote down, how it ended (1 is in the bay), its time, then the places. */
function readDrives(buffer) {
    const numbers = new Int16Array(buffer);
    let at = 1;
    return Array.from({ length: numbers[0] }, () => {
        const [count, how, hundredths] = numbers.subarray(at, at + 3);
        at += 3;
        const track = Array.from({ length: count }, (_, i) => numbers.subarray(at + i * 4, at + i * 4 + 4));
        at += count * 4;
        return { how, seconds: hundredths / 100, track };
    });
}

if (moving) {
    const root = find(".stage");
    const pin = find(".pin", root);
    const bar = find(".story-bar");
    const last = find(".last");
    const ready = new Promise((done) => setTimeout(done, 60));
    Promise.all([stageScene(root), ready]).then(([draw]) => {
        document.documentElement.classList.add("arrives");
        const born = performance.now();
        let now = null;
        let before = born;
        let stale = true;
        let frame = 0;
        const update = (stamp) => {
            const high = pin.offsetHeight;
            const goal = -root.getBoundingClientRect().top / high;
            const elapsed = Math.min(stamp - before, 60);
            before = stamp;
            const gap = goal - (now ?? goal);
            const next = Math.abs(gap) < 0.0006 || Math.abs(gap) > 3 ? goal : now + gap * (1 - Math.exp(-elapsed / 85));
            const arrived = ease(span(stamp - born, 60, 760));
            const seen = root.getBoundingClientRect().bottom > 0;
            if (seen && (next !== now || stale || arrived < 1)) draw(next, arrived);
            now = next;
            stale = false;
            bar.classList.toggle("is-shown", goal > 1.2 && last.getBoundingClientRect().top > high * 0.5);
            frame = next !== goal || arrived < 1 ? requestAnimationFrame(update) : 0;
        };
        const wake = () => {
            if (frame) return;
            before = performance.now() - 16;
            frame = requestAnimationFrame(update);
        };
        addEventListener("scroll", wake, { passive: true });
        addEventListener("resize", () => {
            stale = true;
            wake();
        });
        wake();
    });
}

/* Forty drives into the same gap, three times as fast as they were driven. */
async function drivesScene(root) {
    const canvas = find(".drives", root);
    const ctx = canvas.getContext("2d");
    const again = find("button", root);
    const [inside, outside] = [find(".count-in b", root), find(".count-out b", root)];
    const [images, paints, drives] = await Promise.all([loadArt(), load("paints"), fetch(`${pictures}drives.bin`).then((answer) => answer.arrayBuffer()).then(readDrives)]);
    const best = drives.filter((drive) => drive.how === 1).reduce((a, b) => (b.seconds < a.seconds ? b : a));
    const longest = Math.max(...drives.map((drive) => drive.seconds)) + 1.8;
    let seconds = moving ? 0 : longest;
    let [frame, before] = [0, 0];

    const draw = () => {
        const { w, h, density } = fit(canvas);
        if (!w) return;
        const small = w < h * 1.6;
        aim(ctx, density, { x: small ? 4 : 1.5, y: 1.2, sx: w / 2, sy: h / 2, m: Math.max(w / (small ? 25 : 46), h / 19), turn: 0 });
        ctx.globalAlpha = 1;
        drawStreet(ctx, images);
        // On the sheet of paints a truck is 250 across, a trailer 200, and a row is 90 high.
        const [tw, rw, high] = [250, 200, 90];
        let [parked, failed] = [0, 0];
        ctx.lineJoin = "round";
        for (const drive of drives) {
            const now = Math.min(seconds, drive.seconds);
            const over = seconds - drive.seconds;
            const good = drive.how === 1;
            if (over >= 0) good ? parked++ : failed++;
            ctx.beginPath();
            const upto = now * 5;
            for (let i = 0; i <= Math.min(upto, drive.track.length - 1); i++) {
                const p = drive.track[i];
                ctx.lineTo(p[0] * 0.01 - (RIG.hitch * Math.cos(p[2] * 0.001) + RIG.trailerAxle * Math.cos(p[3] * 0.001)), p[1] * 0.01 - (RIG.hitch * Math.sin(p[2] * 0.001) + RIG.trailerAxle * Math.sin(p[3] * 0.001)));
            }
            ctx.lineWidth = drive === best && over > 0 ? 0.22 : 0.09;
            ctx.strokeStyle = over < 0 ? "#ffffff" : good ? "#6fe48c" : "#ff8a6b";
            ctx.globalAlpha = (over < 0 ? 0.3 : drive === best ? 0.95 : good ? 0.5 : 0.3);
            ctx.stroke();
        }
        drives.forEach((drive, n) => {
            const over = seconds - drive.seconds;
            const left = drive === best ? 1 : 1 - span(over, 0.7, 1.7);
            const pose = poseAt(drive.track, Math.min(seconds, drive.seconds) * 5);
            const [hx, hy] = hitchOf(pose);
            if (left > 0) {
                const row = (n % 6) * high;
                ctx.globalAlpha = left * (drive === best && over > 0 ? 1 : 0.94);
                ctx.save();
                ctx.translate(hx, hy);
                ctx.rotate(pose.t);
                ctx.scale(1, -1);
                ctx.drawImage(paints, tw, row, rw, high, -4.75, -1.12, 4.99, 2.24);
                ctx.restore();
                ctx.save();
                ctx.translate(pose.x, pose.y);
                ctx.rotate(pose.h);
                ctx.scale(1, -1);
                ctx.drawImage(paints, 0, row, tw, high, -1.52, -1.13, 6.24, 2.26);
                ctx.restore();
            }
            if (over > 0 && over < 1.2) {
                ctx.globalAlpha = 1 - over / 1.2;
                ctx.strokeStyle = drive.how === 1 ? "#6fe48c" : "#ff6a48";
                ctx.lineWidth = 0.3;
                ctx.beginPath();
                ctx.arc(hx - 2.9 * Math.cos(pose.t), hy - 2.9 * Math.sin(pose.t), 1 + over * 2.2, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
        ctx.globalAlpha = 1;
        inside.textContent = parked;
        outside.textContent = failed;
    };
    const tick = (stamp) => {
        seconds = Math.min(longest, seconds + (Math.min(stamp - before, 60) / 1000) * 3);
        before = stamp;
        draw();
        frame = seconds < longest ? requestAnimationFrame(tick) : 0;
        again.hidden = frame !== 0;
    };
    const play = () => {
        if (frame || seconds >= longest) return;
        before = performance.now();
        frame = requestAnimationFrame(tick);
    };
    again.addEventListener("click", () => {
        seconds = 0;
        play();
    });
    again.hidden = seconds < longest;
    draw();
    new ResizeObserver(draw).observe(canvas);
    new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) return play();
        cancelAnimationFrame(frame);
        frame = 0;
    }, { threshold: 0.4 }).observe(canvas);
}
drivesScene(find(".proof"));

/* The street to try: the game's own way of moving a truck with a trailer, on the page's street. */
function yardGame(root) {
    const words = JSON.parse(root.dataset.words);
    const canvas = find("canvas", root);
    const ctx = canvas.getContext("2d");
    const [say, clock, begin, wheel] = [find(".yard-say", root), find(".yard-time", root), find(".yard-begin", root), find(".yard-wheel", root)];
    const rim = find("svg", wheel);
    const pedals = all("[data-pedal]", root);
    const held = new Set();
    // Where the clean drive had just pulled past the gap.
    const start = poseAt(run.track, 66);
    let rig;
    let images = null;
    let frame = 0;
    let [last, owed] = [0, 0];
    let on = false;
    // How far the wheel turns either way, as in the game; clockwise is to the right.
    const FULL_TURN = Math.PI;
    let turned = 0;
    let grip = null;

    const box = (x, y, heading, length, width) => ({ x, y, c: Math.cos(heading), s: Math.sin(heading), a: length / 2, b: width / 2 });
    const parked = run.parked.map((each) => box(...each));
    const meet = (p, q) => {
        const [dx, dy] = [q.x - p.x, q.y - p.y];
        const cos = Math.abs(p.c * q.c + p.s * q.s);
        const sin = Math.abs(p.c * q.s - p.s * q.c);
        const apart = (own, other) => Math.abs(dx * own.c + dy * own.s) > own.a + other.a * cos + other.b * sin || Math.abs(dy * own.c - dx * own.s) > own.b + other.a * sin + other.b * cos;
        return !apart(p, q) && !apart(q, p);
    };
    const bodies = () => {
        const [hx, hy] = hitchOf(rig);
        return [box(rig.x + 1.8 * Math.cos(rig.h), rig.y + 1.8 * Math.sin(rig.h), rig.h, 5.6, 2), box(hx - 2.95 * Math.cos(rig.t), hy - 2.95 * Math.sin(rig.t), rig.t, 3.3, 2)];
    };
    const inBay = (body) => {
        const reach = [Math.abs(body.c) * body.a + Math.abs(body.s) * body.b, Math.abs(body.s) * body.a + Math.abs(body.c) * body.b];
        return Math.abs(body.x - BAY.x) + reach[0] <= BAY.width / 2 && Math.abs(body.y - BAY.y) + reach[1] <= BAY.length / 2;
    };

    const reset = () => {
        rig = { ...start, v: 0, steer: 0, ticks: 0, state: "ready", home: false, bumped: 0 };
        turned = 0;
        say.textContent = words.ready;
        begin.hidden = true;
        wakeUp();
    };
    const end = (state) => {
        rig.state = state;
        rig.v = 0;
        grip = null;
        say.textContent = words[state].replace("{time}", (rig.ticks / 60).toFixed(1));
        begin.textContent = words.again;
        begin.hidden = false;
        held.clear();
    };
    const toward = (value, goal, by) => (value < goal ? Math.min(goal, value + by) : Math.max(goal, value - by));

    const step = () => {
        const dt = 1 / 60;
        const drive = (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0);
        // Let go, the wheel comes back on its own as the truck rolls.
        if (!grip && rig.v) turned = toward(turned, 0, ((FULL_TURN * RIG.steerRate) / RIG.steer) * dt);
        const turn = clamp((held.has("left") ? 1 : 0) - (held.has("right") ? 1 : 0) - turned / FULL_TURN, -1, 1);
        rig.steer = toward(rig.steer, turn * RIG.steer, RIG.steerRate * dt);
        const before = rig.v;
        if (drive && rig.v && drive > 0 !== rig.v > 0) rig.v = toward(rig.v, 0, 6 * dt);
        else {
            const goal = drive * (drive > 0 ? 6 : 3);
            rig.v = toward(rig.v, goal, (Math.abs(rig.v) < Math.abs(goal) ? 2.5 : 3.2) * dt);
        }
        if (rig.v || rig.ticks) rig.ticks++;
        const { x, y, h, t } = rig;
        const ds = ((before + rig.v) / 2) * dt;
        const bend = Math.tan(rig.steer) / RIG.wheelbase;
        const mid = rig.h + (bend * ds) / 2;
        const swing = (head, tail) => (Math.sin(head - tail) - RIG.hitch * bend * Math.cos(head - tail)) / RIG.trailerAxle;
        rig.t += ds * swing(mid, t + (ds / 2) * swing(h, t));
        rig.x += ds * Math.cos(mid);
        rig.y += ds * Math.sin(mid);
        rig.h += bend * ds;
        const [truck, trailer] = bodies();
        rig.home = inBay(trailer);
        if (meet(truck, trailer)) return end("folded");
        // A bump stops the rig where it was and costs three seconds, as in the game.
        if (parked.some((car) => meet(truck, car) || meet(trailer, car))) {
            Object.assign(rig, { x, y, h, t, v: 0, home: false });
            if (!rig.bumped) rig.ticks += 180;
            rig.bumped = 90;
        } else if (rig.bumped) rig.bumped--;
        if (rig.x > 22 || rig.x < -9 || Math.abs(rig.y) > 11) return end("away");
        if (rig.home && !drive && Math.abs(rig.v) < 0.02) return end("parked");
        const text = rig.bumped ? words.bump : rig.home ? words.stop : words.ready;
        if (say.textContent !== text) say.textContent = text;
    };

    const draw = () => {
        const { w, h, density } = fit(canvas);
        if (!w) return;
        const tall = w < h;
        const camera = tall ? { x: 9.8, y: 0, sx: w / 2, sy: h / 2, m: Math.max(w / 22, h / 27.5), turn: Math.PI / 2 } : { x: 8.4, y: 0.2, sx: w / 2, sy: h / 2, m: Math.max(w / 31, h / 19), turn: 0 };
        aim(ctx, density, camera);
        drawStreet(ctx, images);
        if (rig.home || rig.state === "parked") drawBay(ctx);
        drawRig(ctx, images, rig, rig.v < -0.05);
        clock.textContent = (rig.ticks / 60).toFixed(1);
        rim.style.rotate = `${grip || turned ? turned : (-rig.steer / RIG.steer) * FULL_TURN}rad`;
        for (const pedal of pedals) pedal.classList.toggle("is-down", held.has(pedal.dataset.pedal === "1" ? "up" : "down"));
    };
    const tick = (stamp) => {
        frame = 0;
        owed += Math.min(stamp - last, 100);
        last = stamp;
        const playing = on && (rig.state === "ready");
        while (owed >= 1000 / 60) {
            owed -= 1000 / 60;
            if (playing && rig.state === "ready") step();
        }
        draw();
        if (playing) frame = requestAnimationFrame(tick);
    };
    const wakeUp = () => {
        if (frame || !images) return;
        last = performance.now();
        owed = 0;
        frame = requestAnimationFrame(tick);
    };

    const go = () => {
        on = true;
        reset();
    };
    begin.addEventListener("click", go);
    const keys = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    addEventListener("keydown", (event) => {
        if (!on || event.ctrlKey || event.metaKey || event.altKey) return;
        const { top, bottom } = canvas.getBoundingClientRect();
        if (bottom < innerHeight * 0.3 || top > innerHeight * 0.7) return;
        if (event.key === "r" || event.key === "R") return go();
        const name = keys[event.key];
        if (!name) return;
        event.preventDefault();
        if (rig.state === "ready") held.add(name);
        wakeUp();
    });
    addEventListener("keyup", (event) => held.delete(keys[event.key]));
    addEventListener("blur", () => held.clear());
    for (const pedal of pedals) {
        const name = pedal.dataset.pedal === "1" ? "up" : "down";
        const press = (event) => {
            event.preventDefault();
            if (!on || rig.state !== "ready") go();
            held.add(name);
            pedal.setPointerCapture?.(event.pointerId);
        };
        pedal.addEventListener("pointerdown", press);
        for (const over of ["pointerup", "pointercancel", "lostpointercapture"]) pedal.addEventListener(over, () => held.delete(name));
        pedal.addEventListener("contextmenu", (event) => event.preventDefault());
    }
    // The wheel follows the angle of the finger around its middle.
    const reach = (event) => {
        const { left, top, width, height } = rim.getBoundingClientRect();
        return [event.clientX - left - width / 2, event.clientY - top - height / 2];
    };
    wheel.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        if (!on) go();
        if (rig.state !== "ready" || grip) return;
        const [x, y] = reach(event);
        // Taken by its middle, it turns as if held at the top.
        const lift = Math.hypot(x, y) < 20 ? 40 : 0;
        grip = { id: event.pointerId, angle: Math.atan2(y - lift, x), lift };
        wheel.setPointerCapture(event.pointerId);
    });
    wheel.addEventListener("pointermove", (event) => {
        if (event.pointerId !== grip?.id) return;
        const [x, y] = reach(event);
        if (Math.hypot(x, y - grip.lift) < 14) return;
        const angle = Math.atan2(y - grip.lift, x);
        const swept = angle - grip.angle;
        turned = clamp(turned + swept - 2 * Math.PI * Math.round(swept / (2 * Math.PI)), -FULL_TURN, FULL_TURN);
        grip.angle = angle;
    });
    for (const over of ["pointerup", "pointercancel", "lostpointercapture"]) wheel.addEventListener(over, (event) => {
        if (event.pointerId === grip?.id) grip = null;
    });

    root.hidden = false;
    loadArt().then((loaded) => {
        images = loaded;
        reset();
        begin.textContent = words.begin;
        begin.hidden = false;
        draw();
        new ResizeObserver(draw).observe(canvas);
    });
}
yardGame(find(".yard-game"));
