// news-image-20261203 — draw.mjs
//
// Renders "THE WORLD TODAY" for Thursday 3 December 2026 as a 1024x1024
// newspaper front page, straight into a PNG. Node 22 standard library only:
// a hand-rolled raster canvas, a 5x7 bitmap font (all text is set in
// capitals), flat drawn scenes for each story, and a hand-built PNG
// encoder (zlib deflate + CRC32). No network, no clock, no randomness —
// every run writes byte-identical output.
//
// Stories (all verified against live reporting on the morning of 3 Dec;
// the events are dated on the page — they lead the 3 Dec front pages):
//   1. Warren Buffett dies at 96 (Berkshire, 1 Dec)
//   2. Kim Jong Un's first state visit to Beijing (1-2 Dec)
//   3. India: Lok Sabha passes delimitation bills, House to 850 seats (1 Dec)
//   4. Epstein Files II: House 419-4 (1 Dec), Senate unanimous (2 Dec)
// Ticker: Michael Caine dies at 93; Schumer re-elected 38-12; Alaska 7.5
//   and Mexico 6.8 quakes; Myanmar school bus kills 24; IND-NZ Test drawn;
//   Brent crude over $96; Oxford word of the year: "slopaganda".
//
// Run:  node draw.mjs <outDir>     (writes <outDir>/entry.png)

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette ----
const PAPER = [246, 241, 227];
const INK = [20, 20, 20];
const RED = [176, 30, 36];
const GOLD = [201, 162, 39];
const GOLD_DK = [150, 118, 20];
const NAVY = [27, 42, 74];
const GREY = [107, 101, 88];
const WHITE = [255, 255, 255];
const SAFFRON = [232, 119, 34];
const GREEN = [19, 136, 8];
const LIGHT = [232, 226, 205];

// ---- 5x7 bitmap font (capitals, digits, punctuation) ----
// Each glyph is 7 rows of 5 bits; bit 4 is the leftmost pixel.
const FONT = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '\u2022': [0, 0, 0x0c, 0x0c, 0x0c, 0, 0],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0],
};

// Normalise fancy punctuation to the glyphs we have.
function glyph(ch) {
  if (ch === '\u2019' || ch === '\u2018') return FONT["'"];
  if (ch === '\u201c' || ch === '\u201d') return FONT['"'];
  if (ch === '\u2013' || ch === '\u2014') return FONT['-'];
  return FONT[ch] ?? FONT['?'];
}

// ---- canvas ----
const px = new Uint8Array(W * H * 3);
function fill(c) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function set(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x, y, w, h, c) {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) set(xx, yy, c);
}
function hline(x, y, w, c) { rect(x, y, w, 1, c); }
function vline(x, y, h, c) { rect(x, y, 1, h, c); }
function line(x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}
function disc(cx, cy, r, c) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
}
function ring(cx, cy, r, t, c) {
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++)
      set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
  }
}
function tri(x0, y0, x1, y1, x2, y2, c) {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (x, y, ax, ay, bx, by) => (x - bx) * (ay - by) - (ax - bx) * (y - by);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const d0 = d(x, y, x1, y1, x2, y2);
      const d1 = d(x, y, x2, y2, x0, y0);
      const d2 = d(x, y, x0, y0, x1, y1);
      const neg = (d0 < 0 || d1 < 0 || d2 < 0);
      const pos = (d0 > 0 || d1 > 0 || d2 > 0);
      if (!(neg && pos)) set(x, y, c);
    }
}

// ---- text ----
const CHAR_W = 6; // 5px glyph + 1px gap, times scale
function textWidth(s, scale) {
  return [...s].length * CHAR_W * scale - scale;
}
function drawText(x, y, s, scale, c) {
  s = s.toUpperCase(); // the bitmap font holds capitals only
  let cx = x;
  for (const ch of s) {
    const g = glyph(ch);
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (g[row] & (1 << (4 - col))) rect(cx + col * scale, y + row * scale, scale, scale, c);
    cx += CHAR_W * scale;
  }
  return cx;
}
function drawTextCentred(cx, y, s, scale, c) {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Word-wrap a string into lines that fit maxW at the given scale.
function wrap(s, maxW, scale) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (textWidth(test, scale) <= maxW) { cur = test; continue; }
    if (cur) lines.push(cur);
    cur = w;
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x, y, s, maxW, scale, c, leading) {
  const lines = wrap(s, maxW, scale);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * scale + (leading ?? 4)), ln, scale, c));
  return lines.length;
}

// ---- page furniture ----
function panel(x, y, w, h, border = 3) {
  rect(x, y, w, border, INK);
  rect(x, y + h - border, w, border, INK);
  rect(x, y, border, h, INK);
  rect(x + w - border, y, border, h, INK);
}
function kicker(x, y, s, c = RED) { drawText(x, y, s, 2, c); }

