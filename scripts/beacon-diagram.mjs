// Standalone diagram of the two-beacon circular dispatch.
// Run: node scripts/beacon-diagram.mjs   (writes img/beacon-directed.svg)
import {writeFileSync} from "node:fs";
import {chordDirected, ribbonArrow} from "../src/index.js";

const matrix = [[5, 2], [0, 3]];
const pad = 0.4;
const chords = chordDirected().padAngle(pad)(matrix);
const [eastLoop, cross, westLoop] = chords;
const [east, west] = chords.groups;

const W = 1100, H = 1180;
const CX = 550, CY = 560;
const R = 180;            // outer arc radius
const R_BAND_IN = 132;    // inner edge of the arc band, just inside the ribbon rim
const R_IN = 140;         // ribbon radius; arrowheads span R_IN -> R_IN + headRadius
const HEAD = 22;          // arrowhead length, so its tip stops just inside the band
const TAU = 2 * Math.PI;

// d3 angles start at 12 o'clock and run clockwise; convert to screen coordinates.
const pt = (r, a) => [CX + r * Math.sin(a), CY - r * Math.cos(a)];
const f4 = x => Number(x.toFixed(4));
const f2 = x => Number(x.toFixed(2));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

function bandPath(g) {
  const [x0, y0] = pt(R, g.startAngle);
  const [x1, y1] = pt(R, g.endAngle);
  const [x2, y2] = pt(R_BAND_IN, g.endAngle);
  const [x3, y3] = pt(R_BAND_IN, g.startAngle);
  const large = g.endAngle - g.startAngle > Math.PI ? 1 : 0;
  return `M${f2(x0)},${f2(y0)}A${R},${R} 0 ${large} 1 ${f2(x1)},${f2(y1)}`
    + `L${f2(x2)},${f2(y2)}A${R_BAND_IN},${R_BAND_IN} 0 ${large} 0 ${f2(x3)},${f2(y3)}Z`;
}

function gapMark(a0, a1) {
  const [x0, y0] = pt(R + 12, a0);
  const [x1, y1] = pt(R + 12, a1);
  return `M${f2(x0)},${f2(y0)}A${R + 12},${R + 12} 0 0 1 ${f2(x1)},${f2(y1)}`;
}

// Angle ticks every 0.5, numeric labels every whole unit.
const ticks = [];
for (let a = 0; a <= TAU - 1e-9; a += 0.5) {
  const [x1, y1] = pt(R + 4, a);
  const [x2, y2] = pt(R + (a % 1 < 1e-9 ? 12 : 8), a);
  ticks.push(`<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="#94a3b8" stroke-width="1"/>`);
  if (a % 1 < 1e-9) {
    const [tx, ty] = pt(R + 27, a);
    ticks.push(`<text x="${f2(tx)}" y="${f2(ty)}" class="tick" text-anchor="middle" dominant-baseline="middle">${f4(a)}</text>`);
  }
}

// Segment labels at the mid-angle of each subgroup, with a dark chip so ribbons
// passing underneath never wash the text out.
function segLabel(sub, text, color) {
  const mid = (sub.startAngle + sub.endAngle) / 2;
  const [x, y] = pt((R + R_BAND_IN) / 2, mid);
  const w = 8 + text.length * 17;
  return `<rect x="${f2(x - w / 2)}" y="${f2(y - 13)}" width="${w}" height="26" rx="6" fill="#0f172a" fill-opacity="0.42"/>`
    + `<text x="${f2(x)}" y="${f2(y)}" class="seg" fill="${color}" text-anchor="middle" dominant-baseline="middle">${esc(text)}</text>`;
}

// Short beacon names at fixed compass positions so they never collide with segment labels.
function groupLabel(angle, name) {
  const [x, y] = pt(R + 62, angle);
  return `<text x="${f2(x)}" y="${f2(y)}" class="group" text-anchor="middle" dominant-baseline="middle">${esc(name)}</text>`;
}

function gapLabel(a0, a1, text) {
  const mid = (a0 + a1) / 2;
  const [x, y] = pt(R + 46, mid);
  return `<text x="${f2(x)}" y="${f2(y)}" class="gap" text-anchor="middle" dominant-baseline="middle">${esc(text)}</text>`;
}

function divider(a) {
  const [x0, y0] = pt(R_BAND_IN, a);
  const [x1, y1] = pt(R, a);
  return `<line x1="${f2(x0)}" y1="${f2(y0)}" x2="${f2(x1)}" y2="${f2(y1)}" stroke="#f8fafc" stroke-width="2"/>`;
}

const ribbon = ribbonArrow().radius(R_IN).headRadius(HEAD);

