// Canvas renderer: menu garage, race camera, HUD, minimap, podium.
// Stage is 1280x480 so screenshots are native size and HUD stays readable.

import { CIRCUITS, DRIVERS, KARTS, ITEMS, CUPS, MODES, MEDAL_TOTAL, CONTENT_LINE } from "./data.js";
import { pointAt } from "./track.js";

export const W = 1280, H = 480;
const FONT = "'Trebuchet MS', Verdana, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color = "#fff", align = "left", weight = "bold") {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, fill = "rgba(16,18,28,0.82)") {
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = "rgba(255,180,90,0.55)"; ctx.lineWidth = 2; ctx.stroke();
}
export function fmtTime(t) {
  if (!isFinite(t)) return "--:--.-";
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}

// ---------- kart sprite (top-down, drawn) ----------
export function drawKart(ctx, x, y, angle, hue, scale = 1, opts = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  if (opts.hop) ctx.translate(0, -opts.hop * 26);
  ctx.fillStyle = "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.ellipse(2, 6, 24, 15, 0, 0, 7); ctx.fill();
  // wheels
  ctx.fillStyle = "#191b20";
  for (const [wx, wy] of [[13, -15], [13, 15], [-14, -15], [-14, 15]]) { rr(ctx, wx - 7, wy - 5, 14, 10, 3); ctx.fill(); }
  // body
  const grad = ctx.createLinearGradient(-20, 0, 22, 0);
  grad.addColorStop(0, `hsl(${hue} 75% 38%)`); grad.addColorStop(0.55, `hsl(${hue} 85% 55%)`); grad.addColorStop(1, `hsl(${hue} 80% 62%)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.quadraticCurveTo(20, -13, 6, -14); ctx.lineTo(-16, -13);
  ctx.quadraticCurveTo(-23, -8, -23, 0); ctx.quadraticCurveTo(-23, 8, -16, 13);
  ctx.lineTo(6, 14); ctx.quadraticCurveTo(20, 13, 24, 0); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 1.6; ctx.stroke();
  // nose stripe + spoiler
  ctx.fillStyle = `hsl(${(hue + 40) % 360} 90% 65%)`; rr(ctx, 8, -4, 15, 8, 3); ctx.fill();
  ctx.fillStyle = `hsl(${hue} 70% 30%)`; rr(ctx, -25, -16, 7, 32, 3); ctx.fill();
  // seat + driver helmet
  ctx.fillStyle = "#23252d"; ctx.beginPath(); ctx.ellipse(-4, 0, 11, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = `hsl(${(hue + 180) % 360} 80% 60%)`; ctx.beginPath(); ctx.arc(-3, 0, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(20,24,34,0.9)"; ctx.beginPath(); ctx.ellipse(1, 0, 4.5, 6, 0, -1.2, 1.2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-6, -3, 2, 0, 7); ctx.fill();
  if (opts.boost) {
    ctx.fillStyle = "rgba(255,140,40,0.9)";
    ctx.beginPath(); ctx.moveTo(-24, -6); ctx.lineTo(-46 - Math.random() * 14, 0); ctx.lineTo(-24, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,220,120,0.95)";
    ctx.beginPath(); ctx.moveTo(-24, -3); ctx.lineTo(-36 - Math.random() * 8, 0); ctx.lineTo(-24, 3); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (opts.shield) {
    ctx.strokeStyle = "rgba(120,220,255,0.85)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.stroke();
  }
  if (opts.star) {
    ctx.strokeStyle = "rgba(255,230,90,0.95)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 36, 0, 7); ctx.stroke();
  }
}

// ---------- menu ----------
export function drawMenu(ctx, session, hover) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b1030"); g.addColorStop(0.55, "#3a1630"); g.addColorStop(1, "#120e22");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // ember field
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = (i * 97) % H, r = 1 + (i % 3);
    ctx.fillStyle = `hsla(${20 + (i % 30)} 95% ${55 + (i % 25)}% / 0.75)`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  text(ctx, "EMBERLINE KARTS", 44, 66, 54, "#ffd98a");
  text(ctx, "Drift lays a hot ember trail — ride your own line next lap for boost, before rivals steal it.", 46, 94, 19, "#ffe9c9", "left", "normal");
  text(ctx, CONTENT_LINE, 46, 120, 16, "#ffb46a");
  // mode buttons
  MODES.forEach((m, i) => {
    const x = 44 + (i % 4) * 196, y = 140 + Math.floor(i / 4) * 62;
    const sel = session.mode === m.id;
    panel(ctx, x, y, 186, 54, sel ? "rgba(255,122,60,0.92)" : hover === "mode:" + m.id ? "rgba(60,44,80,0.95)" : "rgba(24,20,40,0.88)");
    text(ctx, m.name, x + 12, y + 24, 16, sel ? "#20100a" : "#fff");
    text(ctx, m.desc, x + 12, y + 43, 10.5, sel ? "#40200f" : "#cdbfe8", "left", "normal");
  });
  // selectors row
  const circuit = (session.mode === "cup" || session.mode === "mirror" || session.mode === "reverse" || session.mode === "knockout")
    ? CIRCUITS[CUPS[session.cupIdx].tracks[0]] : CIRCUITS[session.circuitIdx];
  const driver = DRIVERS[session.driverIdx], kart = KARTS[session.kartIdx];
  const boxes = [
    { id: "cup", label: "CUP  ◀ ▶", value: CUPS[session.cupIdx].name, sub: CUPS[session.cupIdx].tracks.map((t) => CIRCUITS[t].name.split(" ")[0]).join(" · ") + " · 4 races" },
    { id: "circuit", label: "CIRCUIT  ◀ ▶", value: circuit.name, sub: `${circuit.biome} · ${circuit.laps} laps · ${circuit.corners[0]}…` },
    { id: "driver", label: "DRIVER  ◀ ▶", value: driver.name, sub: `home: ${driver.home} · drift ${Math.round(driver.driftLove * 100)}` },
    { id: "kart", label: "KART  ◀ ▶", value: kart.name, sub: `top ${Math.round(kart.top * 100)} · grip ${Math.round(kart.grip * 100)} · ember ${Math.round(kart.ember * 100)}` },
  ];
  boxes.forEach((b, i) => {
    const x = 44 + i * 300, y = 278;
    panel(ctx, x, y, 288, 74, hover === "sel:" + b.id ? "rgba(60,44,80,0.95)" : "rgba(24,20,40,0.88)");
    text(ctx, b.label, x + 14, y + 22, 12, "#ffb46a");
    text(ctx, b.value, x + 14, y + 46, 21, "#fff");
    text(ctx, b.sub, x + 14, y + 66, 11, "#cdbfe8", "left", "normal");
  });
  drawKart(ctx, 1120, 392, -0.25, driver.hue, 1.7, { boost: true });
  panel(ctx, 44, 368, 760, 92);
  text(ctx, `🏅 Medals ${session.medals.size}/${MEDAL_TOTAL}   🏆 Wins ${session.wins}   🏁 Races ${session.racesRun}   🔥 Embers banked ${session.embersTotal}`, 62, 396, 17, "#ffd98a");
  text(ctx, "Drive: WASD / arrows · Drift: SHIFT (lays embers!) · Item: SPACE / click · Pause: P · Mute: M", 62, 424, 15, "#fff", "left", "normal");
  text(ctx, "Click a mode, click ◀ ▶ zones to change cup / circuit / driver / kart, then START.", 62, 446, 14, "#cdbfe8", "left", "normal");
  const startHover = hover === "start";
  rr(ctx, 830, 368, 250, 92, 16); ctx.fillStyle = startHover ? "#ffb46a" : "#ff7a3c"; ctx.fill();
  text(ctx, "START RACE ▶", 955, 424, 30, "#2a1206", "center");
}

// ---------- race ----------
export function drawRace(ctx, race, session) {
  const player = race.karts.find((k) => k.isPlayer);
  const cam = { x: player.x, y: player.y };
  const surf = race.surface;
  ctx.fillStyle = surf.off; ctx.fillRect(0, 0, W, H);
  // ground texture dots (world-locked)
  ctx.fillStyle = "rgba(0,0,0,0.13)";
  const gx = Math.floor((cam.x - W / 2) / 90) * 90, gy = Math.floor((cam.y - H / 2) / 90) * 90;
  for (let x = gx; x < cam.x + W / 2 + 90; x += 90) for (let y = gy; y < cam.y + H / 2 + 90; y += 90) {
    ctx.beginPath(); ctx.arc(x - cam.x + W / 2 + ((x * 7 + y * 13) % 40), y - cam.y + H / 2 + ((x * 3 + y * 11) % 40), 7, 0, 7); ctx.fill();
  }
  const toScreen = (x, y) => [x - cam.x + W / 2, y - cam.y + H / 2];
  // scenery under road edges
  for (const s of race.scenery) {
    const [sx, sy] = toScreen(s.x, s.y);
    if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) continue;
    drawScenery(ctx, sx, sy, s, surf);
  }
  // road: stroke the spline thick, then edges, then centre dashes
  const samples = race.track.samples;
  const path = () => {
    ctx.beginPath();
    samples.forEach((s, i) => { const [x, y] = toScreen(s.x, s.y); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
    ctx.closePath();
  };
  ctx.lineJoin = "round";
  path(); ctx.strokeStyle = surf.edge; ctx.lineWidth = race.track.width + 16; ctx.stroke();
  path(); ctx.strokeStyle = "rgba(200,50,50,0.85)"; ctx.lineWidth = race.track.width + 7; ctx.setLineDash([26, 26]); ctx.stroke(); ctx.setLineDash([]);
  path(); ctx.strokeStyle = surf.road; ctx.lineWidth = race.track.width; ctx.stroke();
  path(); ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 4; ctx.setLineDash([30, 34]); ctx.stroke(); ctx.setLineDash([]);
  // start line chequers
  const s0 = samples[0];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    const lat = -race.track.width / 2 + (c + 0.5) * (race.track.width / 8);
    const p = pointAt(race.track, r * 2, lat);
    const [x, y] = toScreen(p.x, p.y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s0.ty, s0.tx));
    ctx.fillStyle = (r + c) % 2 ? "#111" : "#fff"; ctx.fillRect(-7, -race.track.width / 16, 14, race.track.width / 8);
    ctx.restore();
  }
  // corner name boards
  for (const cm of race.track.cornerMarks) {
    const p = pointAt(race.track, cm.idx, race.track.width * 0.72);
    const [x, y] = toScreen(p.x, p.y);
    if (x < -160 || x > W + 160 || y < -40 || y > H + 40) continue;
    panel(ctx, x - 78, y - 15, 156, 30, "rgba(20,16,30,0.78)");
    text(ctx, "⚑ " + cm.name, x, y + 5, 13, "#ffd98a", "center");
  }
  // embers (the rule, made visible)
  for (const e of race.embers) {
    const [x, y] = toScreen(e.x, e.y);
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    const hot = e.age < 1.6;
    const pulse = 7 + Math.sin(race.time * 6 + e.x * 0.05) * 2;
    ctx.fillStyle = hot ? "rgba(255,90,30,0.95)" : e.owner.isPlayer ? "rgba(255,180,60,0.95)" : `hsla(${e.hue} 90% 62% / 0.9)`;
    ctx.beginPath(); ctx.arc(x, y, pulse, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,240,190,0.95)"; ctx.beginPath(); ctx.arc(x, y, pulse * 0.45, 0, 7); ctx.fill();
  }
  // item boxes
  for (const box of race.boxes) {
    if (box.taken > 0) continue;
    const [x, y] = toScreen(box.x, box.y);
    if (x < -40 || x > W + 40 || y < -40 || y > H + 40) continue;
    const bob = Math.sin(race.time * 4 + box.x * 0.02) * 4;
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(Math.sin(race.time * 2 + box.y * 0.01) * 0.18);
    rr(ctx, -17, -17, 34, 34, 8);
    const g = ctx.createLinearGradient(-17, -17, 17, 17);
    g.addColorStop(0, "#7be0ff"); g.addColorStop(0.5, "#c99aff"); g.addColorStop(1, "#ffb46a");
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, "?", 0, 9, 24, "#1c1030", "center");
    ctx.restore();
  }
  // slicks
  for (const s of race.slicks) {
    const [x, y] = toScreen(s.x, s.y);
    ctx.fillStyle = "rgba(30,20,40,0.85)"; ctx.beginPath(); ctx.ellipse(x, y, 22, 14, 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,140,60,0.7)"; ctx.beginPath(); ctx.ellipse(x - 5, y - 3, 8, 4, 0.4, 0, 7); ctx.fill();
  }
  // projectiles
  for (const pr of race.projectiles) {
    const [x, y] = toScreen(pr.x, pr.y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(pr.angle);
    text(ctx, pr.kind === "bomb" ? "💣" : "🚀", 0, 8, 24, "#fff", "center");
    ctx.restore();
  }
  // particles
  for (const p of race.particles) {
    const [x, y] = toScreen(p.x, p.y);
    ctx.fillStyle = `hsla(${p.hue} 95% 62% / ${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  }
  // karts
  const sortedDraw = race.karts.slice().sort((a, b) => a.y - b.y);
  for (const kart of sortedDraw) {
    const [x, y] = toScreen(kart.x, kart.y);
    if (x < -70 || x > W + 70 || y < -70 || y > H + 70) continue;
    const scale = (kart.shrink > 0 ? 0.68 : 1) * (kart.isPlayer ? 1.12 : 1);
    ctx.globalAlpha = kart.ghost > 0 ? 0.45 : kart.eliminated ? 0.35 : 1;
    drawKart(ctx, x, y, kart.angle, kart.driver.hue, scale, {
      boost: kart.boost > 0 || kart.star > 0, shield: kart.shield > 0, star: kart.star > 0,
      hop: kart.hop > 0 ? Math.sin((0.55 - kart.hop) / 0.55 * Math.PI) : 0,
    });
    ctx.globalAlpha = 1;
    // name tag + place
    const label = (kart.place ? kart.place + " " : "") + kart.driver.name.split(" ")[0] + (kart.isPlayer ? " (YOU)" : "");
    ctx.font = `bold 12px ${FONT}`;
    const w = ctx.measureText(label).width + 14;
    rr(ctx, x - w / 2, y - 52, w, 19, 9);
    ctx.fillStyle = kart.isPlayer ? "rgba(255,122,60,0.95)" : "rgba(14,16,26,0.78)"; ctx.fill();
    text(ctx, label, x, y - 38, 12, kart.isPlayer ? "#2a1206" : "#fff", "center");
    if (kart.item && !kart.isPlayer) text(ctx, kart.item.icon, x + 26, y - 26, 15, "#fff", "center");
  }
  drawHUD(ctx, race, session, player);
  if (race.state === "countdown") {
    const n = Math.ceil(race.countdown - 0.2);
    text(ctx, n > 0 ? String(n) : "GO!", W / 2, H / 2 - 40, 110, "#ffd98a", "center");
    panel(ctx, W / 2 - 330, 26, 660, 64);
    text(ctx, `${race.circuit.name} — ${race.mode.name}`, W / 2, 54, 24, "#fff", "center");
    text(ctx, `${race.circuit.biome} · ${race.surface.name} · ${race.circuit.corners.slice(0, 3).join(" · ")}…`, W / 2, 78, 13, "#ffd98a", "center", "normal");
  }
  if (race.messageT > 0 && race.state === "racing") {
    ctx.font = `bold 34px ${FONT}`;
    const w = ctx.measureText(race.message).width + 44;
    panel(ctx, W / 2 - w / 2, 34, w, 52, "rgba(255,122,60,0.92)");
    text(ctx, race.message, W / 2, 70, 34, "#2a1206", "center");
  }
}

function drawScenery(ctx, x, y, s, surf) {
  if (s.kind === 0) { // pine
    ctx.fillStyle = "#5a3d26"; ctx.fillRect(x - 3 * s.s, y, 6 * s.s, 14 * s.s);
    ctx.fillStyle = `hsl(${110 + s.hue * 40} 45% ${26 + s.hue * 14}%)`;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x, y - (34 - i * 9) * s.s); ctx.lineTo(x - (20 - i * 4) * s.s, y + (4 - i * 8) * s.s);
      ctx.lineTo(x + (20 - i * 4) * s.s, y + (4 - i * 8) * s.s); ctx.closePath(); ctx.fill();
    }
  } else if (s.kind === 1) { // rock
    ctx.fillStyle = "#6d6a72"; ctx.beginPath(); ctx.ellipse(x, y, 16 * s.s, 11 * s.s, s.hue, 0, 7); ctx.fill();
    ctx.fillStyle = "#8a8791"; ctx.beginPath(); ctx.ellipse(x - 4 * s.s, y - 4 * s.s, 9 * s.s, 6 * s.s, s.hue, 0, 7); ctx.fill();
  } else if (s.kind === 2) { // lantern post
    ctx.strokeStyle = "#2c2418"; ctx.lineWidth = 4 * s.s;
    ctx.beginPath(); ctx.moveTo(x, y + 16 * s.s); ctx.lineTo(x, y - 22 * s.s); ctx.stroke();
    ctx.fillStyle = "rgba(255,190,90,0.35)"; ctx.beginPath(); ctx.arc(x, y - 26 * s.s, 17 * s.s, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffd98a"; rr(ctx, x - 6 * s.s, y - 34 * s.s, 12 * s.s, 15 * s.s, 3); ctx.fill();
  } else { // ember crystal
    ctx.fillStyle = `hsl(${18 + s.hue * 24} 90% 55%)`;
    ctx.beginPath(); ctx.moveTo(x, y - 26 * s.s); ctx.lineTo(x + 10 * s.s, y + 8 * s.s); ctx.lineTo(x - 10 * s.s, y + 8 * s.s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,240,190,0.8)";
    ctx.beginPath(); ctx.moveTo(x, y - 26 * s.s); ctx.lineTo(x + 4 * s.s, y + 8 * s.s); ctx.lineTo(x - 2 * s.s, y + 8 * s.s); ctx.closePath(); ctx.fill();
  }
}

function drawHUD(ctx, race, session, player) {
  // top-left: place / lap / time
  panel(ctx, 16, 14, 252, 104);
  text(ctx, "POS " + (player.place || "-") + "/" + race.karts.length, 30, 52, 34, "#ffd98a");
  const lapLabel = race.lapsTotal === Infinity ? "LAP " + player.lap + " ∞" : "LAP " + Math.min(player.lap, race.lapsTotal) + "/" + race.lapsTotal;
  text(ctx, lapLabel + "   ⏱ " + fmtTime(race.time), 30, 80, 17, "#fff");
  text(ctx, "best " + fmtTime(player.bestLap) + " · par " + fmtTime(race.circuit.par * race.circuit.laps / 3), 30, 102, 13, "#cdbfe8", "left", "normal");
  // top-right: standings
  panel(ctx, W - 238, 14, 222, 158);
  text(ctx, race.circuit.name.toUpperCase(), W - 224, 38, 14, "#ffb46a");
  const sorted = race.karts.slice().sort((a, b) => (a.place || 9) - (b.place || 9));
  sorted.forEach((k, i) => {
    const y = 60 + i * 14;
    ctx.fillStyle = `hsl(${k.driver.hue} 85% 58%)`; ctx.beginPath(); ctx.arc(W - 216, y - 4, 5, 0, 7); ctx.fill();
    text(ctx, `${k.place || i + 1}. ${k.driver.name}${k.isPlayer ? " ★" : ""}${k.eliminated ? " 💀" : ""}`, W - 204, y, 12.5, k.isPlayer ? "#ffd98a" : "#e8e2f4", "left", k.isPlayer ? "bold" : "normal");
  });
  // bottom-left: item + ember bank
  panel(ctx, 16, H - 108, 300, 92);
  if (player.item) {
    text(ctx, player.item.icon, 52, H - 44, 40, "#fff", "center");
    text(ctx, player.item.name + (player.itemCount > 1 ? " x" + player.itemCount : ""), 86, H - 58, 17, "#fff");
    text(ctx, player.item.desc + " — SPACE", 86, H - 36, 12, "#cdbfe8", "left", "normal");
  } else {
    text(ctx, "🎁", 52, H - 44, 36, "#fff", "center");
    text(ctx, "No item — hit a ? box", 86, H - 50, 16, "#cdbfe8", "left", "normal");
  }
  text(ctx, `🔥 embers ${player.embers} (stolen ${player.stolen})`, 30, H - 88, 16, "#ffb46a");
  // bottom-centre: speed + drift charge
  panel(ctx, W / 2 - 150, H - 84, 300, 68);
  const kmh = Math.round(Math.abs(player.speed) * 0.42);
  text(ctx, kmh + " km/h", W / 2, H - 44, 30, player.boost > 0 ? "#ffb46a" : "#fff", "center");
  rr(ctx, W / 2 - 120, H - 34, 240, 12, 6); ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fill();
  const charge = Math.min(1, player.driftCharge / 1.2);
  if (charge > 0) { rr(ctx, W / 2 - 120, H - 34, 240 * charge, 12, 6); ctx.fillStyle = charge > 0.45 ? "#ff7a3c" : "#ffd98a"; ctx.fill(); }
  text(ctx, player.drifting ? "DRIFTING — laying embers!" : "SHIFT drift = ember trail", W / 2, H - 66, 12, "#cdbfe8", "center", "normal");
  // bottom-right: minimap + content counters
  panel(ctx, W - 238, H - 150, 222, 134);
  drawMinimap(ctx, race, W - 238 + 14, H - 150 + 8, 194, 72);
  text(ctx, "24 circuits · 18 drivers · 144 medals", W - 127, H - 34, 11, "#ffb46a", "center");
  text(ctx, `🏅 ${session.medals.size}/${MEDAL_TOTAL} medals · ${race.mode.name}`, W - 127, H - 50, 11.5, "#fff", "center");
}

function drawMinimap(ctx, race, x, y, w, h) {
  const samples = race.track.samples;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const s of samples) { minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x); minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y); }
  const sc = Math.min(w / (maxX - minX), h / (maxY - minY));
  const px = (s) => [x + (s.x - minX) * sc + (w - (maxX - minX) * sc) / 2, y + (s.y - minY) * sc + (h - (maxY - minY) * sc) / 2];
  ctx.beginPath();
  samples.forEach((s, i) => { const [a, b] = px(s); i === 0 ? ctx.moveTo(a, b) : ctx.lineTo(a, b); });
  ctx.closePath(); ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = "#3a3f4a"; ctx.lineWidth = 3; ctx.stroke();
  for (const k of race.karts) {
    const [a, b] = px(k);
    ctx.fillStyle = k.isPlayer ? "#ff7a3c" : `hsl(${k.driver.hue} 85% 60%)`;
    ctx.beginPath(); ctx.arc(a, b, k.isPlayer ? 5 : 3.5, 0, 7); ctx.fill();
    if (k.isPlayer) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
}

