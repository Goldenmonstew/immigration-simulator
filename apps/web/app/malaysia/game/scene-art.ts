import type * as Phaser from 'phaser';

// Pure Phaser drawing for Taman Bayu's square, stalls, lake and holidays, in
// town-map pixels (16 per tile); callers own the graphics objects.
type Graphics = Phaser.GameObjects.Graphics;
const red = 0xc8322f;
const white = 0xf6f3ec;
const navy = 0x1c2f7a;
const yellow = 0xf3c933;
const templeRed = 0xb8322a;
const glaze = 0x3f8f5a;
const gold = 0xe0b84a;

/** The Jalur Gemilang: red and white stripes, a blue canton, crescent and star. */
export function drawFlag(g: Graphics, x: number, y: number, pole = true) {
  if (pole) g.fillStyle(0x8c8c8c).fillRect(x - 1, y, 1, 22);
  for (let i = 0; i < 10; i++)
    g.fillStyle(i % 2 ? white : red).fillRect(x, y + i, 18, 1);
  g.fillStyle(navy).fillRect(x, y, 9, 6);
  g.fillStyle(yellow)
    .fillRect(x + 2, y + 1, 2, 4)
    .fillRect(x + 6, y + 2, 2, 2);
  g.fillStyle(navy).fillRect(x + 3, y + 2, 1, 2);
}

/** A Chinese temple pavilion on the square, with glazed green roof tiles. */
export function drawTemple(g: Graphics) {
  g.fillStyle(0x9a9089).fillRect(464, 474, 64, 6);
  g.fillStyle(templeRed).fillRect(472, 456, 48, 18);
  for (const x of [474, 488, 502, 516])
    g.fillStyle(0x7d1f1a).fillRect(x, 458, 3, 16);
  g.fillStyle(0xf1d48a).fillRect(490, 462, 12, 12);
  g.fillStyle(glaze).fillRect(466, 448, 60, 8);
  g.fillStyle(glaze)
    .fillTriangle(460, 446, 470, 448, 466, 456)
    .fillTriangle(532, 446, 522, 448, 526, 456);
  g.fillStyle(gold).fillRect(470, 446, 52, 2);
  g.fillStyle(gold).fillCircle(496, 443, 3);
  // A bronze incense urn before the steps.
  g.fillStyle(0x6b5a3a).fillRect(491, 482, 10, 6);
  g.fillStyle(0xd8d0c0, 0.7).fillRect(495, 474, 1, 8);
}

/** A small surau with a green dome and minaret behind the apartments. */
export function drawSurau(g: Graphics) {
  g.fillStyle(0xe9e4d6).fillRect(124, 40, 56, 30);
  g.fillStyle(0xd6cfbd).fillRect(124, 66, 56, 4);
  for (const x of [134, 150, 166])
    g.fillStyle(0x2f6f5f)
      .fillRect(x, 48, 6, 10)
      .fillCircle(x + 3, 48, 3);
  g.fillStyle(0x2f9a5f).fillCircle(152, 38, 14);
  g.fillStyle(0xe9e4d6).fillRect(138, 38, 28, 3);
  g.fillStyle(gold).fillRect(151, 20, 2, 6);
  g.fillStyle(gold).fillCircle(152, 18, 3);
  g.fillStyle(0x2f9a5f).fillCircle(153, 17, 2);
  g.fillStyle(0xe9e4d6).fillRect(188, 20, 8, 50);
  g.fillStyle(0x2f9a5f).fillTriangle(186, 22, 198, 22, 192, 10);
  g.fillStyle(0xd6cfbd).fillRect(186, 34, 12, 2);
}

/** Palm trees along the lake and the main roads. */
export function drawPalms(g: Graphics) {
  for (const [x, y] of [
    [214, 548],
    [580, 548],
    [884, 548],
    [214, 56],
    [884, 56],
  ]) {
    g.fillStyle(0x8a6440).fillRect(x, y - 26, 3, 28);
    for (const [dx, dy] of [
      [-10, -2],
      [10, -2],
      [-7, -8],
      [7, -8],
      [0, -10],
    ])
      g.lineStyle(3, 0x2f8a3a).lineBetween(
        x + 1,
        y - 26,
        x + 1 + dx,
        y - 26 - dy / 2 + 4,
      );
    g.fillStyle(0x6b4a2e).fillCircle(x + 1, y - 25, 2);
  }
}

/** Lotus leaves on the lake and the anglers’ jetty below the path. */
export function drawLake(g: Graphics) {
  g.fillStyle(0x8a6440).fillRect(396, 568, 24, 40);
  for (let y = 570; y < 606; y += 5)
    g.fillStyle(0x6b4a2e).fillRect(396, y, 24, 1);
  for (const [x, y] of [
    [60, 600],
    [76, 616],
    [300, 590],
    [330, 620],
    [470, 600],
    [520, 625],
    [690, 596],
    [760, 618],
    [840, 600],
  ]) {
    g.fillStyle(0x3f8f4a).fillCircle(x, y, 5);
    g.fillStyle(0x2f6f3a).fillRect(x, y - 1, 5, 2);
    if ((x + y) % 3 === 0) g.fillStyle(0xf2a7bb).fillCircle(x - 2, y - 3, 2);
  }
}

