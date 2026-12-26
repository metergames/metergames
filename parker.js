/* A small copy of Parker's level tool. The rules are the ones in LevelVehicle.cs: a random start and
   target that never share a space, a car in 59 of 100 other spaces, and two levels in six in reverse. */
const maker = document.querySelector(".maker");
const words = JSON.parse(maker.dataset.words);
const lot = maker.querySelector(".maker-lot");
const status = maker.querySelector(".maker-status");
const paints = ["#c6402f", "#e08a2c", "#3f9a4a", "#2f8f8a", "#3c62b8", "#7a4aa6", "#d8d5cc", "#4b4e5c", "#8a8f99", "#d9b63a"];
const below = (top) => Math.floor(Math.random() * top);
const level = { start: 0, target: 1, left: false, reverse: false, taken: [], paint: [] };
let bays = [];
let changed = new Set();

/* Spaces are 2.6 by 5 metres, in two double rows with an aisle around each. */
function build() {
    const across = lot.clientWidth < 560 ? 8 : 16;
    if (bays.length === across * 4) return false;
    bays = [];
    for (const [row, y] of [[0, 1], [1, 11.4], [2, 16.4], [3, 26.8]]) {
        for (let i = 0; i < across; i++) bays.push({ x: 1.4 + i * 2.6, y, down: row % 2 === 0 });
    }
    lot.setAttribute("viewBox", `0 0 ${across * 2.6 + 2.8} 32.8`);
    return true;
}

const shuffleCars = (odds) => {
    level.taken = bays.map((_, i) => below(100) > odds && i !== level.start && i !== level.target);
    level.paint = bays.map(() => paints[below(paints.length)]);
    changed = new Set(bays.keys());
};
const elsewhere = (other) => {
    let pick = below(bays.length);
    while (pick === other) pick = below(bays.length);
    level.taken[pick] = false;
    changed = new Set([pick]);
    return pick;
};
const make = {
    all() {
        level.start = below(bays.length);
        level.target = elsewhere(level.start);
        level.left = below(2) === 0;
        level.reverse = below(6) > 3;
        shuffleCars(40);
    },
    car: () => (level.start = elsewhere(level.target)),
    space: () => (level.target = elsewhere(level.start)),
    spots: () => shuffleCars(37),
};

// A car from above, nose up, in the middle of its space.
const car = (paint, stripes) => `
    <rect class="shade" x="-.86" y="-2.02" width="1.96" height="4.3" rx=".5"/>
    <rect x="-.95" y="-2.15" width="1.9" height="4.3" rx=".5" fill="${paint}"/>
    ${stripes ? '<path d="M-.42 -2.15h.28v4.3h-.28zM.14 -2.15h.28v4.3h-.28z" fill="#fff"/>' : ""}
    <path class="glass" d="M-.74 -.85Q0 -1.2 .74 -.85L.62 -.3H-.62zM-.6 1.5L-.7 1.1H.7L.6 1.5Q0 1.68 -.6 1.5z"/>`;

function draw() {
    const rows = [...new Set(bays.map((bay) => bay.y))];
    const lines = rows.map((y) => {
        const own = bays.filter((bay) => bay.y === y);
        const end = own.at(-1).x + 2.6;
        const wall = own[0].down ? y : y + 5;
        return `${[...own.map((bay) => bay.x), end].map((x) => `M${x.toFixed(2)} ${y}v5`).join("")}M${own[0].x} ${wall}H${end.toFixed(2)}`;
    }).join("");
    const inside = (bay, turn, body, name, n) => `<g transform="translate(${(bay.x + 1.3).toFixed(2)} ${bay.y + 2.5}) rotate(${turn})"><g class="${name}${changed.has(n) ? " is-new" : ""}" style="--n:${n}">${body}</g></g>`;
    const box = (name) => `<rect class="box ${name}" x="-1.1" y="-2.3" width="2.2" height="4.6"/>`;
    const arrow = '<path class="way" d="M0 -1.5L.85 -.3H.32V1.4H-.32V-.3H-.85z"/>';
    let marks = "";
    bays.forEach((bay, i) => {
        // Nose towards the aisle or away from it, as the tool turns them at random.
        const turn = (level.paint[i].charCodeAt(2) + i) % 2 ? 0 : 180;
        if (i === level.start) {
            const away = level.left ? 180 : 0;
            marks += inside(bay, away, `${box("start")}<path class="nose" d="M0 -1.7L.6 -.8H-.6z"/><g class="car">${car("#d3262b", true)}</g>`, "at", i);
        } else if (i === level.target) {
            // The arrow shows which way the car faces once parked.
            const nose = bay.down === level.reverse ? 180 : 0;
            marks += inside(bay, nose, box("target") + arrow, "at", i);
        } else if (level.taken[i]) {
            marks += inside(bay, turn, `${box("")}<g class="car">${car(level.paint[i])}</g>`, "at", i);
        }
    });
    lot.innerHTML = `<path class="lines" d="${lines}"/>${bays.map((bay, i) => `<rect class="bay" data-bay="${i}" x="${bay.x.toFixed(2)}" y="${bay.y}" width="2.6" height="5"/>`).join("")}${marks}`;
    changed = new Set();
    const cars = level.taken.filter(Boolean).length;
    status.textContent = `${words.status.replace("{cars}", cars).replace("{free}", bays.length - cars - 1)}${level.reverse ? ` ${words.backwards}` : ""}`;
    maker.querySelector('[data-make="reverse"]').checked = level.reverse;
}

maker.addEventListener("click", (event) => {
    const name = event.target.closest("button")?.dataset.make;
    const bay = event.target.closest(".bay")?.dataset.bay;
    if (name) make[name]();
    else if (bay !== undefined && Number(bay) !== level.start && Number(bay) !== level.target) {
        level.taken[bay] = !level.taken[bay];
        changed = new Set([Number(bay)]);
    } else return;
    draw();
});
maker.addEventListener("change", (event) => {
    if (event.target.dataset.make === "cars") lot.classList.toggle("no-cars", !event.target.checked);
    else {
        level.reverse = event.target.checked;
        draw();
    }
});

maker.hidden = false;
const refresh = () => {
    if (!build()) return;
    make.all();
    draw();
};
refresh();
addEventListener("resize", refresh);
