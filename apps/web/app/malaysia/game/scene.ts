import type * as Phaser from 'phaser';
import * as myGame from '@uk-immigration/game/my';
import {
  TownScene as SharedTownScene,
  type Interaction,
  type SceneCountry,
  type SceneView,
} from '../../game-shell/scene';
import type { OwnWorldObject } from '../../game-shell/scene-map';
import { myArt, myAsset } from './country';
import {
  drawFestival,
  drawFlag,
  drawKopitiam,
  drawLake,
  drawMamak,
  drawMarket,
  drawPalms,
  drawSurau,
  drawTemple,
} from './scene-art';
import type { MyKinds } from './shell';
import * as sound from './sound';

const myScene: SceneCountry<MyKinds> = {
  game: myGame,
  sound,
  art: myArt,
  asset: myAsset,
  // No winter: the grass only greens up in the wet spring and autumn
  // monsoons and fades a little in the hot dry months.
  landscapes: {
    1: { grass: [80, 168, 80], trees: [60, 140, 70] },
    2: { grass: [64, 176, 76], trees: [48, 150, 64] },
    4: { grass: [64, 176, 76], trees: [48, 150, 64] },
  },
  animalRoutes: {
    cat: [
      { x: 5, y: 23 },
      { x: 11, y: 23 },
    ],
  },
};

/** Taman Bayu: shophouses, the temple square, mamak, night market and lake. */
export class TownScene extends SharedTownScene<MyKinds> {
  private dayProps?: Phaser.GameObjects.Graphics;
  private glow?: Phaser.GameObjects.Graphics;
  constructor(
    view: SceneView<MyKinds>,
    onInteract: (i: Interaction) => void,
    onNearby: (i?: Interaction) => void,
    onReady: () => void,
    onStep: () => void,
    textLayer: HTMLDivElement,
  ) {
    super(myScene, view, onInteract, onNearby, onReady, onStep, textLayer);
  }
  protected preloadScenery() {
    this.load.image('town-tiles-malaysia', myAsset(myArt.tiles));
  }
  protected decorate(own: OwnWorldObject) {
    // Swap in the recoloured town tiles once; the shared map code reads the
    // `town-tiles` texture for every season.
    if (this.textures.exists('town-tiles-malaysia')) {
      this.textures.renameTexture('town-tiles', 'town-tiles-shared');
      this.textures.renameTexture('town-tiles-malaysia', 'town-tiles');
    }
    drawLake(own(this.add.graphics().setDepth(0.7)));
    const street = own(this.add.graphics().setDepth(360));
    drawSurau(street);
    drawKopitiam(street);
    drawPalms(own(this.add.graphics().setDepth(600)));
    drawTemple(own(this.add.graphics().setDepth(485)));
    const flags = own(this.add.graphics().setDepth(540));
    drawFlag(flags, 404, 452);
    drawFlag(flags, 870, 84);
    this.dayProps = own(this.add.graphics().setDepth(500));
    this.glow = own(this.add.graphics().setDepth(1555));
  }
  protected resetScenery() {
    this.dayProps = this.glow = undefined;
  }
  protected syncScenery() {
    const g = this.dayProps?.clear();
    const glow = this.glow?.clear();
    if (!g || !glow) return;
    const { day } = this.view.state;
    const lit = day.minute >= 1080;
    drawMamak(g, lit);
    if (day.kind === 'weekend' && day.minute >= 1020) drawMarket(g, lit);
    if (day.festival) drawFestival(g, glow, day.festival, lit);
  }
}
