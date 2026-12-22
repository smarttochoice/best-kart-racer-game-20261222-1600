// EMBERLINE race engine — the one world rule:
// DRIFT LAYS A HOT EMBER TRAIL. Ride your own cooled embers next lap for
// boost; rivals can steal them first. Every corner is an investment.

import { CIRCUITS, DRIVERS, KARTS, ITEMS, CUPS, MODES, MEDAL_GOALS, SURFACES, mulberry } from "./data.js";
import { buildTrack, pointAt, nearestIndex, gridSlot, scenery } from "./track.js";

export const FIELD = 8;

export function newSession() {
  return {
    mode: "cup", cupIdx: 0, cupRace: 0, cupPoints: {}, // driverId -> points
    circuitIdx: 0, driverIdx: 0, kartIdx: 0,
    medals: new Set(), racesRun: 0, embersTotal: 0, wins: 0,
    screen: "menu", race: null, lastResult: null,
  };
}

export function startRace(session, opts = {}) {
  const mode = MODES.find((m) => m.id === session.mode);
  let circuitIdx = session.circuitIdx;
  if (session.mode === "cup" || session.mode === "mirror" || session.mode === "reverse" || session.mode === "knockout") {
    circuitIdx = CUPS[session.cupIdx].tracks[session.cupRace % 4];
  }
  const circuit = CIRCUITS[circuitIdx];
  const track = buildTrack(circuit, {
    mirror: session.mode === "mirror",
    reverse: session.mode === "reverse",
  });
  const rnd = mulberry(circuit.seed * 7 + session.racesRun * 131 + 17);
  const solo = session.mode === "time";
  const karts = [];
  const rivalIds = DRIVERS.map((d) => d.id).filter((id) => id !== session.driverIdx);
  for (let i = rivalIds.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rivalIds[i], rivalIds[j]] = [rivalIds[j], rivalIds[i]]; }
  const gridOrder = solo ? [session.driverIdx] : [session.driverIdx, ...rivalIds.slice(0, FIELD - 1)];
  // player starts mid-grid for a real race; shot staging may override
  if (!solo && !opts.playerPole) { gridOrder.splice(0, 1); gridOrder.splice(5, 0, session.driverIdx); }
  gridOrder.forEach((driverId, slot) => {
    const g = gridSlot(track, slot);
    const kartSpec = KARTS[driverId === session.driverIdx ? session.kartIdx : (driverId * 3 + 2) % KARTS.length];
    karts.push({
      driver: DRIVERS[driverId], kart: kartSpec, isPlayer: driverId === session.driverIdx,
      x: g.x, y: g.y, angle: g.angle, vx: 0, vy: 0, speed: 0,
      idx: g.idx, progress: -slot * 0.001, lap: 1, lapStart: 0, bestLap: Infinity,
      item: null, itemCount: 0, boost: 0, spin: 0, shield: 0, star: 0, ghost: 0, shrink: 0,
      drifting: 0, driftCharge: 0, embers: 0, stolen: 0, spins: 0,
      finished: false, finishTime: 0, eliminated: false, aiOffset: (rnd() - 0.5) * track.width * 0.55,
      aiWobble: rnd() * 10, hop: 0,
    });
  });
  const boxes = [];
  if (session.mode !== "zen") {
    for (const idx of track.itemRows) {
      for (const lat of [-0.3, 0, 0.3]) {
        const p = pointAt(track, idx, lat * track.width);
        boxes.push({ x: p.x, y: p.y, idx, taken: 0 });
      }
    }
  }
  const race = {
    session, mode, circuit, track, karts, boxes,
    embers: [], projectiles: [], slicks: [], particles: [],
    time: 0, countdown: opts.instant ? 0 : 3.2, state: opts.instant ? "racing" : "countdown",
    lapsTotal: session.mode === "rush" ? Infinity : circuit.laps,
    rushQuota: 120, message: "", messageT: 0, rnd,
    scenery: scenery(track, mulberry(circuit.seed + 99)),
    surface: SURFACES[circuit.surface],
  };
  karts.slice().sort((a, b) => b.progress - a.progress).forEach((k, i) => { k.place = i + 1; });
  race.player = karts.find((k) => k.isPlayer);
  session.race = race;
  session.screen = "race";
  return race;
}