// Gold coin with a $ for the Buffett lead, plus a rising chart line.
function drawCoin(cx, cy, r) {
  disc(cx, cy, r, GOLD);
  disc(cx, cy, r - 6, [232, 196, 90]);
  ring(cx, cy, r - 12, 3, GOLD_DK);
  drawTextCentred(cx, cy - 26, '$', 8, GOLD_DK);
}
function drawChart(x, y, w, h, c) {
  // axes
  hline(x, y + h - 1, w, c);
  vline(x, y, h, c);
  // rising line: flat, dip, then steep climb
  const pts = [[0, 0.72], [0.22, 0.70], [0.38, 0.78], [0.55, 0.55], [0.72, 0.42], [0.86, 0.18], [1, 0.08]];
  for (let i = 0; i + 1 < pts.length; i++) {
    line(
      x + Math.round(pts[i][0] * w), y + Math.round(pts[i][1] * h),
      x + Math.round(pts[i + 1][0] * w), y + Math.round(pts[i + 1][1] * h), c,
    );
    line(
      x + Math.round(pts[i][0] * w), y + Math.round(pts[i][1] * h) + 1,
      x + Math.round(pts[i + 1][0] * w), y + Math.round(pts[i + 1][1] * h) + 1, c,
    );
  }
  disc(x + w, y + Math.round(0.08 * h), 4, RED);
}

// Capitol dome, small.
function drawDome(cx, baseY, w, h, c) {
  const r = Math.floor(w / 2);
  for (let yy = 0; yy < h; yy++) {
    const t = yy / h; // 0 at the top, 1 at the base
    const half = Math.floor(r * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))));
    rect(cx - half, baseY - h + yy, half * 2, 1, c);
  }
  rect(cx - 2, baseY - h - 14, 4, 14, c);
  disc(cx, baseY - h - 16, 3, c);
  rect(cx - r - 4, baseY - 4, w + 8, 4, c);
}

// Film strip along the bottom of a panel.
function drawFilmStrip(x, y, w, h) {
  rect(x, y, w, h, INK);
  const hole = 8, gap = 20;
  for (let xx = x + 8; xx + hole <= x + w - 8; xx += hole + gap) {
    rect(xx, y + 4, hole, hole, PAPER);
    rect(xx, y + h - 12, hole, hole, PAPER);
  }
  drawTextCentred(x + Math.floor(w / 2), y + 15, 'ALFIE  •  BATMAN  •  THE ITALIAN JOB', 2, PAPER);
}

