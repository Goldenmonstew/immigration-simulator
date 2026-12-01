import { beforeAll, expect, test } from 'vitest';
import type { CountryModule } from '../lib/country-module';
import { decodeDraft, encodeDraft } from '../lib/share';
import { nonUkCountries, siteCountries } from '../lib/site-countries';
import { australiaModule } from '../lib/australia-module';
import { canadaModule } from '../lib/canada-module';
import { germanyModule } from '../lib/germany-module';
import { greeceModule } from '../lib/greece-module';
import { irelandModule } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import { malaysiaModule } from '../lib/malaysia-module';
import { newZealandModule } from '../lib/new-zealand-module';
import { portugalModule } from '../lib/portugal-module';
import { spainModule } from '../lib/spain-module';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';
import * as au from '../app/australia/game/shell';
import * as ca from '../app/canada/game/shell';
import * as de from '../app/germany/game/shell';
import * as gr from '../app/greece/game/shell';
import * as ie from '../app/ireland/game/shell';
import * as jp from '../app/japan/game/shell';
import * as my from '../app/malaysia/game/shell';
import * as nz from '../app/new-zealand/game/shell';
import * as pt from '../app/portugal/game/shell';
import * as es from '../app/spain/game/shell';
import * as uk from '../app/uk/game/shell';
import * as us from '../app/united-states/game/shell';
import type { GameCountry, GameKinds, State } from '../app/game-shell/types';

type Country = {
  country: GameCountry<GameKinds>;
  gameDraft(state: State<GameKinds>): object;
  module: CountryModule<never, unknown>;
};
const countries = (
  [
    [au.auCountry, au.gameDraft, australiaModule],
    [ca.caCountry, ca.gameDraft, canadaModule],
    [de.deCountry, de.gameDraft, germanyModule],
    [gr.grCountry, gr.gameDraft, greeceModule],
    [ie.ieCountry, ie.gameDraft, irelandModule],
    [jp.jpCountry, jp.gameDraft, japanModule],
    [my.myCountry, my.gameDraft, malaysiaModule],
    [nz.nzCountry, nz.gameDraft, newZealandModule],
    [pt.ptCountry, pt.gameDraft, portugalModule],
    [es.esCountry, es.gameDraft, spainModule],
    [uk.ukCountry, uk.gameDraft, ukModule],
    [us.usCountry, us.gameDraft, unitedStatesModule],
  ] as unknown as [
    Country['country'],
    Country['gameDraft'],
    Country['module'],
  ][]
).map(([country, gameDraft, module]) => ({ country, gameDraft, module }));

beforeAll(async () => {
  for (const { country } of countries)
    for (const { id } of country.game.characters)
      await country.game.loadCharacter(id);
});

/** A year of play: each quarter fast-forwarded, every card taking its first choice. */
function played(game: GameCountry<GameKinds>['game'], id: string) {
  let state = game.newGame(id, 4, 'en');
  const start = state.date;
  for (let i = 0; i < 40 && !game.isOver(state); i++) {
    while (state.pendingEvent && !game.isOver(state))
      state = game.resolve(state, game.currentEvent(state)!.choices[0].id);
    if (state.date >= `${Number(start.slice(0, 4)) + 1}${start.slice(4)}`)
      break;
    state = game.fastForward(state);
  }
  return state;
}

test.each(countries.map((c) => [c.country.id, c] as const))(
  'each %s character’s questionnaire draft reads back unchanged from a share link',
  (_, { country, gameDraft, module }) => {
    for (const { id } of country.game.characters)
      for (const state of [
        country.game.newGame(id, 4, 'en'),
        played(country.game, id),
      ]) {
        const draft = gameDraft(state) as never;
        // Field renames in the questionnaire would drop or change answers here.
        // A link leaves out answers the questionnaire hides (task 129), such
        // as UK income for the tax year not yet shown.
        expect(
          decodeDraft(module, encodeDraft(module, draft)),
          `${id} ${state.date}`,
        ).toEqual(module.activeAnswers?.(draft) ?? draft);
      }
  },
);

// The site shell treats the result, simulate and what-if pages of
// nonUkCountries as scenario pages; this keeps that registry in step with the
// modules that carry their scenario in the URL fragment.
test('the site registry lists exactly the countries with scenario links', () => {
  const ids = (list: readonly { id: string }[]) =>
    list.map(({ id }) => id).sort();
  const modules = countries.map(({ module }) => module);
  expect(ids(modules)).toEqual(ids(siteCountries));
  expect(ids(modules.filter((module) => module.scenarioLinks))).toEqual(
    ids(nonUkCountries),
  );
});