/** Plastic stools and tables outside the mamak, and its big screen at night. */
export function drawMamak(g: Graphics, lit: boolean) {
  if (lit) {
    g.fillStyle(0x9fd0ff, 0.25).fillRect(386, 330, 26, 16);
    g.lineStyle(1, 0x5c4a3a).lineBetween(304, 356, 416, 356);
    for (let x = 308; x < 416; x += 9)
      g.fillStyle(0xffe08a).fillCircle(x, 358, 1.5);
  }
  g.fillStyle(0x2b2b2b).fillRect(388, 332, 22, 12);
  g.fillStyle(lit ? 0x6fc0ff : 0x3a4a5a).fillRect(390, 334, 18, 8);
  for (const x of [310, 330, 380, 400]) {
    g.fillStyle(0xe0e0d8).fillRect(x, 374, 12, 7);
    for (const [dx, color] of [
      [-4, red],
      [14, 0x2f6fd0],
    ] as const)
      g.fillStyle(color).fillRect(x + dx, 378, 4, 4);
  }
}

/** Marble-topped round tables outside the kopitiam. */
export function drawKopitiam(g: Graphics) {
  for (const x of [136, 184]) {
    g.fillStyle(0x6b4a2e).fillRect(x - 1, 380, 2, 5);
    g.fillStyle(0xeeeeea).fillCircle(x, 378, 6);
    g.fillStyle(0x3a2a20)
      .fillCircle(x - 7, 382, 2)
      .fillCircle(x + 7, 382, 2);
  }
  g.fillStyle(0x3a2a20).fillRect(150, 338, 20, 6);
  g.fillStyle(gold).fillRect(152, 339, 16, 4);
}

/** Night-market stalls down the side street on weekend evenings. */
export function drawMarket(g: Graphics, lit: boolean) {
  const colors = [red, 0x2f6fd0, 0xf0a030, 0x3f9f5a];
  for (let i = 0; i < 6; i++) {
    const x = i % 2 ? 266 : 228;
    const y = 440 + Math.floor(i / 2) * 40;
    if (lit) g.fillStyle(0xffd27a, 0.22).fillCircle(x + 10, y + 10, 16);
    g.fillStyle(colors[i % colors.length]).fillRect(x, y, 22, 6);
    g.fillStyle(white)
      .fillRect(x + 4, y, 3, 6)
      .fillRect(x + 14, y, 3, 6);
    g.fillStyle(0x8a6440).fillRect(x + 2, y + 10, 18, 8);
    g.fillStyle(0x6b4a2e)
      .fillRect(x + 1, y + 6, 1, 12)
      .fillRect(x + 20, y + 6, 1, 12);
    g.fillStyle(lit ? 0xfff2b0 : 0xc8c0a0).fillCircle(x + 11, y + 8, 2);
  }
}

/** Bunting over the square, then each holiday’s own scene. */
export function drawFestival(
  g: Graphics,
  glow: Graphics,
  festival: string,
  lit: boolean,
  time = 0,
) {
  g.lineStyle(1, 0x5c4a3a).lineBetween(436, 492, 556, 492);
  for (let i = 0; i < 12; i++) {
    const x = 438 + i * 10;
    g.fillStyle([red, white, navy, yellow][i % 4]).fillTriangle(
      x,
      493,
      x + 6,
      493,
      x + 3,
      499,
    );
  }
  if (festival === 'new-year' && lit) {
    for (const [cx, cy, color] of [
      [180, 560, 0xffd24a],
      [520, 566, 0xff6a8a],
      [760, 556, 0x7ad0ff],
    ] as const) {
      const r = 6 + ((time / 120 + cx) % 10);
      for (let a = 0; a < 12; a++) {
        const angle = (a / 12) * Math.PI * 2;
        glow
          .fillStyle(color, 0.9)
          .fillCircle(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 1.5);
      }
    }
  } else if (festival === 'labour-day') {
    g.lineStyle(2, 0xc8a46a).lineBetween(462, 524, 532, 524);
    g.fillStyle(0x3a3a3a).fillRect(444, 540, 18, 6);
    g.fillStyle(0xe05a2a).fillRect(446, 538, 14, 2);
    g.fillStyle(0xd8d0c0, 0.6).fillCircle(452, 532, 3).fillCircle(456, 526, 2);
  } else if (festival === 'merdeka') {
    for (const x of [444, 470, 520, 546]) drawFlag(g, x, 520);
    if (lit) glow.fillStyle(0xfff2b0, 0.12).fillCircle(496, 520, 40);
  } else if (festival === 'malaysia-day') {
    for (const x of [450, 540]) {
      g.fillStyle(0x8a6440).fillRect(x - 11, 532, 22, 10);
      g.fillStyle(0xf0a030).fillRect(x - 13, 522, 26, 8);
      if (lit) glow.fillStyle(0xffc46b, 0.18).fillCircle(x, 520, 9);
      g.fillStyle(red).fillCircle(x, 518, 3);
    }
    g.fillStyle(0xc8b06a).fillRect(476, 530, 40, 2).fillRect(476, 540, 40, 2);
  }
}
