// EMBERLINE KARTS — boot, input (keyboard + mouse), game loop, shot staging.
import { CIRCUITS, DRIVERS, KARTS, CUPS, MODES, ITEMS } from "./data.js";
import { newSession, startRace, updateRace, useItem, nextAfterFinish, finishRace } from "./engine.js";
import { drawMenu, drawRace, drawFinish, W, H } from "./render.js";
import { audioInit, audioEngine, audioStop, audioMuteToggle, sfx } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = W; canvas.height = H;

const session = newSession();
const keys = {};
let hover = null, paused = false, lastCount = 99;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");

function stageShot(kind) {
  // deterministic staging for screenshots: real game state, driven by the engine
  session.mode = "cup"; session.cupIdx = (kind === "race" || kind === "finish") ? 4 : 5; session.driverIdx = kind === "finish" ? 6 : 0; session.kartIdx = 11;
  if (kind === "menu") { session.medals = new Set(["0:win", "0:podium", "1:ember60", "2:clean", "3:par", "4:steal25", "5:win", "6:podium"]); session.wins = 3; session.racesRun = 9; session.embersTotal = 812; return; }
  const race = startRace(session, { instant: kind !== "grid" });
  if (kind === "grid") { race.state = "countdown"; race.countdown = 2.4; return; }
  // drive the whole field with AI (player included) to a lively mid-race
  const player = race.karts.find((k) => k.isPlayer);
  const aiInput = () => ({ steer: 0, throttle: 1, brake: false, drift: false, useItem: false, _ai: true });
  // temporarily let engine AI drive player by flagging isPlayer off in update via proxy:
  player.isPlayer = false;
  const steps = kind === "finish" ? 60 * 150 : 60 * 28;
  for (let i = 0; i < steps && race.state === "racing"; i++) {
    updateRace(race, 1 / 60, aiInput());
    if (kind === "race" && i === steps - 400) { player.item = null; }
  }
  player.isPlayer = true;
  if (kind === "race") {
    race.state = "racing";
    player.boost = 1.4; player.drifting = 1; player.driftCharge = 0.9;
    player.item = ITEMS[0]; player.itemCount = 1;
    player.place = player.place || 3;
    race.message = "🔥 DRIFT BOOST"; race.messageT = 2;
  }
  if (kind === "finish" && race.state !== "finished") {
    // force a completed result through the real finish path
    player.finished = true; player.finishTime = race.time;
    finishRace(race);
  }
}

if (shot) stageShot(shot);

function input() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
  return {
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    throttle: up ? 1 : 0, brake: !!down,
    drift: !!(keys.ShiftLeft || keys.ShiftRight),
    useItem: false,
  };
}

addEventListener("keydown", (e) => {
  audioInit();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === "KeyM") audioMuteToggle();
  if (e.code === "KeyP" && session.screen === "race") paused = !paused;
  if (e.code === "Space" && session.screen === "race" && session.race) {
    const p = session.race.karts.find((k) => k.isPlayer);
    if (p && p.item) { useItem(session.race, p); sfx.boost(); }
  }
  if (e.code === "Enter") {
    if (session.screen === "menu") beginRace();
    else if (session.screen === "finish") nextAfterFinish(session);
  }
  if (session.screen === "menu") {
    if (e.code === "Digit1") cycle("cup", 1);
    if (e.code === "Digit2") cycle("circuit", 1);
    if (e.code === "Digit3") cycle("driver", 1);
    if (e.code === "Digit4") cycle("kart", 1);
  }
});
addEventListener("keyup", (e) => { keys[e.code] = false; });

function cycle(id, dir) {
  if (id === "cup") { session.cupIdx = (session.cupIdx + dir + CUPS.length) % CUPS.length; session.cupRace = 0; session.cupPoints = {}; }
  if (id === "circuit") session.circuitIdx = (session.circuitIdx + dir + CIRCUITS.length) % CIRCUITS.length;
  if (id === "driver") session.driverIdx = (session.driverIdx + dir + DRIVERS.length) % DRIVERS.length;
  if (id === "kart") session.kartIdx = (session.kartIdx + dir + KARTS.length) % KARTS.length;
  sfx.item();
}

