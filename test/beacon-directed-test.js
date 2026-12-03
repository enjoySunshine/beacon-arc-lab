import {it, expect} from "vitest";
import {chordDirected, ribbonArrow} from "d3-chord";
import {assertInDelta} from "./asserts.js";

// Two beacons passing orders around a circle.
// Rows are written records, columns are deliveries:
//   east keeps 5, sends 2 to west;
//   west keeps 3, sends 0 back.
const matrix = [
  [5, 2], // east: 5 kept, 2 sent west
  [0, 3]  // west: 0 sent east, 3 kept
];
const pad = 0.4;
const f = x => Number(x.toFixed(4));

it("chordDirected().padAngle(0.4) sizes the two outer arcs to the directed totals", () => {
  const chords = chordDirected().padAngle(pad)(matrix);
  const groups = chords.groups;

  // East outer arc counts its own 5 twice (incoming back + outgoing) plus the 2 sent: 12.
  expect(groups[0].value).toBe(12);
  // West outer arc counts its own 3 twice plus the 2 received: 8.
  expect(groups[1].value).toBe(8);
  // The two outer arcs total 20 letters.
  expect(groups[0].value + groups[1].value).toBe(20);

  // k = (tau - 2 * 0.4) / 20 = 0.274159...
  assertInDelta(groups, [
    {index: 0, startAngle: 0.0000, endAngle: 3.2899, value: 12},
    {index: 1, startAngle: 3.6899, endAngle: 5.8832, value: 8}
  ], 1e-4);

  // Each gap is exactly padAngle wide, one between the arcs and one closing the circle.
  expect(f(groups[1].startAngle - groups[0].endAngle)).toBe(0.4);
  expect(f(2 * Math.PI - groups[1].endAngle)).toBe(0.4);
  // Arcs plus two gaps close exactly on tau (6.2832).
  expect(f(groups[0].endAngle - groups[0].startAngle
    + groups[1].endAngle - groups[1].startAngle
    + 2 * pad)).toBe(f(2 * Math.PI));
});

it("splits the east arc into take-back 5, send-out 5 and delivered 2", () => {
  const chords = chordDirected().padAngle(pad)(matrix);
  const [loopEast, cross] = chords;

  // The east self-loop is the same chord at both ends and spans the first 10 letters,
  // written twice at 5 letters each.
  assertInDelta(loopEast, {
    source: {index: 0, startAngle: 1.3708, endAngle: 2.7416, value: 5},
    target: {index: 0, startAngle: 0.0000, endAngle: 1.3708, value: 5}
  }, 1e-4);
  expect(f(loopEast.target.endAngle - loopEast.target.startAngle)).toBe(1.3708);
  expect(f(loopEast.source.endAngle - loopEast.source.startAngle)).toBe(1.3708);

  // The 2-letter order handed to west starts where the send-out copy ends.
  assertInDelta(cross.source, {index: 0, startAngle: 2.7416, endAngle: 3.2899, value: 2}, 1e-4);
  expect(f(cross.source.endAngle - cross.source.startAngle)).toBe(0.5483);

  // The three east pieces add up to the whole east span.
  const east = chords.groups[0];
  expect(f(1.3708 + 1.3708 + 0.5483)).toBe(f(east.endAngle - east.startAngle));
});

it("splits the west arc into take-back 3, received 2 and send-out 3", () => {
  const chords = chordDirected().padAngle(pad)(matrix);
  const [, cross, loopWest] = chords;

  // The received 2 letters land first, with the same 0.5483 thickness as east's delivery.
  assertInDelta(cross.target, {index: 1, startAngle: 4.5124, endAngle: 5.0607, value: 2}, 1e-4);
  expect(f(cross.target.endAngle - cross.target.startAngle))
    .toBe(f(cross.source.endAngle - cross.source.startAngle));

  // The west self-loop takes 3 letters back and sends 3 out, each 0.8225 thick.
  assertInDelta(loopWest, {
    source: {index: 1, startAngle: 5.0607, endAngle: 5.8832, value: 3},
    target: {index: 1, startAngle: 3.6899, endAngle: 4.5124, value: 3}
  }, 1e-4);
  expect(f(loopWest.target.endAngle - loopWest.target.startAngle)).toBe(0.8225);
  expect(f(loopWest.source.endAngle - loopWest.source.startAngle)).toBe(0.8225);

  // The three west pieces add up to the whole west span.
  const west = chords.groups[1];
  expect(f(0.8225 + 0.5483 + 0.8225)).toBe(f(west.endAngle - west.startAngle));
});

it("keeps exactly one cross-beacon order and two self loops, all boundaries contiguous", () => {
  const chords = chordDirected().padAngle(pad)(matrix);

  // Only the east -> west order crosses a beacon; west answers with 0 letters.
  expect(chords).toHaveLength(3);
  const cross = chords.find(d => d.source.index !== d.target.index);
  expect(cross.source.value).toBe(2);
  expect(cross.target.value).toBe(2);
  expect(matrix[1][0]).toBe(0);

  // Contiguous boundaries along the east arc.
  expect(f(chords[0].target.endAngle)).toBe(f(chords[0].source.startAngle));
  expect(f(chords[0].source.endAngle)).toBe(f(cross.source.startAngle));
  // Contiguous boundaries along the west arc.
  expect(f(chords[2].target.endAngle)).toBe(f(cross.target.startAngle));
  expect(f(cross.target.endAngle)).toBe(f(chords[2].source.startAngle));

  // The two gaps together (0.8) are wider than the cross-beacon piece (0.5483).
  expect(f(2 * pad - (cross.source.endAngle - cross.source.startAngle))).toBe(0.2517);
});

it("draws every piece through ribbonArrow without throwing", () => {
  const chords = chordDirected().padAngle(pad)(matrix);
  const ribbon = ribbonArrow().radius(260).headRadius(24);
  for (const chord of chords) expect(typeof ribbon(chord)).toBe("string");
});
