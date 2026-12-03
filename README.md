# beacon-arc-lab

Two beacons passing orders around a circle — a directed chord layout.

```
npm test          # run the unit tests (vitest)
npm run lint      # eslint
node scripts/beacon-diagram.mjs   # regenerate img/beacon-directed.svg
```

## The two-beacon matrix

Rows are the letters a beacon writes down, columns are the letters it
delivers. The east beacon keeps 5 and sends 2 west; the west beacon keeps
3 and answers with 0:

```js
const matrix = [
  [5, 2], // east: 5 kept, 2 sent west
  [0, 3]  // west: 0 sent east, 3 kept
];
```

`chordDirected().padAngle(0.4)(matrix)` counts each beacon's own letters
twice (one incoming copy, one outgoing copy) plus the letters crossing
beacons, so the outer arcs total 12 (east: 5 + 5 + 2) and 8
(west: 3 + 3 + 2), 20 letters overall. With a 0.4 gap on each side,
`k = (tau - 2 * 0.4) / 20` maps one letter to 0.27416 radians:

- east outer arc: `0 → 3.2899` (span 3.2899), split into
  take-back 5 `0 → 1.3708`, send-out 5 `1.3708 → 2.7416`,
  delivered 2 `2.7416 → 3.2899`;
- west outer arc: `3.6899 → 5.8832` (span 2.1933), split into
  take-back 3 `3.6899 → 4.5124`, received 2 `4.5124 → 5.0607`,
  send-out 3 `5.0607 → 5.8832`;
- the delivered 2 and received 2 are the same cross-beacon order, both
  0.5483 thick, drawn with `ribbonArrow` pointing at the west beacon;
- two 0.4 gaps (`3.2899 → 3.6899` and `5.8832 → 6.2832`) close the
  circle at tau = 6.2832.

Every one of these numbers is asserted in
`test/beacon-directed-test.js`, and `img/beacon-directed.svg` is the
matching diagram.
