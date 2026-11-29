import type * as Phaser from 'phaser';

// Pure Phaser drawing for Canalside's canal lock, church, pub and festivals,
// in town-map pixels (16 per tile); callers own the graphics objects.
type Graphics = Phaser.GameObjects.Graphics;
const green = 0x169b62;
const orange = 0xff883e;
const white = 0xf6f4ee;
const timber = 0x6b4a2e;
const stone = 0x9c968c;
const gold = 0xd9b44a;

/** The spire of St Brigid’s over the church roof. */
export function drawSpire(g: Graphics) {
  g.fillStyle(stone).fillRect(352, 446, 16, 24);
  g.fillStyle(0x7d786f).fillTriangle(350, 448, 370, 448, 360, 412);
  g.fillStyle(0x6c8cb4).fillRect(357, 454, 6, 9);
  g.fillStyle(gold).fillRect(359, 402, 2, 11).fillRect(356, 405, 8, 2);
}

/** Lock gates and balance beams across the canal by the fishing spot. */
export function drawLock(g: Graphics) {
  for (const x of [366, 446]) {
    g.fillStyle(timber).fillRect(x, 576, 6, 32);
    g.fillStyle(0x4a3220).fillRect(x, 590, 6, 2);
    // Black and white balance beams resting on the bank.
    g.fillStyle(0x2b2b2b).fillRect(x - 18, 568, 24, 4);
    g.fillStyle(white).fillRect(x - 18, 568, 6, 4);
  }
  g.fillStyle(stone).fillRect(372, 572, 74, 3);
}

/** The pub’s painted fascia and hanging baskets. */
export function drawPubFront(g: Graphics) {
  g.fillStyle(0x1f3a2a).fillRect(316, 316, 88, 6);
  for (let i = 0; i < 10; i++)
    g.fillStyle(gold).fillRect(322 + i * 8, 318, 4, 2);
  for (const x of [312, 404]) {
    g.lineStyle(1, 0x3c3a3f).lineBetween(x, 322, x, 328);
    g.fillStyle(0x4f8a3c).fillCircle(x, 331, 4);
    g.fillStyle(0xd2457f)
      .fillRect(x - 3, 328, 2, 2)
      .fillRect(x + 1, 330, 2, 2);
  }
}

/** The tricolour over the immigration office. */
export function drawFlag(g: Graphics) {
  g.fillStyle(0x7a7a7a).fillRect(792, 36, 2, 44);
  g.fillStyle(green).fillRect(794, 38, 7, 12);
  g.fillStyle(white).fillRect(801, 38, 7, 12);
  g.fillStyle(orange).fillRect(808, 38, 7, 12);
}

export function drawBoard(g: Graphics) {
  g.fillStyle(timber).fillRect(434, 506, 2, 12).fillRect(444, 506, 2, 12);
  g.fillStyle(0x2f5f45).fillRect(431, 498, 18, 10);
  g.fillStyle(0xf4efe1).fillRect(433, 500, 6, 6).fillRect(441, 500, 6, 6);
}

/** A round flowerbed with a small harp sculpture in the middle of the green. */
export function drawGreen(g: Graphics) {
  g.fillStyle(0x7a5a3a).fillCircle(496, 470, 18);
  g.fillStyle(0x4f8a3c).fillCircle(496, 470, 15);
  for (const [x, y, c] of [
    [486, 462, 0xe8c64a],
    [506, 464, 0xd2457f],
    [490, 478, 0xf6f4ee],
    [504, 478, 0xe8c64a],
  ])
    g.fillStyle(c).fillRect(x, y, 3, 3);
  g.fillStyle(stone).fillRect(492, 466, 8, 3);
  g.lineStyle(2, gold).strokeCircle(496, 458, 6);
  for (const dx of [-3, 0, 3])
    g.lineStyle(1, gold).lineBetween(496 + dx, 453, 496 + dx, 463);
}

/** Street lights by the pub glow after dusk. */
export function drawPubLights(g: Graphics, lit: boolean) {
  for (const x of [312, 404]) {
    if (lit) g.fillStyle(0xffd38a, 0.18).fillCircle(x, 312, 12);
    g.fillStyle(lit ? 0xffe2a0 : 0xc9b78f).fillRect(x - 2, 309, 4, 4);
  }
}

/** Festival stalls on the green, with each festival’s own decorations. */
export function drawFestival(g: Graphics, festival: string, lit: boolean) {
  for (const x of [452, 540]) {
    g.fillStyle(0x8a6440).fillRect(x - 11, 532, 22, 10);
    g.fillStyle(white).fillRect(x - 13, 522, 26, 8);
    for (let i = 0; i < 4; i++)
      g.fillStyle(green).fillRect(x - 13 + i * 7, 522, 3, 8);
    g.fillStyle(timber)
      .fillRect(x - 12, 530, 2, 12)
      .fillRect(x + 10, 530, 2, 12);
  }
  // Bunting across the green.
  g.lineStyle(1, 0x5c4a3a).lineBetween(436, 492, 556, 492);
  const colours =
    festival === 'patrick'
      ? [green, white, orange]
      : festival === 'halloween'
        ? [0x2b2b2b, orange]
        : festival === 'brigid'
          ? [0xd8c69a, green]
          : [0x4c7fc2, white];
  for (let i = 0; i < 12; i++) {
    const x = 440 + i * 10;
    g.fillStyle(colours[i % colours.length]).fillTriangle(
      x,
      493,
      x + 6,
      493,
      x + 3,
      499,
    );
  }
  if (festival === 'brigid') {
    // A bundle of rushes and woven crosses on a trestle.
    g.fillStyle(timber).fillRect(474, 512, 44, 3);
    for (const x of [482, 496, 510]) {
      g.fillStyle(0xd8c69a)
        .fillRect(x - 1, 500, 3, 11)
        .fillRect(x - 5, 504, 11, 3);
    }
  } else if (festival === 'patrick') {
    // A shamrock banner on two poles.
    g.fillStyle(0x7a7a7a).fillRect(476, 500, 2, 24).fillRect(514, 500, 2, 24);
    g.fillStyle(green).fillRect(478, 502, 36, 10);
    for (const [x, y] of [
      [494, 504],
      [498, 504],
      [496, 507],
    ])
      g.fillStyle(white).fillCircle(x, y, 2);
  } else if (festival === 'bloomsday') {
    // A reading lectern and straw boaters on a bench.
    g.fillStyle(timber)
      .fillRect(494, 504, 4, 16)
      .fillTriangle(488, 504, 504, 504, 496, 498);
    for (const x of [474, 512]) {
      g.fillStyle(0xe8cf8f)
        .fillRect(x, 518, 12, 2)
        .fillRect(x + 3, 514, 6, 4);
      g.fillStyle(0x3c3a3f).fillRect(x + 3, 516, 6, 1);
    }
  } else if (festival === 'halloween') {
    // A bonfire and carved turnip lanterns that glow after dusk.
    if (lit) g.fillStyle(0xffa040, 0.22).fillCircle(496, 512, 22);
    g.fillStyle(timber).fillTriangle(482, 522, 510, 522, 496, 506);
    g.fillStyle(lit ? 0xffb347 : 0xd2652f).fillTriangle(
      488,
      520,
      504,
      520,
      496,
      502,
    );
    for (const x of [470, 520]) {
      g.fillStyle(0xe8dcc0).fillCircle(x, 520, 4);
      g.fillStyle(lit ? 0xffc46b : 0x6b4a2e)
        .fillRect(x - 2, 519, 1, 1)
        .fillRect(x + 1, 519, 1, 1)
        .fillRect(x - 1, 521, 3, 1);
    }
  }
}
