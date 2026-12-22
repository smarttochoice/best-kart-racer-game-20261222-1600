// Closed Catmull-Rom spline tracks: sampling, nearest-point progress,
// grid slots, item-box rows, corner markers, scenery placement.

export function buildTrack(circuit, opts = {}) {
  let pts = circuit.points.map((p) => ({ x: opts.mirror ? -p.x : p.x, y: p.y }));
  if (opts.reverse) pts = pts.slice().reverse();
  const samples = [];
  const per = 28;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      samples.push({ x, y });
    }
  }
  // tangents, normals, cumulative length
  let length = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.dx = b.x - a.x; a.dy = b.y - a.y;
    const m = Math.hypot(a.dx, a.dy) || 1;
    a.tx = a.dx / m; a.ty = a.dy / m; a.nx = -a.ty; a.ny = a.tx;
    a.seg = m; a.dist = length; length += m;
  }
  const itemRows = [];
  for (let k = 0; k < 8; k++) {
    const idx = Math.floor(((k + 0.5) / 8) * samples.length);
    itemRows.push(idx);
  }
  const cornerMarks = circuit.corners.map((name, c) => ({
    name, idx: Math.floor(((c + 0.15) / 6) * samples.length),
  }));
  return { circuit, samples, length, width: circuit.width, itemRows, cornerMarks, mirror: !!opts.mirror, reverse: !!opts.reverse };
}

export function pointAt(track, idx, lateral = 0) {
  const s = track.samples[((idx % track.samples.length) + track.samples.length) % track.samples.length];
  return { x: s.x + s.nx * lateral, y: s.y + s.ny * lateral, angle: Math.atan2(s.ty, s.tx), sample: s };
}

// Nearest sample search windowed around the kart's last index (fast, stable).
export function nearestIndex(track, x, y, hint) {
  const N = track.samples.length;
  let best = hint, bestD = Infinity;
  for (let o = -40; o <= 60; o++) {
    const i = ((hint + o) % N + N) % N;
    const s = track.samples[i];
    const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { idx: best, dist: Math.sqrt(bestD) };
}

export function gridSlot(track, slot) {
  // 8 karts, 2 columns, behind the start line (sample 0)
  const row = Math.floor(slot / 2), col = slot % 2;
  const back = 30 + row * 46;
  const idx = track.samples.length - Math.floor(back / (track.length / track.samples.length));
  const lateral = (col === 0 ? -1 : 1) * track.width * 0.22;
  const p = pointAt(track, idx, lateral);
  return { ...p, idx: ((idx % track.samples.length) + track.samples.length) % track.samples.length };
}

export function scenery(track, seedRnd) {
  // deterministic trees / rocks / lanterns kept clear of the road
  const items = [];
  const N = track.samples.length;
  for (let i = 0; i < 260; i++) {
    const idx = Math.floor(seedRnd() * N);
    const side = seedRnd() < 0.5 ? -1 : 1;
    const lat = side * (track.width * 0.75 + 40 + seedRnd() * 520);
    const p = pointAt(track, idx, lat);
    items.push({ x: p.x, y: p.y, kind: Math.floor(seedRnd() * 4), s: 0.7 + seedRnd() * 1.1, hue: seedRnd() });
  }
  return items;
}
