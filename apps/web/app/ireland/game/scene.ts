import type * as Phaser from 'phaser';
import * as ieGame from '@uk-immigration/game/ie';
import {
  TownScene as SharedTownScene,
  type Interaction,
  type SceneCountry,
  type SceneView,
} from '../../game-shell/scene';
import type { OwnWorldObject } from '../../game-shell/scene-map';
import { ieArt, ieAsset } from './country';
import {
  drawBoard,
  drawFestival,
  drawFlag,
  drawGreen,
  drawLock,
  drawPubFront,
  drawPubLights,
  drawSpire,
} from './scene-art';
import type { IeKinds } from './shell';
import * as sound from './sound';

const ieScene: SceneCountry<IeKinds> = {
  game: ieGame,
  sound,
  art: ieArt,
  asset: ieAsset,
  // Season palettes for grass and trees: damp green winters, hawthorn
  // blossom in spring and copper autumn beeches. Summer keeps the tileset's
  // green.
  landscapes: {
    1: { grass: [104, 150, 108], trees: [116, 110, 98] },
    2: { grass: [96, 178, 96], trees: [236, 232, 212] },
    4: { grass: [132, 150, 84], trees: [196, 112, 52] },
  },
  animalRoutes: {
    duck: [
      { x: 21, y: 36 },
      { x: 26, y: 36 },
      { x: 26, y: 37 },
      { x: 21, y: 37 },
    ],
    cat: [
      { x: 5, y: 23 },
      { x: 11, y: 23 },
    ],
  },
};

/** Canalside: red doors, the canal lock, the church spire and the green. */
export class TownScene extends SharedTownScene<IeKinds> {
  private nightProps?: Phaser.GameObjects.Graphics;
  constructor(
    view: SceneView<IeKinds>,
    onInteract: (i: Interaction) => void,
    onNearby: (i?: Interaction) => void,
    onReady: () => void,
    onStep: () => void,
    textLayer: HTMLDivElement,
  ) {
    super(ieScene, view, onInteract, onNearby, onReady, onStep, textLayer);
  }
  protected preloadScenery() {
    this.load.image('town-tiles-ireland', ieAsset(ieArt.tiles));
  }
  protected decorate(own: OwnWorldObject) {
    // Swap in the recoloured town tiles once (painted doors, white sash
    // windows, green postbox); the shared map code reads `town-tiles`.
    if (this.textures.exists('town-tiles-ireland')) {
      this.textures.renameTexture('town-tiles', 'town-tiles-shared');
      this.textures.renameTexture('town-tiles-ireland', 'town-tiles');
    }
    drawLock(own(this.add.graphics().setDepth(0.7)));
    const street = own(this.add.graphics().setDepth(470));
    drawPubFront(street);
    drawBoard(street);
    drawGreen(street);
    drawFlag(street);
    drawSpire(own(this.add.graphics().setDepth(485)));
    this.nightProps = own(this.add.graphics().setDepth(560));
  }
  protected resetScenery() {
    this.nightProps = undefined;
  }
  protected syncScenery() {
    const g = this.nightProps?.clear();
    if (!g) return;
    const { day } = this.view.state;
    const lit = day.minute >= 1080;
    drawPubLights(g, lit);
    if (day.festival) drawFestival(g, ieGame.baseFestival(day.festival), lit);
  }
}