function beginRace() {
  audioInit();
  if (session.mode === "cup" || session.mode === "mirror" || session.mode === "reverse" || session.mode === "knockout") {
    if (session.cupRace === 0) session.cupPoints = {};
  }
  paused = false; lastCount = 99;
  startRace(session);
}

function zoneAt(x, y) {
  if (session.screen === "menu") {
    for (let i = 0; i < MODES.length; i++) {
      const bx = 44 + (i % 4) * 196, by = 140 + Math.floor(i / 4) * 62;
      if (x >= bx && x <= bx + 186 && y >= by && y <= by + 54) return "mode:" + MODES[i].id;
    }
    const ids = ["cup", "circuit", "driver", "kart"];
    for (let i = 0; i < 4; i++) {
      const bx = 44 + i * 300, by = 278;
      if (x >= bx && x <= bx + 288 && y >= by && y <= by + 74) return "sel:" + ids[i] + (x < bx + 144 ? ":prev" : ":next");
    }
    if (x >= 830 && x <= 1080 && y >= 368 && y <= 460) return "start";
  }
  if (session.screen === "finish" && x >= 48 && x <= 408 && y >= 414 && y <= 466) return "next";
  if (session.screen === "race") return "item";
  return null;
}
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
}
canvas.addEventListener("mousemove", (e) => {
  const [x, y] = canvasPos(e);
  const z = zoneAt(x, y);
  hover = z ? z.split(":").slice(0, 2).join(":") : null;
  if (z === "start") hover = "start";
  canvas.style.cursor = z ? "pointer" : "default";
});
canvas.addEventListener("click", (e) => {
  audioInit();
  const [x, y] = canvasPos(e);
  const z = zoneAt(x, y);
  if (!z) return;
  if (z.startsWith("mode:")) { session.mode = z.slice(5); sfx.item(); }
  else if (z.startsWith("sel:")) { const [, id, dir] = z.split(":"); cycle(id, dir === "next" ? 1 : -1); }
  else if (z === "start") beginRace();
  else if (z === "next") nextAfterFinish(session);
  else if (z === "item" && session.race) {
    const p = session.race.karts.find((k) => k.isPlayer);
    if (p && p.item) { useItem(session.race, p); sfx.boost(); }
  }
});

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (session.screen === "race" && session.race && !paused && !shot) {
    acc += dt;
    const step = 1 / 60;
    while (acc >= step) { updateRace(session.race, step, input()); acc -= step; }
    const race = session.race;
    const p = race.karts.find((k) => k.isPlayer);
    if (race.state === "countdown") {
      const n = Math.ceil(race.countdown - 0.2);
      if (n !== lastCount && n >= 0) { sfx.count(n === 0); lastCount = n; }
    }
    if (race.state === "racing" && p) audioEngine(Math.min(1, Math.abs(p.speed) / 560), p.drifting !== 0);
    if (race.state === "finished") { audioStop(); sfx.fanfare(); }
  }
  if (session.screen === "menu") drawMenu(ctx, session, hover);
  else if (session.screen === "race" && session.race) {
    drawRace(ctx, session.race, session);
    if (paused) {
      ctx.fillStyle = "rgba(10,8,20,0.55)"; ctx.fillRect(0, 0, W, H);
      ctx.font = "bold 54px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffd98a";
      ctx.fillText("PAUSED — P to resume", W / 2, H / 2);
    }
  } else if (session.screen === "finish") drawFinish(ctx, session);
}
requestAnimationFrame(frame);

// exposed for local playtest harness (no network, same-origin only)
window.__ember = { session, startRace, updateRace, useItem, nextAfterFinish };
