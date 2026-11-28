// THE WORLD TODAY — front page of world news, Saturday 28 November 2026.
// A single-file Node program (stdlib only) that draws a 1024x1024 newspaper
// front page with its own hand-built 5x7 pixel font and writes entry.png.
// No network, no clock, no randomness: every run writes identical bytes.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [250, 246, 235];
const INK: [number, number, number] = [18, 18, 18];
const NAVY: [number, number, number] = [24, 48, 92];
const RED: [number, number, number] = [178, 34, 34];
const DARKRED: [number, number, number] = [140, 22, 22];
const ORANGE: [number, number, number] = [232, 116, 26];
const YELLOW: [number, number, number] = [244, 196, 48];
const SKY: [number, number, number] = [183, 212, 232];
const SKY2: [number, number, number] = [146, 186, 214];
const MOUNT: [number, number, number] = [96, 116, 136];
const MOUNT2: [number, number, number] = [74, 94, 116];
const GROUND: [number, number, number] = [198, 180, 142];
const CREAM: [number, number, number] = [238, 230, 208];
const WHITE: [number, number, number] = [255, 255, 255];
const GREY: [number, number, number] = [120, 120, 118];
const SMOKE: [number, number, number] = [105, 105, 105];
const SMOKE2: [number, number, number] = [150, 150, 148];
const GREEN: [number, number, number] = [34, 120, 62];
const TEAL: [number, number, number] = [32, 96, 110];

type RGB = [number, number, number];
const px = Buffer.alloc(W * H * 3);

function setPix(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w)), y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let i = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; i += 3;
    }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++) {
    const dy = y - cy;
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    for (let x = cx - dx; x <= cx + dx; x++) setPix(x, y, c);
  }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const minX = Math.max(0, Math.min(x0, x1, x2));
  const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
      const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
      const g = 1 - a - b;
      if (a >= 0 && b >= 0 && g >= 0) setPix(x, y, c);
    }
  }
}
function drawLine(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    setPix(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function burst(cx: number, cy: number, r1: number, r2: number, c: RGB): void {
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const x1 = Math.round(cx + Math.cos(a) * r1);
    const y1 = Math.round(cy + Math.sin(a) * r1);
    const x2 = Math.round(cx + Math.cos(a) * r2);
    const y2 = Math.round(cy + Math.sin(a) * r2);
    drawLine(cx, cy, x2, y2, c);
    drawLine(x1, y1, x2, y2, c);
  }
  fillCircle(cx, cy, Math.max(3, r1 >> 1), c);
}

// ---------------------------------------------------------------- font ----
// Hand-built 5x7 pixel font: uppercase, digits and punctuation only.
// Every glyph is 7 rows of 5 bits, written as strings of 0/1.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "01110", "00100", "00100", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

function drawChar(x: number, y: number, ch: string, s: number, c: RGB): void {
  const g = FONT[ch] ?? FONT["?"];
  const bx = Math.round(x), by = Math.round(y);
  for (let r = 0; r < 7; r++) {
    for (let col = 0; col < 5; col++) {
      if (g[r][col] === "1") fillRect(bx + col * s, by + r * s, s, s, c);
    }
  }
}
function textWidth(t: string, s: number): number {
  return t.length * 6 * s - s;
}
function drawText(x: number, y: number, t: string, s: number, c: RGB): void {
  for (let i = 0; i < t.length; i++) drawChar(x + i * 6 * s, y, t[i], s, c);
}
function drawCentred(cx: number, y: number, t: string, s: number, c: RGB): void {
  drawText(Math.round(cx - textWidth(t, s) / 2), Math.round(y), t, s, c);
}
function wrapText(t: string, s: number, maxW: number): string[] {
  const words = t.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? cur + " " + w : w;
    if (textWidth(cand, s) <= maxW) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrappedCentred(cx: number, y: number, t: string, s: number, maxW: number, lh: number, c: RGB): void {
  const lines = wrapText(t, s, maxW);
  lines.forEach((ln, i) => drawCentred(cx, y + i * lh, ln, s, c));
}
function drawWrappedLeft(x: number, y: number, t: string, s: number, maxW: number, lh: number, c: RGB): void {
  const lines = wrapText(t, s, maxW);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, s, c));
}