function giveItem(race, kart) {
  // position-weighted: leaders get defence, tail gets rockets (classic kart law)
  const pos = kart.place || 4;
  const pool = pos <= 2 ? ["slick", "shield", "boost", "heart", "feather", "magnet"]
    : pos <= 5 ? ["rocket", "slick", "shield", "boost", "bomb", "ghost", "magnet", "feather"]
    : ["triple", "star", "bolt", "rocket", "bomb", "boost", "ghost", "heart"];
  const id = pool[Math.floor(race.rnd() * pool.length)];
  kart.item = ITEMS.find((i) => i.id === id);
  kart.itemCount = id === "triple" ? 3 : 1;
}

export function useItem(race, kart) {
  if (!kart.item || kart.spin > 0 || kart.finished) return;
  const id = kart.item.id;
  const ahead = race.karts.filter((k) => k !== kart && !k.finished && k.progress > kart.progress)
    .sort((a, b) => a.progress - b.progress)[0];
  if (id === "rocket" || id === "triple") {
    race.projectiles.push({ x: kart.x, y: kart.y, angle: kart.angle, speed: 620, owner: kart, target: ahead || null, life: 6, kind: "rocket" });
    kart.itemCount--; if (kart.itemCount <= 0) kart.item = null;
  } else if (id === "bomb") {
    race.projectiles.push({ x: kart.x, y: kart.y, angle: kart.angle, speed: 480, owner: kart, target: null, life: 1.1, kind: "bomb" });
    kart.item = null;
  } else if (id === "slick") {
    race.slicks = race.slicks.filter((sl) => sl.owner !== kart); race.slicks.push({ x: kart.x - Math.cos(kart.angle) * 34, y: kart.y - Math.sin(kart.angle) * 34, owner: kart, life: 14 });
    kart.item = null;
  } else if (id === "shield") { kart.shield = 12; kart.item = null; }
  else if (id === "star") { kart.star = 6; kart.boost = Math.max(kart.boost, 2.5); kart.item = null; }
  else if (id === "boost") { kart.boost = Math.max(kart.boost, 2.2); kart.item = null; }
  else if (id === "ghost") { kart.ghost = 6; kart.item = null; }
  else if (id === "feather") { kart.hop = 0.55; kart.item = null; }
  else if (id === "heart") { kart.spin = 0; kart.boost = Math.max(kart.boost, 1.2); kart.item = null; }
  else if (id === "magnet") {
    for (const e of race.embers) {
      const d = Math.hypot(e.x - kart.x, e.y - kart.y);
      if (d < 340 && e.age > 1) e.magnet = kart;
    }
    kart.item = null;
  } else if (id === "bolt") {
    for (const k of race.karts) if (k !== kart && k.progress > kart.progress && k.star <= 0) k.shrink = 5;
    kart.item = null;
  }
  burst(race, kart.x, kart.y, kart.driver.hue, 8);
}

function burst(race, x, y, hue, n) {
  for (let i = 0; i < n; i++) {
    const a = race.rnd() * Math.PI * 2, s = 40 + race.rnd() * 130;
    race.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + race.rnd() * 0.5, hue });
  }
}

function hitKart(race, kart, by) {
  if (kart.star > 0 || kart.ghost > 0 || kart.hop > 0.15 || kart.immune > 0) return;
  if (kart.shield > 0) { kart.shield = 0; burst(race, kart.x, kart.y, 200, 14); return; }
  kart.spin = 0.85; kart.immune = 2.4; kart.spins++; kart.speed *= 0.25;
  burst(race, kart.x, kart.y, 20, 16);
  if (kart.isPlayer) flash(race, "SPIN-OUT!");
}

