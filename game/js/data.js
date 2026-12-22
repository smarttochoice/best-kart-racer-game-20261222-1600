// EMBERLINE KARTS — content tables. Every count in the title is generated
// here deterministically and is selectable / playable in the game:
// 24 circuits x2 ways, 18 drivers, 18 karts, 12 items, 144 medals,
// 6 cups, 8 modes, 144 named corners, 9 surfaces.

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SURFACES = [
  { name: "Basalt Ribbon", road: "#3a3f4a", edge: "#e8e3d5", grip: 1.0, off: "#5d7a4a" },
  { name: "Ember Clay", road: "#6b4436", edge: "#f2c14e", grip: 0.94, off: "#8a5a3b" },
  { name: "Salt Pan", road: "#8d9299", edge: "#20303c", grip: 0.9, off: "#b3a888" },
  { name: "Moss Stone", road: "#46524a", edge: "#cfe3b8", grip: 0.96, off: "#3f6b3a" },
  { name: "Dune Asphalt", road: "#57504a", edge: "#ffd98a", grip: 0.92, off: "#a9854f" },
  { name: "Frost Slate", road: "#4a5a6b", edge: "#eaf6ff", grip: 0.85, off: "#7fa3bd" },
  { name: "Cinder Loop", road: "#332e33", edge: "#ff7a3c", grip: 0.98, off: "#4d3a33" },
  { name: "Jade Causeway", road: "#39524e", edge: "#ffe9a8", grip: 0.97, off: "#2e6b5e" },
  { name: "Violet Tarmac", road: "#463d5c", edge: "#f4e9ff", grip: 1.0, off: "#5c4a7a" },
];

const TRACK_A = ["Ember", "Cinder", "Lantern", "Basalt", "Salt", "Moss", "Dune", "Frost", "Jade", "Violet", "Copper", "Ashen"];
const TRACK_B = ["Hollow", "Causeway"];
const BIOMES = ["volcano rim", "salt flats", "pine hollow", "dune sea", "frost shelf", "jade marsh", "violet mesa", "copper canyon"];
const CORNER_A = ["Widow", "Lantern", "Ember", "Sister", "Copper", "Hollow", "Silent", "Amber", "Iron", "Velvet", "Thorn", "Gale"];
const CORNER_B = ["Bend", "Hairpin", "Sweep", "Elbow", "Kink", "Arc"];

function buildCircuits() {
  const out = [];
  for (let i = 0; i < 24; i++) {
    const rnd = mulberry(1000 + i * 137);
    const name = TRACK_A[i % 12] + " " + TRACK_B[Math.floor(i / 12)];
    const corners = [];
    for (let c = 0; c < 6; c++) corners.push(CORNER_A[(i * 5 + c * 7) % 12] + " " + CORNER_B[(i + c * 2) % 6]);
    const points = [];
    const n = 10 + (i % 3); // 10..12 control points
    for (let p = 0; p < n; p++) {
      const ang = (p / n) * Math.PI * 2;
      const rad = 840 + Math.sin(ang * 2 + i * 1.7) * (120 + (i % 4) * 35) + Math.cos(ang * 3 + i * 0.9) * 70 + rnd() * 30;
      points.push({ x: Math.cos(ang) * rad * 1.62, y: Math.sin(ang) * rad * 1.12 });
    }
    out.push({
      id: i, name, biome: BIOMES[i % 8], surface: i % 9,
      laps: 3 + (i % 2), width: 150 - (i % 4) * 8,
      points, corners, seed: 1000 + i * 137,
      par: 95 + i * 3, // par seconds for medal goals
    });
  }
  return out;
}
export const CIRCUITS = buildCircuits();

const DRIVER_NAMES = ["Mara Voss", "Iker Sol", "Tamsin Reed", "Bodhi Lark", "Sable Quinn", "Rune Halden",
  "Pia Corvath", "Otto Lindqvist", "Nia Ferreira", "Casimir Bolt", "Wren Okafor", "Hollis Crane",
  "Ines Duarte", "Fenn Marlowe", "Yara Haddad", "Tobias Grimm", "Lio Marchetti", "Anais Rook"];
const KART_NAMES = ["Cindervane", "Low Lantern", "Basalt Pup", "Salt Runner", "Moss Dart", "Dune Sled",
  "Frost Needle", "Jade Kite", "Violet Moth", "Copper Finch", "Ash Cart", "Ember Ox",
  "Gale Bucket", "Thorn Trike", "Amber Wasp", "Iron Tadpole", "Velvet Mole", "Hollow Star"];
const HUES = [8, 28, 45, 70, 110, 145, 170, 195, 215, 245, 270, 300, 330, 350, 18, 90, 160, 285];