// Legend rows: [swatch color, text]
const legend = [
  ["#1d4ed8", "东塔外弧 0 → 3.2899，跨 3.2899，共 12 封 ＝ 5＋5＋2"],
  ["#60a5fa", "东塔收回 5：0 → 1.3708（1.3708）｜发出 5：1.3708 → 2.7416（1.3708）"],
  ["#fb923c", "东塔送出 2：2.7416 → 3.2899（0.5483），飘带箭头指向西塔"],
  ["#15803d", "西塔外弧 3.6899 → 5.8832，跨 2.1933，共 8 封 ＝ 3＋3＋2"],
  ["#86efac", "西塔收回 3：3.6899 → 4.5124（0.8225）｜发出 3：5.0607 → 5.8832（0.8225）"],
  ["#fb923c", "西塔收到 2：4.5124 → 5.0607（0.5483），与东塔送出同厚；回传为 0"],
  ["#f59e0b", "两段空档各 0.4（3.2899→3.6899、5.8832→6.2832），合计 0.8，圆在 6.2832 合上"]
];
const legendRows = legend.map(([color, text], i) => {
  const y = 912 + i * 32;
  return `<rect x="60" y="${y - 10}" width="18" height="18" rx="3" fill="${color}"/>`
    + `<text x="88" y="${y}" class="legend" dominant-baseline="middle">${esc(text)}</text>`;
}).join("\n  ");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Noto Sans CJK SC','PingFang SC','Microsoft YaHei',sans-serif">
  <rect width="${W}" height="${H}" fill="#f8fafc"/>
  <style>
    .title { font-size: 26px; font-weight: 700; fill: #0f172a; }
    .subtitle { font-size: 15px; fill: #475569; }
    .group { font-size: 24px; font-weight: 700; fill: #0f172a; }
    .seg { font-size: 16px; font-weight: 700; }
    .gap { font-size: 14px; fill: #b45309; font-weight: 700; }
    .tick { font-size: 11px; fill: #64748b; }
    .legend { font-size: 15px; fill: #334155; }
  </style>
  <text x="${CX}" y="46" class="title" text-anchor="middle">两座灯塔沿圆圈传令（有向 chord，空档 0.4）</text>
  <text x="${CX}" y="74" class="subtitle" text-anchor="middle">矩阵 [[5, 2], [0, 3]]：东塔记 5 封、送西塔 2 封；西塔记 3 封、回传 0 封</text>

  <!-- outer arc bands first, ribbons on top so the arrowheads stay visible -->
  <path d="${bandPath(east)}" fill="#1d4ed8" fill-opacity="0.92"/>
  <path d="${bandPath(west)}" fill="#15803d" fill-opacity="0.92"/>

  <!-- ribbons are generated around the origin (0,0), so translate the group to the center -->
  <g transform="translate(${CX},${CY})">
    <!-- self loops first, the cross-beacon order on top -->
    <path d="${ribbon(eastLoop)}" fill="#60a5fa" fill-opacity="0.5" stroke="#1d4ed8" stroke-width="1"/>
    <path d="${ribbon(westLoop)}" fill="#86efac" fill-opacity="0.5" stroke="#15803d" stroke-width="1"/>
    <path d="${ribbon(cross)}" fill="#fb923c" fill-opacity="0.85" stroke="#c2410c" stroke-width="1.2"/>
  </g>

  <!-- subgroup dividers -->
  ${divider(1.3708)}
  ${divider(2.7416)}
  ${divider(4.5124)}
  ${divider(5.0607)}

  <!-- gaps -->
  <path d="${gapMark(east.endAngle, west.startAngle)}" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5 4"/>
  <path d="${gapMark(west.endAngle, TAU)}" fill="none" stroke="#f59e0b" stroke-width="3" stroke-dasharray="5 4"/>
  ${gapLabel(east.endAngle, west.startAngle, "空档 0.4")}
  ${gapLabel(west.endAngle, TAU, "空档 0.4 · 合圆")}

  <!-- angle ticks -->
  ${ticks.join("\n  ")}

  <!-- segment labels -->
  ${segLabel(eastLoop.target, "收回 5", "#dbeafe")}
  ${segLabel(eastLoop.source, "发出 5", "#dbeafe")}
  ${segLabel(cross.source, "送出 2", "#ffedd5")}
  ${segLabel(westLoop.target, "收回 3", "#dcfce7")}
  ${segLabel(cross.target, "收到 2", "#ffedd5")}
  ${segLabel(westLoop.source, "发出 3", "#dcfce7")}

  <!-- beacon names at compass points -->
  ${groupLabel(Math.PI / 2, "东塔")}
  ${groupLabel(-Math.PI / 2, "西塔")}

  <!-- legend -->
  <line x1="40" y1="888" x2="${W - 40}" y2="888" stroke="#cbd5e1" stroke-width="1"/>
  ${legendRows}
</svg>
`;

writeFileSync(new URL("../img/beacon-directed.svg", import.meta.url), svg);
console.log("wrote img/beacon-directed.svg");
console.log("east group:", f4(east.startAngle), "->", f4(east.endAngle));
console.log("west group:", f4(west.startAngle), "->", f4(west.endAngle));