function flash(race, msg) { race.message = msg; race.messageT = 2.2; }

function aiControl(race, kart, dt) {
  const N = race.track.samples.length;
  const sA = race.track.samples[kart.idx];
  const sB = race.track.samples[(kart.idx + 16) % N];
  let curve = Math.atan2(sB.ty, sB.tx) - Math.atan2(sA.ty, sA.tx);
  while (curve > Math.PI) curve -= Math.PI * 2;
  while (curve < -Math.PI) curve += Math.PI * 2;
  const look = 5 + Math.abs(kart.speed) * 0.011;
  const wob = Math.sin(race.time * 0.5 + kart.aiWobble) * race.track.width * 0.08;
  let p = pointAt(race.track, kart.idx + Math.floor(look), kart.aiOffset * 0.7 + wob);
  let tx = p.x, ty = p.y;
  if (kart.driver.aggression > 0.45) {
    for (const e of race.embers) {
      if (e.age > 3 && Math.hypot(e.x - kart.x, e.y - kart.y) < 240) { tx = e.x; ty = e.y; break; }
    }
  }
  if (kart.stuckT > 1.6) { const rp = pointAt(race.track, kart.idx + 6, 0); tx = rp.x; ty = rp.y; }
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  let diff = want - kart.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 1.9));
  const targetSpeed = 460 - Math.min(210, Math.abs(curve) * 240);
  return {
    steer,
    throttle: kart.speed < targetSpeed ? 1 : 0.25,
    brake: kart.speed > targetSpeed + 70,
    drift: Math.abs(curve) > 0.42 && Math.abs(diff) > 0.06 && kart.speed > 280 && kart.driver.driftLove > 0.45,
    useItem: !!kart.item && race.rnd() < dt * (0.08 + kart.driver.aggression * 0.22),
  };
}
function track_wobble(race) { return race.track.width * 0.12; }