// ------------------------------------------------------------- pictures ----
function drawLeadScene(): void {
  // Sky, mountains, ground.
  fillRect(28, 150, 968, 180, SKY);
  fillRect(28, 150, 968, 60, SKY2);
  fillTriangle(28, 290, 260, 178, 480, 290, MOUNT);
  fillTriangle(330, 290, 560, 196, 780, 290, MOUNT2);
  fillTriangle(700, 290, 880, 210, 996, 290, MOUNT);
  fillRect(28, 290, 968, 40, GROUND);
  // School building, left.
  fillRect(120, 214, 300, 76, WHITE);
  fillTriangle(110, 214, 270, 176, 430, 214, DARKRED);
  fillRect(120, 210, 300, 4, INK);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 5; c++) {
      fillRect(140 + c * 56, 226 + r * 26, 30, 16, NAVY);
    }
  }
  fillRect(258, 262, 24, 28, INK);
  // Flag pole beside the school.
  drawLine(96, 214, 96, 290, INK);
  fillRect(96, 216, 26, 14, RED);
  // Explosion, right: fireball, smoke, debris.
  fillCircle(700, 252, 62, ORANGE);
  fillCircle(700, 252, 44, YELLOW);
  fillCircle(700, 252, 26, RED);
  fillCircle(652, 196, 26, SMOKE);
  fillCircle(700, 178, 32, SMOKE2);
  fillCircle(752, 196, 24, SMOKE);
  fillCircle(676, 160, 18, SMOKE);
  fillCircle(726, 158, 16, SMOKE2);
  fillRect(640, 240, 10, 10, INK);
  fillRect(768, 226, 8, 8, INK);
  fillRect(716, 288, 8, 8, INK);
  // Broken wall fragment near the blast.
  fillTriangle(560, 290, 600, 252, 640, 290, GREY);
  // Caption band inside the scene.
  fillRect(28, 306, 968, 24, INK);
  drawCentred(512, 311, "ASADABAD, KUNAR PROVINCE - BLAST BESIDE A SECONDARY SCHOOL", 2, WHITE);
}

function drawDroneScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  fillCircle(x + w - 26, y + 20, 10, YELLOW);
  // City silhouette.
  fillRect(x, y + h - 26, w, 26, INK);
  fillRect(x + 14, y + h - 44, 26, 18, INK);
  fillRect(x + 110, y + h - 52, 30, 26, INK);
  fillRect(x + 170, y + h - 38, 24, 12, INK);
  // Drones: small bodies with rotor arms.
  const drones: Array<[number, number]> = [[x + 40, y + 22], [x + 108, y + 44], [x + 168, y + 20]];
  for (const [dx, dy] of drones) {
    fillRect(dx - 8, dy - 3, 16, 6, WHITE);
    fillRect(dx - 2, dy - 8, 4, 16, WHITE);
    fillCircle(dx - 10, dy - 8, 3, YELLOW);
    fillCircle(dx + 10, dy - 8, 3, YELLOW);
    fillCircle(dx, dy + 10, 2, RED);
  }
}

function drawMissileScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  fillRect(x, y + h - 24, w, 24, CREAM);
  // Riyadh skyline with a tall tower.
  fillRect(x + 12, y + h - 52, 30, 28, GREY);
  fillRect(x + 52, y + h - 66, 22, 42, GREY);
  fillTriangle(x + 96, y + h - 24, x + 107, y + 8, x + 118, y + h - 24, NAVY);
  fillRect(x + 140, y + h - 46, 34, 22, GREY);
  fillRect(x + 184, y + h - 58, 26, 34, GREY);
  // Missile diving in, intercepted: burst.
  drawLine(x + 150, y + 14, x + 108, y + 40, INK);
  fillRect(x + 146, y + 10, 14, 6, INK);
  burst(x + 104, y + 44, 8, 20, ORANGE);
  fillCircle(x + 104, y + 44, 6, YELLOW);
  // Debris trail dots.
  fillCircle(x + 128, y + 30, 3, RED);
  fillCircle(x + 140, y + 22, 2, RED);
}

function drawClinicScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, CREAM);
  fillRect(x + 60, y + 30, 113, 44, WHITE);
  fillRect(x + 60, y + 26, 113, 4, RED);
  // Red cross sign.
  fillRect(x + 106, y + 36, 20, 8, RED);
  fillRect(x + 112, y + 30, 8, 20, RED);
  // Windows and door.
  fillRect(x + 70, y + 44, 22, 14, NAVY);
  fillRect(x + 140, y + 44, 22, 14, NAVY);
  fillRect(x + 108, y + 56, 16, 18, INK);
  // Rubble and smoke.
  fillTriangle(x + 10, y + h - 8, x + 34, y + h - 30, x + 58, y + h - 8, GREY);
  fillTriangle(x + 170, y + h - 8, x + 196, y + h - 26, x + 222, y + h - 8, GREY);
  fillCircle(x + 190, y + 22, 12, SMOKE2);
  fillCircle(x + 206, y + 14, 9, SMOKE);
  fillRect(x + 20, y + h - 14, 40, 6, INK);
}