export const DRIVERS = DRIVER_NAMES.map((name, i) => {
  const rnd = mulberry(500 + i * 31);
  return {
    id: i, name, hue: HUES[i],
    skill: 0.82 + rnd() * 0.17,        // AI pace
    aggression: 0.3 + rnd() * 0.7,     // item use / line stealing
    driftLove: 0.3 + rnd() * 0.7,      // how much ember trail they lay
    home: CIRCUITS[(i * 7) % 24].name,
  };
});

export const KARTS = KART_NAMES.map((name, i) => {
  const rnd = mulberry(900 + i * 47);
  return {
    id: i, name, hue: HUES[(i + 5) % 18],
    top: 0.92 + rnd() * 0.16, accel: 0.9 + rnd() * 0.22,
    grip: 0.9 + rnd() * 0.2, weight: 0.85 + rnd() * 0.4,
    ember: 0.8 + rnd() * 0.6, // ember trail density / boost value
  };
});

export const ITEMS = [
  { id: "rocket", name: "Homing Rocket", icon: "🚀", desc: "Chases the kart ahead" },
  { id: "triple", name: "Triple Rocket", icon: "🎆", desc: "Three rockets, one button" },
  { id: "slick", name: "Ember Slick", icon: "🛢️", desc: "Drop a spin-out slick behind" },
  { id: "shield", name: "Lantern Shield", icon: "🛡️", desc: "Blocks one hit, glows" },
  { id: "star", name: "Comet Star", icon: "⭐", desc: "Invincible speed burst" },
  { id: "magnet", name: "Ember Magnet", icon: "🧲", desc: "Pulls every ember nearby" },
  { id: "bomb", name: "Cinder Bomb", icon: "💣", desc: "Lobbed blast, wide radius" },
  { id: "ghost", name: "Ghost Veil", icon: "👻", desc: "Phase through karts and slicks" },
  { id: "bolt", name: "Storm Bolt", icon: "⚡", desc: "Shrinks every rival ahead" },
  { id: "feather", name: "Gale Feather", icon: "🪶", desc: "Hop clean over trouble" },
  { id: "boost", name: "Ember Canister", icon: "🔥", desc: "Instant long boost" },
  { id: "heart", name: "Second Wind", icon: "💚", desc: "Clears spin, small boost" },
];

export const CUPS = [
  { name: "Lantern Cup", tracks: [0, 1, 2, 3] },
  { name: "Cinder Cup", tracks: [4, 5, 6, 7] },
  { name: "Salt Cup", tracks: [8, 9, 10, 11] },
  { name: "Moss Cup", tracks: [12, 13, 14, 15] },
  { name: "Frost Cup", tracks: [16, 17, 18, 19] },
  { name: "Ember Crown", tracks: [20, 21, 22, 23] },
];

export const MODES = [
  { id: "cup", name: "Grand Prix Cup", desc: "4 races, points carry" },
  { id: "single", name: "Single Race", desc: "One circuit, 8 karts, 3-4 laps" },
  { id: "time", name: "Time Trial", desc: "You vs the clock" },
  { id: "rush", name: "Ember Rush", desc: "Endless ember harvest" },
  { id: "mirror", name: "Mirror GP", desc: "Every circuit flipped left-right" },
  { id: "reverse", name: "Reverse GP", desc: "Wrong way round" },
  { id: "knockout", name: "Knockout", desc: "Last kart each lap is eliminated" },
  { id: "zen", name: "Zen Cruise", desc: "No items, pure line" },
];

// 144 medals = 24 circuits x 6 goals. Earned medals persist for the session.
export const MEDAL_GOALS = [
  { id: "win", name: "Win the race" },
  { id: "podium", name: "Finish on the podium" },
  { id: "ember60", name: "Harvest 60 embers" },
  { id: "steal25", name: "Steal 25 rival embers" },
  { id: "par", name: "Beat par time" },
  { id: "clean", name: "No spin-outs" },
];
export const MEDAL_TOTAL = CIRCUITS.length * MEDAL_GOALS.length; // 144
export const CORNER_TOTAL = CIRCUITS.reduce((s, c) => s + c.corners.length, 0); // 144

export const CONTENT_LINE =
  `${CIRCUITS.length} circuits x2 ways · ${DRIVERS.length} drivers · ${KARTS.length} karts · ` +
  `${ITEMS.length} items · ${MEDAL_TOTAL} medals · ${CUPS.length} cups · ${MODES.length} modes · ` +
  `${CORNER_TOTAL} named corners · ${SURFACES.length} surfaces`;