// ---- the front page ----
function drawPage() {
  fill(PAPER);
  const MX = 34;            // side margin
  const CW = W - 2 * MX;    // content width

  // Masthead
  drawTextCentred(512, 22, 'THE WORLD TODAY', 7, INK);
  drawTextCentred(512, 84, 'THURSDAY 3 DECEMBER 2026', 2, INK);
  drawTextCentred(512, 106, 'ONE DAY - ONE PAGE - THE WORLD IN BRIEF', 2, GREY);
  rect(MX, 130, CW, 4, INK);
  rect(MX, 138, CW, 2, INK);

  // ---- LEAD: Buffett ----
  const LY = 150, LH = 296;
  panel(MX, LY, CW, LH);
  kicker(MX + 18, LY + 16, 'LEAD  •  OBITUARY');
  drawText(MX + 18, LY + 40, 'BUFFETT DIES', 6, INK);
  drawText(MX + 18, LY + 88, 'AT 96', 6, INK);
  drawText(MX + 18, LY + 148, 'THE ORACLE OF OMAHA  •  1930-2026', 3, NAVY);
  drawPara(
    MX + 18, LY + 190,
    'Berkshire Hathaway says its chairman emeritus died peacefully on 1 Dec. He built a $1.2 trillion empire from a textile mill. Greg Abel took over as chief in January.',
    590, 2, INK, 5,
  );
  // right-hand art: coin + chart
  drawCoin(842, LY + 92, 62);
  drawTextCentred(842, LY + 172, 'BERKSHIRE: $1.2 TRILLION', 2, INK);
  drawChart(688, LY + 208, 290, 62, NAVY);
  drawText(684, LY + 276, '1965: $20M - 2026: $1.2TN', 2, GREY);

  // ---- ROW A: Kim / India ----
  const AY = 460, AH = 210, PW = Math.floor((CW - 16) / 2);
  // Kim
  panel(MX, AY, PW, AH);
  rect(MX + 3, AY + 3, PW - 6, 30, RED);
  drawText(MX + 18, AY + 11, 'CHINA  •  DIPLOMACY', 2, WHITE);
  drawText(MX + 18, AY + 48, "KIM'S RED-CARPET", 4, INK);
  drawText(MX + 18, AY + 80, 'VISIT TO BEIJING', 4, INK);
  drawPara(
    MX + 18, AY + 118,
    'First state visit to China. Arrived 1 Dec by armoured train. 21-gun salute, talks with Xi.',
    PW - 36, 2, INK, 4,
  );
  // small flags, bottom right of the panel (clear of the 3-line body)
  const fx = MX + PW - 118, fy = AY + AH - 40;
  rect(fx, fy, 52, 34, RED);
  disc(fx + 14, fy + 10, 3, GOLD); disc(fx + 26, fy + 8, 2, GOLD);
  disc(fx + 32, fy + 16, 2, GOLD); disc(fx + 24, fy + 20, 2, GOLD);
  rect(fx + 60, fy, 52, 34, NAVY);
  rect(fx + 60, fy + 7, 52, 20, WHITE);
  rect(fx + 60, fy + 13, 52, 8, RED);
  disc(fx + 86, fy + 17, 8, WHITE); disc(fx + 86, fy + 17, 6, RED);
  // India
  const IX = MX + PW + 16;
  panel(IX, AY, PW, AH);
  rect(IX + 3, AY + 3, PW - 6, 12, SAFFRON);
  rect(IX + 3, AY + 15, PW - 6, 12, WHITE);
  rect(IX + 3, AY + 27, PW - 6, 12, GREEN);
  ring(IX + Math.floor(PW / 2), AY + 21, 8, 2, NAVY);
  kicker(IX + 18, AY + 52, 'INDIA  •  PARLIAMENT', NAVY);
  drawText(IX + 18, AY + 76, 'INDIA VOTES FOR', 4, INK);
  drawText(IX + 18, AY + 108, '850 SEATS', 4, INK);
  drawPara(
    IX + 18, AY + 150,
    'Lok Sabha passes delimitation bills 363-166 on 1 Dec. 33% women\'s quota included. Rajya Sabha next.',
    PW - 36, 2, INK, 4,
  );

  // ---- ROW B: Epstein / Caine ----
  const BY = 684, BH = 210;
  // Epstein
  panel(MX, BY, PW, BH);
  drawDome(MX + PW - 52, BY + 104, 60, 34, NAVY);
  kicker(MX + 18, BY + 16, 'USA  •  CONGRESS');
  drawText(MX + 18, BY + 40, 'EPSTEIN FILES II', 4, INK);
  drawText(MX + 18, BY + 72, 'HEADS TO TRUMP', 4, INK);
  drawPara(
    MX + 18, BY + 114,
    'House 419-4 on 1 Dec; Senate unanimous on 2 Dec. Survivors and states can sue to force files out.',
    PW - 36, 2, INK, 4,
  );
  drawText(MX + 18, BY + BH - 28, 'SIGN OR VETO?  THE BALL IS HIS.', 2, GREY);
  // Caine
  const CX = MX + PW + 16;
  panel(CX, BY, PW, BH);
  kicker(CX + 18, BY + 16, 'OBITUARY  •  CINEMA');
  drawText(CX + 18, BY + 40, 'MICHAEL CAINE', 4, INK);
  drawText(CX + 18, BY + 72, 'DIES AT 93', 4, INK);
  drawPara(
    CX + 18, BY + 114,
    'Two-time Oscar winner, from Alfie to Batman, dies at home in London on 1 Dec, aged 93. A seven-decade career.',
    PW - 36, 2, INK, 2,
  );
  drawFilmStrip(CX + 3, BY + BH - 48, PW - 6, 44);

  // ---- Ticker ----
  const TY = 908, TH = 72;
  rect(MX, TY, CW, TH, INK);
  drawTextCentred(512, TY + 8, 'ALSO: SCHUMER KEEPS SENATE JOB 38-12  •  ALASKA 7.5 QUAKE, WARNING LIFTED', 2, WHITE);
  drawTextCentred(512, TY + 30, 'MEXICO 6.8, NO DEATHS  •  MYANMAR BUS KILLS 24  •  IND-NZ TEST DRAWN', 2, WHITE);
  drawTextCentred(512, TY + 52, 'BRENT CRUDE OVER $96  •  WORD OF THE YEAR: SLOPAGANDA', 2, WHITE);

  // ---- Footer ----
  drawTextCentred(512, 992, 'SOURCES: BERKSHIRE HATHAWAY, AP, CNN, REUTERS - 3 DEC 2026', 2, GREY);
}

// ---- PNG encoder (filter 0, zlib deflate, CRC32) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- run ----
const outDir = process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
drawPage();
mkdirSync(outDir, { recursive: true });
const file = join(outDir, 'entry.png');
writeFileSync(file, encodePNG(), { mode: 0o644 });
console.log(`entry.png written: ${file}`);