function drawBallotScene(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY2);
  fillCircle(x + 34, y + 26, 16, YELLOW);
  // Rising sun rays.
  burst(x + 34, y + 26, 18, 26, YELLOW);
  // Ballot box.
  fillRect(x + 96, y + 40, 90, 42, NAVY);
  fillRect(x + 90, y + 34, 102, 8, RED);
  fillRect(x + 128, y + 36, 26, 4, INK);
  // Ballot paper going in, with a tick.
  fillRect(x + 126, y + 8, 30, 28, WHITE);
  drawLine(x + 132, y + 24, x + 138, y + 30, GREEN);
  drawLine(x + 138, y + 30, x + 150, y + 14, GREEN);
  drawLine(x + 133, y + 25, x + 139, y + 31, GREEN);
  drawLine(x + 139, y + 31, x + 151, y + 15, GREEN);
  fillRect(x + 60, y + h - 12, 160, 12, INK);
}

// -------------------------------------------------------------- layout -----
function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // Masthead.
  drawCentred(512, 20, "THE WORLD TODAY", 9, INK);
  drawText(28, 100, "GLOBAL EDITION", 2, INK);
  const no = "NO. 332";
  drawText(1024 - 28 - textWidth(no, 2), 100, no, 2, INK);
  drawCentred(512, 98, "SATURDAY 28 NOVEMBER 2026", 3, DARKRED);
  fillRect(28, 132, 968, 3, INK);
  fillRect(28, 138, 968, 1, INK);

  // Lead story.
  drawLeadScene();
  drawWrappedCentred(512, 348, "BLAST BESIDE AFGHAN SCHOOL KILLS 7 PUPILS", 6, 968, 48, INK);
  drawCentred(512, 452, "EXPLOSIVES DEPOT BLAST IN KUNAR INJURES NEARLY 100", 3, NAVY);
  fillRect(28, 486, 968, 3, INK);
  fillRect(28, 492, 968, 1, INK);

  // Four panels.
  const panels = [
    { scene: drawDroneScene, head: "RECORD DRONE NIGHT OVER RUSSIA", cap: "MOSCOW CLAIMS 1,246 DRONES DOWNED; KYIV OFFERS TRUCE" },
    { scene: drawMissileScene, head: "HOUTHI MISSILE DOWNED OVER RIYADH", cap: "THIRD HOUTHI ATTACK ON THE KINGDOM IN 72 HOURS" },
    { scene: drawClinicScene, head: "ISRAELI STRIKE KILLS 2 MSF STAFF IN GAZA", cap: "TOTAL MSF STAFF KILLED IN GAZA NOW 17" },
    { scene: drawBallotScene, head: "LIBERALS END 12 YEARS OF LABOR IN VICTORIA", cap: "JESS WILSON FIRST ELECTED WOMAN PREMIER" },
  ];
  const pw = 233;
  panels.forEach((p, i) => {
    const x = 28 + i * (pw + 12);
    p.scene(x, 505, pw, 90);
    fillRect(x, 505, pw, 2, INK);
    fillRect(x, 505, 2, 90, INK);
    fillRect(x + pw - 2, 505, 2, 90, INK);
    fillRect(x, 593, pw, 2, INK);
    drawWrappedCentred(x + pw / 2, 604, p.head, 3, pw, 24, INK);
    drawWrappedCentred(x + pw / 2, 702, p.cap, 2, pw, 15, NAVY);
  });

  // Briefs strip.
  fillRect(28, 756, 968, 3, INK);
  drawText(28, 768, "IN BRIEF", 3, DARKRED);
  const briefs = [
    "TAIWAN VOTES AS CHINA SENDS 33 JETS AND 8 WARSHIPS",
    "SPAIN VOTES SUNDAY AS CONSERVATIVES LEAD IN POLLS",
    "GERMANY PASSES 556 BN EURO 2027 BUDGET, 12 BN FOR UKRAINE",
    "KENYA CULT LEADER MACKENZIE GUILTY OVER 123 DEATHS",
    "PERU MILITARY HELICOPTER CRASH KILLS 8",
    "US DISABLES PACIFIC ARCHER TANKER IN GULF OF OMAN",
    "UGANDA STARTS AFRICA'S FIRST MRNA EBOLA VACCINE TRIAL",
    "MARKETS RISE: S&P 500 UP 1.6%, NASDAQ UP 2.3%",
  ];
  briefs.forEach((b, i) => {
    const y = 800 + i * 17;
    drawText(28, y, "*", 2, RED);
    drawText(52, y, b, 2, INK);
  });
  fillRect(28, 946, 968, 1, INK);

  // Market ticker at the foot.
  fillRect(0, 956, 1024, 68, INK);
  drawCentred(512, 978, "MARKETS: S&P 500 +1.6%   NASDAQ +2.3%", 3, WHITE);
}

// ------------------------------------------------------------ PNG out -----
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function main(): void {
  drawPage();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), encodePNG());
}

main();