// ---------- finish ----------
export function drawFinish(ctx, session) {
  const r = session.lastResult;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#241038"); g.addColorStop(1, "#120e22");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `hsla(${(i * 47) % 360} 90% 65% / 0.8)`;
    ctx.fillRect((i * 181) % W, (i * 83) % 200, 7, 4);
  }
  const p = r.player;
  text(ctx, p.place === 1 ? "🏆 YOU WIN!" : "FINISH — P" + p.place, 48, 64, 46, "#ffd98a");
  text(ctx, `${r.circuit.name} · ${fmtTime(r.time)} · 🔥 ${p.embers} embers (${p.stolen} stolen) · best lap ${fmtTime(p.bestLap)}`, 50, 94, 18, "#ffe9c9", "left", "normal");
  if (r.earned.length) text(ctx, "🏅 New medals: " + r.earned.join(" · ") + `   (${session.medals.size}/${MEDAL_TOTAL})`, 50, 120, 16, "#ffb46a");
  // podium
  const podium = [r.sorted[1], r.sorted[0], r.sorted[2]].filter(Boolean);
  const heights = [86, 128, 62], xs = [150, 330, 510];
  podium.forEach((k, i) => {
    if (!k) return;
    const base = 400, hgt = heights[i];
    rr(ctx, xs[i] - 78, base - hgt, 156, hgt, 8);
    ctx.fillStyle = ["#c0c6d4", "#f2c14e", "#c98a4b"][i]; ctx.fill();
    text(ctx, String(k.place), xs[i], base - hgt + 44, 38, "#2a1c08", "center");
    drawKart(ctx, xs[i], base - hgt - 34, 0, k.driver.hue, 1.35, { boost: k.place === 1 });
    text(ctx, k.driver.name, xs[i], base - hgt - 72, 16, k.isPlayer ? "#ffb46a" : "#fff", "center");
  });
  // full results + cup table
  panel(ctx, 700, 140, 250, 300);
  text(ctx, "RESULTS", 718, 168, 16, "#ffb46a");
  r.sorted.forEach((k, i) => {
    text(ctx, `${k.place}. ${k.driver.name}  🔥${k.embers}`, 718, 194 + i * 26, 15, k.isPlayer ? "#ffd98a" : "#e8e2f4", "left", k.isPlayer ? "bold" : "normal");
  });
  panel(ctx, 970, 140, 262, 300);
  text(ctx, (r.cupDone ? "👑 " : "") + r.cupName.toUpperCase() + " POINTS", 988, 168, 16, "#ffb46a");
  r.cupTable.forEach((row, i) => {
    text(ctx, `${i + 1}. ${row.driver.name} — ${row.pts} pts`, 988, 194 + i * 26, 15, row.driver.id === p.driver.id ? "#ffd98a" : "#e8e2f4", "left", row.driver.id === p.driver.id ? "bold" : "normal");
  });
  rr(ctx, 48, 414, 360, 52, 12); ctx.fillStyle = "#ff7a3c"; ctx.fill();
  text(ctx, r.cupDone || session.mode === "single" || session.mode === "time" || session.mode === "rush" || session.mode === "zen" ? "BACK TO GARAGE ▶" : "NEXT RACE ▶", 228, 448, 22, "#2a1206", "center");
  text(ctx, "24 circuits x2 · 18 drivers · 12 items · 144 medals · 8 modes", 640, 448, 13, "#ffb46a", "left", "normal");
}