export function updateRace(race, dt, input) {
  const session = race.session;
  if (race.state === "countdown") {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.state = "racing"; flash(race, "GO!"); }
    return;
  }
  if (race.state !== "racing") return;
  race.time += dt;
  if (race.messageT > 0) race.messageT -= dt;
  const N = race.track.samples.length;

  for (const kart of race.karts) {
    if (kart.finished || kart.eliminated) { kart.speed *= 0.98; moveKart(race, kart, dt); continue; }
    const ctrl = kart.isPlayer ? input : aiControl(race, kart, dt);
    if (ctrl.useItem) useItem(race, kart);
    stepKart(race, kart, ctrl, dt);
  }

  // kart-kart bumps
  for (let i = 0; i < race.karts.length; i++) for (let j = i + 1; j < race.karts.length; j++) {
    const a = race.karts[i], b = race.karts[j];
    if (a.ghost > 0 || b.ghost > 0) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 40) {
      const push = (40 - d) / 2, ux = dx / d, uy = dy / d;
      const wa = b.kart.weight / (a.kart.weight + b.kart.weight);
      a.x -= ux * push * wa * 2 * 0.5; a.y -= uy * push * wa * 2 * 0.5;
      b.x += ux * push * (1 - wa); b.y += uy * push * (1 - wa);
      if (a.star > 0) hitKart(race, b, a);
      if (b.star > 0) hitKart(race, a, b);
    }
  }

  // item boxes
  for (const box of race.boxes) {
    if (box.taken > 0) { box.taken -= dt; continue; }
    for (const kart of race.karts) {
      if (!kart.item && !kart.finished && Math.hypot(kart.x - box.x, kart.y - box.y) < 34) {
        giveItem(race, kart); box.taken = 6;
        if (kart.isPlayer) flash(race, kart.item.icon + " " + kart.item.name);
        break;
      }
    }
  }

  // projectiles
  for (const pr of race.projectiles) {
    pr.life -= dt;
    if (pr.kind === "rocket" && pr.target && !pr.target.finished) {
      const want = Math.atan2(pr.target.y - pr.y, pr.target.x - pr.x);
      let diff = want - pr.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      pr.angle += Math.max(-1.9 * dt, Math.min(1.9 * dt, diff));
    }
    pr.x += Math.cos(pr.angle) * pr.speed * dt;
    pr.y += Math.sin(pr.angle) * pr.speed * dt;
    if (race.rnd() < 0.7) race.particles.push({ x: pr.x, y: pr.y, vx: 0, vy: 0, life: 0.35, hue: 25 });
    for (const kart of race.karts) {
      if (kart === pr.owner || kart.finished) continue;
      if (Math.hypot(kart.x - pr.x, kart.y - pr.y) < 30) { hitKart(race, kart, pr.owner); pr.life = 0; break; }
    }
    if (pr.kind === "bomb" && pr.life <= 0) {
      burst(race, pr.x, pr.y, 15, 30);
      for (const kart of race.karts) if (kart !== pr.owner && Math.hypot(kart.x - pr.x, kart.y - pr.y) < 95) hitKart(race, kart, pr.owner);
    }
  }
  race.projectiles = race.projectiles.filter((p) => p.life > 0);

  // slicks
  for (const s of race.slicks) {
    s.life -= dt;
    for (const kart of race.karts) {
      if (kart !== s.owner && kart.hop <= 0.15 && Math.hypot(kart.x - s.x, kart.y - s.y) < 26) {
        hitKart(race, kart, s.owner); s.life = 0; break;
      }
    }
  }
  race.slicks = race.slicks.filter((s) => s.life > 0);

  // embers: cool, magnet, harvest / steal
  for (const e of race.embers) {
    e.age += dt;
    if (e.magnet) {
      const dx = e.magnet.x - e.x, dy = e.magnet.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += (dx / d) * 520 * dt; e.y += (dy / d) * 520 * dt;
    }
    if (e.age < 3) continue; // still hot from the drift that laid it
    for (const kart of race.karts) {
      if (kart.finished) continue;
      if (Math.hypot(kart.x - e.x, kart.y - e.y) < 30) {
        const own = e.owner === kart;
        kart.embers++; if (!own) kart.stolen++;
        kart.boost = Math.max(kart.boost, own ? 0.3 : 0.22);
        e.dead = true;
        burst(race, e.x, e.y, own ? 35 : 280, 6);
        if (kart.isPlayer && kart.embers % 20 === 0) flash(race, "🔥 " + kart.embers + " embers harvested");
        break;
      }
    }
  }
  race.embers = race.embers.filter((e) => !e.dead && e.age < 90);
  if (race.embers.length > 2400) race.embers.splice(0, race.embers.length - 2400);

  for (const p of race.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  race.particles = race.particles.filter((p) => p.life > 0);

  // places by progress
  const sorted = race.karts.slice().sort((a, b) => b.progress - a.progress);
  sorted.forEach((k, i) => { k.place = i + 1; });

  // finish / knockout / rush quota
  const player = race.player;
  if (race.session.mode === "rush" && player.embers >= race.rushQuota) finishRace(race);
  if (race.state === "racing" && player.finished) finishRace(race);
  if (race.state === "racing" && race.karts.every((k) => k.finished || k.eliminated)) finishRace(race);
}

