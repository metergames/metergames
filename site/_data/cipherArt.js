// Artwork for the Cipher page, drawn once at build time. Moonlight always comes from the right.
const scatter = (i, salt) => {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
};
const n = (value) => Number(value.toFixed(1));
const list = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join("");
const box = (x, y, w, h, fill, r = 0, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${more}/>`;
const oval = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${more}/>`;
const path = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
const stroke = (d, color, w = 2, more = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const svg = (w, h, inner, more = "") => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" ${more}>${inner}</svg>`;

/* The night sky, 1600 by 900. */
const stars = svg(1600, 900, list(130, (i) =>
    dot(1600 * scatter(i, 1), 430 * scatter(i, 2) ** 1.3, 0.7 + 1.5 * scatter(i, 3), "#fff", `opacity="${n(0.25 + 0.7 * scatter(i, 4))}"`)));

const moon = svg(220, 220, `
    <defs><radialGradient id="moon-glow"><stop stop-color="#fff3cf" stop-opacity=".55"/><stop offset=".42" stop-color="#cfe6f5" stop-opacity=".16"/><stop offset="1" stop-color="#cfe6f5" stop-opacity="0"/></radialGradient></defs>
    ${dot(110, 110, 110, "url(#moon-glow)")}${dot(110, 110, 44, "#fdf1cd")}
    ${dot(95, 98, 9, "#e8dab2")}${dot(122, 118, 12, "#e8dab2")}${dot(101, 130, 5, "#e8dab2")}${dot(128, 91, 5, "#e8dab2")}`);

const glowId = (i) => `lamp-${i}`;
const room = (i, wall, floor, inner, lamp = [180, 40]) => svg(360, 230, `
    <defs><radialGradient id="${glowId(i)}" cx="${lamp[0] / 360}" cy="${lamp[1] / 230}" r=".95"><stop stop-color="#ffdf9c" stop-opacity=".62"/><stop offset=".55" stop-color="#ffb65c" stop-opacity=".16"/><stop offset="1" stop-color="#1c0f0a" stop-opacity=".55"/></radialGradient></defs>
    ${box(0, 0, 360, 230, wall)}${inner}${box(0, 204, 360, 26, floor)}${box(0, 204, 360, 4, "#00000040")}${box(0, 0, 360, 230, `url(#${glowId(i)})`)}`,
    'preserveAspectRatio="xMidYMax slice"');
const hangingLamp = (x, y) => `${stroke(`M${x} 0V${y}`, "#20130e", 3)}${path(`M${x - 22} ${y + 18}Q${x} ${y - 14} ${x + 22} ${y + 18}Z`, "#e0a94f")}${dot(x, y + 20, 6, "#fff3c9")}`;
const brass = "#d9a650", wood = "#7a4a30", woodDark = "#50301f", paper = "#f3e5c4";

const rooms = [
    ["The Front Desk", room(0, "#7c3f3b", "#3a2018", `
        ${list(9, (i) => box(i * 42, 0, 20, 204, "#8c4a45"))}${hangingLamp(250, 44)}
        ${box(36, 40, 104, 84, woodDark, 3)}${list(12, (i) => `${dot(52 + (i % 4) * 24, 60 + Math.floor(i / 4) * 24, 3, brass)}${i === 10 ? "" : stroke(`M${52 + (i % 4) * 24} ${64 + Math.floor(i / 4) * 24}v8`, brass, 3)}`)}
        ${box(170, 138, 176, 66, wood, 4)}${box(162, 130, 190, 12, "#9c6544", 3)}${list(4, (i) => box(182 + i * 40, 152, 30, 42, woodDark, 2))}
        ${path("M206 130a17 17 0 0 1 34 0Z", brass)}${dot(223, 111, 4, brass)}${box(270, 100, 54, 30, "#2a1518", 6)}${path("M262 100q34 -22 70 0l-4 9q-30 -14 -62 0Z", "#3d1d20")}${dot(297, 116, 10, paper)}${list(6, (i) => dot(297 + 6.4 * Math.cos(i), 116 + 6.4 * Math.sin(i), 1.6, "#2a1518"))}`, [250, 60])],
    ["The Wallpaper", room(1, "#2d5142", "#3a2018", `
        ${list(8, (i) => `${box(i * 46, 0, 23, 204, "#345d4c")}${list(5, (k) => stroke(`M${i * 46 + 23} ${k * 44 + 36}q-11 -10 -9 -22M${i * 46 + 23} ${k * 44 + 36}q11 -10 9 -22M${i * 46 + 23} ${k * 44 + 40}v-28`, "#78a588", 2, 'opacity=".75"'))}`)}
        ${path("M222 0H322L306 76 286 60 270 92 246 66 232 80Z", "#c9ad83")}${path("M232 80 246 66 270 92 262 122 240 116Z", "#e3cba2")}
        ${stroke("M300 0C296 60 330 90 318 150S330 196 326 204", brass, 3)}${box(58, 150, 88, 8, "#9c6544", 3)}${stroke("M70 158 62 204M134 158 142 204", wood, 6)}
        ${path("M84 150q-7 -26 18 -28t18 28Z", "#b65f4a")}${stroke("M102 122q-16 -22 -30 -24M102 122q-2 -26 6 -38M102 122q14 -20 26 -20", "#4d8f6c", 5)}`, [110, 70])],
    ["The Pantry", room(2, "#8a6a48", "#3a2a1c", `
        ${list(3, (r) => `${box(24, 56 + r * 52, 312, 8, wood, 2)}${list(8, (c) => { const x = 36 + c * 38, h = 24 + 12 * scatter(c, r + 3);
            const color = ["#b64a3c", "#d99a3d", "#6e8f4c", "#cdbd8f", "#7d4a72"][Math.floor(5 * scatter(c + r * 9, 2))];
            return r === 1 && c === 5 ? "" : `${box(x, 56 + r * 52 - h, 24, h, color, 4)}${box(x + 3, 56 + r * 52 - h - 5, 18, 6, "#3a2a1c", 2)}${box(x + 4, 56 + r * 52 - h * 0.66, 16, h * 0.34, paper, 1)}`; })}`)}
        ${path("M30 204V178h46v26Z", "#a57c4c")}${stroke("M30 188h46M30 196h46", "#7b5833", 2)}${stroke("M280 204q14 -40 40 0", "#cdbd8f", 5)}`, [180, 30])],
    ["The Shutters", room(3, "#46657a", "#2c2a30", `
        ${[40, 144, 248].map((x, i) => `${box(x, 44, 74, 112, "#0d1c33")}${list(9, (k) => dot(x + 8 + 58 * scatter(k, i + 1), 52 + 96 * scatter(k, i + 5), 1.7, "#fff", 'opacity=".9"'))}
            ${i === 1 ? list(2, (s) => `${box(x + s * 37, 44, 37, 112, "#2b665f")}${list(10, (k) => stroke(`M${x + s * 37 + 5} ${54 + k * 10}h27`, "#1c4843", 3))}`)
            : `${box(x - 24, 44, 24, 112, "#2b665f")}${box(x + 74, 44, 24, 112, "#38807a")}${list(10, (k) => stroke(`M${x - 20} ${54 + k * 10}h16M${x + 78} ${54 + k * 10}h16`, "#1c4843", 3))}`}
            ${box(x - 6, 156, 86, 9, "#d9e2e6", 2)}${stroke(`M${x + 37} 165v24`, brass, 2)}${dot(x + 37, 192, 5, brass)}`).join("")}`, [330, 20])],
    ["The Courtyard", room(4, "#142a47", "#b9d6e8", `
        ${list(26, (i) => dot(360 * scatter(i, 8), 110 * scatter(i, 9), 1.4, "#fff", 'opacity=".85"'))}${dot(300, 40, 17, "#fdf1cd")}
        ${path("M0 120H360V160H0Z", "#5a4450")}${list(10, (i) => box(i * 38 - 8, 112, 26, 12, "#eaf4fa", 6))}
        ${path("M0 152Q180 136 360 152V230H0Z", "#c5dfee")}${path("M60 204 74 172 98 160 122 174 130 204Z", "#4a5a70")}${path("M74 172 98 160 122 174 108 178 96 172 84 180Z", "#fff")}
        ${path("M240 196 250 172 270 166 288 180 292 196Z", "#4a5a70")}${path("M250 172 270 166 288 180 268 178Z", "#fff")}
        ${list(9, (i) => oval(150 + i * 11, 198 - i * 4.4 + (i % 2) * 5, 3.4, 2.4, "#6f93ad"))}`, [300, 40])],
    ["The Chess Table", room(5, "#5a4030", "#2c1b13", `
        ${box(232, 30, 96, 130, "#e6cfa0", 48)}${box(239, 37, 82, 118, "#1b3454", 41)}${list(14, (i) => dot(246 + 68 * scatter(i, 21), 52 + 96 * scatter(i, 22), 1.8, "#fff", 'opacity=".85"'))}
        ${stroke("M280 38V154M240 98H320", "#e6cfa0", 4)}${path("M222 26q26 60 4 134h-14V26ZM338 26q-26 60 -4 134h14V26Z", "#8f3b36")}${stroke("M206 26H354", brass, 5)}
        ${box(44, 142, 150, 11, "#9c6544", 3)}${stroke("M112 153V200M84 204 112 188 140 204", wood, 9)}
        ${list(8, (c) => box(58 + c * 15, 134, 15, 8, c % 2 ? "#e8d4ac" : "#6a4028"))}
        ${path("M92 134c0 -22 18 -26 16 -40 -9 6 -17 9 -21 4 1 -14 15 -16 18 -28 20 3 28 22 24 42 -2 9 -1 14 1 22Z", "#f7efdc")}${dot(108, 84, 2.4, "#2c1b13")}
        ${path("M154 134q3 -12 -2 -18h14q-5 6 -2 18Z", "#2c1b13")}${dot(159, 111, 6.5, "#2c1b13")}`, [120, 20])],
    ["The Safe", room(6, "#4f5a48", "#2a2018", `
        ${list(9, (i) => box(i * 42 + 10, 0, 3, 204, "#5d6a55"))}${box(24, 48, 88, 68, brass, 2)}${box(30, 54, 76, 56, "#29455c")}${path("M30 110 52 80 68 96 84 72 106 110Z", "#6d8ea3")}${dot(90, 66, 6, "#fdf1cd")}
        ${box(22, 150, 92, 8, "#9c6544", 3)}${stroke("M32 158V204M104 158V204", wood, 6)}${path("M52 128h30l8 14H44Z", "#e0a94f")}${stroke("M67 142v8", brass, 4)}
        ${box(142, 46, 152, 152, "#17352f", 8)}${box(150, 54, 136, 136, "#2b6458", 6)}${box(160, 64, 116, 116, "#23564b", 4)}
        ${dot(218, 122, 34, "#0f2722")}${dot(218, 122, 29, brass)}${dot(218, 122, 20, "#17352f")}${list(12, (i) => stroke(`M${n(218 + 23 * Math.cos(i * 0.5236))} ${n(122 + 23 * Math.sin(i * 0.5236))}L${n(218 + 27 * Math.cos(i * 0.5236))} ${n(122 + 27 * Math.sin(i * 0.5236))}`, "#5e4215", 2))}${stroke("M218 122 230 108", paper, 4)}
        ${stroke("M262 108v28M252 122h20", brass, 5)}${box(150, 198, 18, 8, "#0f2722")}${box(268, 198, 18, 8, "#0f2722")}`, [218, 20])],
    ["The Floor Plan", room(7, "#3d3550", "#2a1c22", `
        ${hangingLamp(180, 34)}${box(70, 62, 220, 104, "#1a4470", 2)}${stroke("M84 76H276V152H84ZM150 76V112H84M150 112V152M206 76V120H276M206 120V152", "#b9d8ef", 3)}${stroke("M150 126h20M206 100v-12", "#1a4470", 5)}
        ${box(46, 172, 268, 10, "#9c6544", 3)}${stroke("M70 182 60 204M290 182 300 204", wood, 8)}${stroke("M226 170 262 132", "#e8c06a", 5)}${path("M222 174 226 166 230 170Z", "#2a1c22")}
        ${path("M98 172q-3 -17 12 -17t12 17Z", "#e8e2d2")}${stroke("M122 160q11 1 4 9", "#e8e2d2", 3)}`, [180, 50])],
    ["The Top Hall", svg(740, 190, `
        <defs><linearGradient id="hall-glow" x2="1"><stop stop-color="#ffcf7d" stop-opacity=".75"/><stop offset=".5" stop-color="#ffb65c" stop-opacity=".25"/><stop offset="1" stop-color="#1c0f0a" stop-opacity=".3"/></linearGradient></defs>
        ${box(0, 0, 740, 190, "#4c3148")}${list(19, (i) => box(i * 40, 0, 18, 166, "#573a53"))}
        ${[92, 212, 332, 452, 572].map((x) => `${box(x, 26, 66, 122, brass, 33)}${box(x + 6, 32, 54, 110, "#9fc3d8", 27)}${path(`M${x + 14} 116 ${x + 44} 40h9L${x + 20} 128Z`, "#d8edf6", 'opacity=".7"')}`).join("")}
        ${path("M664 166V78a30 30 0 0 1 60 0V166Z", brass)}${path("M670 166V79a24 24 0 0 1 48 0V166Z", "#20121f")}
        ${box(26, 130, 40, 36, wood, 2)}${box(41, 104, 10, 26, paper, 2)}${path("M46 104q-9 -10 0 -24q9 14 0 24Z", "#ffd56b")}
        ${stroke("M52 92H152L186 62H306L340 92H484L520 66H664", "#fff0b8", 4, 'opacity=".8"')}
        ${box(0, 166, 740, 24, "#2f1d2b")}${box(0, 0, 740, 190, "url(#hall-glow)")}`, 'preserveAspectRatio="xMidYMid slice"')],
    ["The Little Door", svg(300, 230, `
        <defs><radialGradient id="attic-glow" cy=".8" r=".8"><stop stop-color="#ffe6a8" stop-opacity=".85"/><stop offset=".5" stop-color="#ffb65c" stop-opacity=".3"/><stop offset="1" stop-color="#1c0f0a" stop-opacity=".1"/></radialGradient></defs>
        ${path("M150 0 300 230H0Z", "#4a3226")}${stroke("M150 0V60M110 62H190M74 118H226M40 172H260", "#5f4231", 5)}
        ${path("M112 210V150a38 38 0 0 1 76 0V210Z", "#2b170f")}${path("M119 210V151a31 31 0 0 1 62 0V210Z", "#96573a")}${stroke("M140 210V124M160 210V124", "#7b432b", 2)}
        ${dot(172, 170, 4, brass)}${box(134, 140, 32, 20, brass, 3)}<text x="150" y="155.500" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="15" fill="#3a2015">13</text>
        ${stroke("M121 210H179", "#fff0b8", 6)}${path("M0 230 14 208H286L300 230Z", "#2f1d14")}${path("M150 0 300 230H0Z", "url(#attic-glow)")}`)],
];

const roof = svg(860, 330, `
    ${stroke("M430 8V-46M408 -26H452", brass, 4)}${path("M444 -34 462 -26 444 -18Z", brass)}
    ${path("M430 6 846 318H14Z", "#6e3438")}${list(11, (r) => stroke(`M${n(430 - (r + 1) * 37)} ${34 + r * 27}H${n(430 + (r + 1) * 37)}`, "#532629", 4))}
    ${path("M430 0C470 26 500 58 546 88 520 92 512 78 494 84 476 90 472 70 452 74 436 78 430 60 410 72 392 82 384 74 366 84 350 92 340 86 316 88 360 58 390 26 430 0Z", "#eef6fb")}
    ${path("M0 318Q40 296 78 306T170 300T280 306T400 300T520 306T640 299T760 306T860 312V330H0Z", "#eef6fb")}`, 'class="hotel-roof"');

const pine = (x, y, h, tone) => `${box(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.14, "#141c26")}${list(4, (i) => { const w = h * (0.34 - i * 0.07), top = y - h * (0.42 + i * 0.19);
    return `${path(`M${n(x - w)} ${n(y - h * (0.1 + i * 0.19))}L${n(x)} ${n(top)} ${n(x + w)} ${n(y - h * (0.1 + i * 0.19))}Z`, tone)}${path(`M${n(x - w * 0.42)} ${n(top + h * 0.135)}L${n(x)} ${n(top)} ${n(x + w * 0.42)} ${n(top + h * 0.135)}q${n(-w * 0.2)} -6 ${n(-w * 0.42)} 3t${n(-w * 0.42)} -3Z`, "#d8e8f3", 'opacity=".85"')}`; })}`;
const mountains = svg(1600, 700, `
    ${path("M0 470 190 250 330 380 560 120 760 350 930 230 1130 420 1350 170 1600 400V700H0Z", "#1d3a56")}
    ${path("M560 120 660 236 610 226 566 262 520 220 470 222ZM1350 170 1440 256 1392 250 1352 284 1306 246 1268 246ZM190 250 254 312 206 306 160 318 140 308Z", "#c3d9e8", 'opacity=".34"')}
    ${path("M0 590Q260 500 520 566T1040 560T1600 540V700H0Z", "#2a4a66")}
    ${list(17, (i) => pine(40 + i * 98 + 30 * scatter(i, 2), 610 + 26 * scatter(i, 3), 120 + 70 * scatter(i, 4), i % 2 ? "#17324a" : "#1c3b53"))}`, 'preserveAspectRatio="xMidYMax slice"');

module.exports = { stars, moon, rooms, roof, mountains };