function stepKart(race, kart, ctrl, dt) {
  const surf = race.surface;
  const near = nearestIndex(race.track, kart.x, kart.y, kart.idx);
  const prevIdx = kart.idx;
  kart.idx = near.idx;
  const N = race.track.samples.length;
  let dIdx = kart.idx - prevIdx;
  if (dIdx > N / 2) dIdx -= N;
  if (dIdx < -N / 2) dIdx += N;
  kart.progress += dIdx / N;
  if (!kart.isPlayer) {
    kart.stuckT = dIdx <= 0 && kart.speed > 60 ? (kart.stuckT || 0) + dt : 0;
    if (kart.stuckT > 3.2) { const rp = pointAt(race.track, kart.idx + 4, 0); kart.x = rp.x; kart.y = rp.y; kart.angle = rp.angle; kart.speed = 160; kart.stuckT = 0; }
    kart.progMarkT = (kart.progMarkT || 0) + dt;
    if (kart.progMarkT > 2.5) {
      if (kart.progress - (kart.progMark || 0) < 0.004 && race.time > 6 && !kart.finished) {
        const rp = pointAt(race.track, kart.idx + 8, 0); kart.x = rp.x; kart.y = rp.y; kart.angle = rp.angle; kart.speed = 200; kart.spin = 0;
      }
      kart.progMark = kart.progress; kart.progMarkT = 0;
    }
  }
  const offroad = near.dist > race.track.width / 2;

  const newLap = Math.floor(kart.progress) + 1;
  if (newLap > kart.lap && kart.progress > 0.5) {
    const lapTime = race.time - kart.lapStart;
    if (kart.lap >= 1 && lapTime > 5) kart.bestLap = Math.min(kart.bestLap, lapTime);
    kart.lapStart = race.time;
    kart.lap = newLap;
    if (kart.isPlayer) flash(race, kart.lap > race.lapsTotal ? "FINISH!" : kart.lap === race.lapsTotal ? "FINAL LAP!" : "LAP " + kart.lap + " / " + race.lapsTotal);
    if (race.session.mode === "knockout" && kart.lap > 1) {
      const alive = race.karts.filter((k) => !k.eliminated && !k.finished);
      if (alive.length > 1) {
        const last = alive.slice().sort((a, b) => a.progress - b.progress)[0];
        last.eliminated = true;
        flash(race, "💀 " + last.driver.name + " eliminated");
        if (last.isPlayer) finishRace(race);
      }
    }
    if (kart.lap > race.lapsTotal && !kart.finished) {
      kart.finished = true; kart.finishTime = race.time;
    }
  }

  for (const key of ["boost", "spin", "shield", "star", "ghost", "shrink", "hop", "immune"]) {
    if (kart[key] > 0) kart[key] -= dt;
  }

  const skillTop = kart.isPlayer ? 1 : kart.driver.skill;
  const rubber = kart.isPlayer ? 1 : 1 + Math.max(-0.06, Math.min(0.09, (playerProgress(race) - kart.progress) * 0.25));
  let top = 430 * kart.kart.top * skillTop * rubber;
  if (offroad) top *= 0.52;
  if (kart.boost > 0 || kart.star > 0) top *= 1.38;
  if (kart.shrink > 0) top *= 0.72;
  if (kart.spin > 0) top *= 0.2;

  const accel = 300 * kart.kart.accel;
  if (ctrl.throttle > 0) kart.speed += accel * ctrl.throttle * dt * (kart.speed < top ? 1 : 0);
  if (ctrl.brake) kart.speed -= 420 * dt;
  kart.speed -= kart.speed * (offroad ? 0.9 : 0.35) * dt;
  kart.speed = Math.max(-120, Math.min(top * 1.15, kart.speed));
  if (kart.speed > top) kart.speed = Math.max(top, kart.speed - 260 * dt);

  const grip = surf.grip * kart.kart.grip * (offroad ? 0.8 : 1);
  const steerRate = 3.05 * grip * Math.min(1, Math.abs(kart.speed) / 160 + 0.15);
  const wantDrift = ctrl.drift && Math.abs(ctrl.steer) > 0.07 && kart.speed > 250 && kart.spin <= 0;
  if (wantDrift) {
    kart.drifting = Math.sign(ctrl.steer);
    kart.driftCharge += dt * kart.kart.ember;
    kart.angle += ctrl.steer * steerRate * 1.45 * dt;
    // THE RULE: drifting lays the ember trail
    kart.emberTimer = (kart.emberTimer || 0) - dt;
    if (kart.emberTimer <= 0) {
      kart.emberTimer = 0.13;
      const side = race.rnd() < 0.5 ? -13 : 13;
      race.embers.push({
        x: kart.x - Math.cos(kart.angle) * 22 - Math.sin(kart.angle) * side + (race.rnd() - 0.5) * 8,
        y: kart.y - Math.sin(kart.angle) * 22 + Math.cos(kart.angle) * side + (race.rnd() - 0.5) * 8,
        owner: kart, age: 0, hue: kart.driver.hue,
      });
    }
    if (race.rnd() < 0.6) race.particles.push({ x: kart.x, y: kart.y + 10, vx: -kart.vx * 0.2, vy: 30, life: 0.4, hue: 35 });
  } else {
    if (kart.drifting !== 0 && kart.driftCharge > 0.55) {
      kart.boost = Math.max(kart.boost, Math.min(1.6, kart.driftCharge * 0.9));
      if (kart.isPlayer) flash(race, "🔥 DRIFT BOOST");
    }
    kart.drifting = 0; kart.driftCharge = 0;
    kart.angle += ctrl.steer * steerRate * dt * (kart.speed < 0 ? -1 : 1);
  }
  if (kart.spin > 0) kart.angle += 9 * dt;
  moveKart(race, kart, dt);
}

function playerProgress(race) {
  return race.player ? race.player.progress : 0;
}

function moveKart(race, kart, dt) {
  const slip = kart.drifting !== 0 ? 0.32 * kart.drifting : 0;
  const dir = kart.angle + slip;
  kart.vx = Math.cos(dir) * kart.speed;
  kart.vy = Math.sin(dir) * kart.speed;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
}

export function finishRace(race) {
  if (race.state === "finished") return;
  race.state = "finished";
  const session = race.session;
  const sorted = race.karts.slice().sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  sorted.forEach((k, i) => { k.place = i + 1; });
  const player = race.player;
  const pointsTable = [15, 12, 10, 8, 6, 4, 2, 1];
  for (const k of sorted) {
    session.cupPoints[k.driver.id] = (session.cupPoints[k.driver.id] || 0) + (pointsTable[k.place - 1] || 0);
  }
  // medals for this circuit
  const earned = [];
  const checks = {
    win: player.place === 1,
    podium: player.place <= 3,
    ember60: player.embers >= 60,
    steal25: player.stolen >= 25,
    par: race.time <= race.circuit.par * (race.circuit.laps / 3) || (player.bestLap !== Infinity && player.bestLap * race.circuit.laps <= race.circuit.par * (race.circuit.laps / 3)),
    clean: player.spins === 0,
  };
  for (const goal of MEDAL_GOALS) {
    if (checks[goal.id]) {
      const key = race.circuit.id + ":" + goal.id;
      if (!session.medals.has(key)) { session.medals.add(key); earned.push(goal.name); }
    }
  }
  session.racesRun++;
  session.embersTotal += player.embers;
  if (player.place === 1) session.wins++;
  const cupDone = (session.mode === "cup" || session.mode === "mirror" || session.mode === "reverse") && session.cupRace >= 3;
  session.lastResult = {
    sorted, player, earned, time: race.time, circuit: race.circuit,
    cupDone, cupName: CUPS[session.cupIdx].name,
    cupTable: Object.entries(session.cupPoints)
      .map(([id, pts]) => ({ driver: DRIVERS[Number(id)], pts }))
      .sort((a, b) => b.pts - a.pts).slice(0, 8),
  };
  session.screen = "finish";
}

export function nextAfterFinish(session) {
  if (session.mode === "cup" || session.mode === "mirror" || session.mode === "reverse" || session.mode === "knockout") {
    if (session.cupRace < 3) { session.cupRace++; startRace(session); return; }
    session.cupRace = 0; session.cupPoints = {};
  }
  session.screen = "menu"; session.race = null;
}
