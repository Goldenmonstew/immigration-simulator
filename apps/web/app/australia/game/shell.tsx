import type { CountryResult } from '@uk-immigration/engine';
import * as auGame from '@uk-immigration/game/au';
import type {
  AuColumn,
  AuEffect,
  AuFestival,
  AuOutcome,
  AuPending,
  AuState,
  AuTimeline,
} from '@uk-immigration/game/au';
import { CountryAssessmentColumns } from '../../../components/result-view';
import type { TranslationKey } from '../../../i18n';
import {
  createAustraliaDraft,
  type AustraliaDraft,
} from '../../../lib/australia-draft';
import {
  australiaModule,
  presentAustraliaResult,
} from '../../../lib/australia-module';
import {
  earliestLabelFor,
  isDecisionOutcome,
  pathwayTitle,
} from '../../../lib/country-module';
import { encodeDraft } from '../../../lib/share';
import { countryPath } from '../../../lib/site-countries';
import { localText } from '../../game-shell/game-ui';
import { lapsedBy } from '../../game-shell/session';
import { createGameShell } from '../../game-shell/shell';
import type { GameCountry } from '../../game-shell/types';
import styles from '../../uk/game/game.module.css';
import { auArt, auAsset, auStorageKey } from './country';
import * as sound from './sound';

export type AuKinds = {
  timeline: AuTimeline;
  result: CountryResult;
  effect: AuEffect;
  rule: AuColumn;
  decision: AuOutcome;
  festival: AuFestival;
};

const files: Record<string, string> = {
  whiting: '/assets/meadow-town/fish/roach.svg',
  flathead: '/assets/meadow-town/fish/pike.svg',
  snapper: '/assets/meadow-town/fish/perch.svg',
  bream: '/assets/meadow-town/fish/bream.svg',
  'old-boot': '/assets/meadow-town/junk/old-boot.svg',
  'shopping-trolley': '/assets/meadow-town/junk/shopping-trolley.svg',
  'flat-white': '/assets/items/tea.png',
  lamington: '/assets/items/cake.png',
  pavlova: '/assets/items/cake.png',
  scone: '/assets/items/cake.png',
  // A golden flower for wattle; the red bloom stands in for a waratah seedling.
  wattle: '/assets/crops/sunflower.png',
  'native-seedling': '/assets/items/flowers.png',
  'sausage-sizzle': '/assets/items/meal.png',
  'meat-pie': '/assets/items/meal.png',
  'anzac-biscuit': '/assets/items/biscuits.png',
  'flathead-and-chips': '/assets/meadow-town/dishes/fish-and-potatoes.svg',
  'roast-spuds': '/assets/meadow-town/dishes/baked-potato.svg',
  'bbq-corn': '/assets/meadow-town/dishes/summer-corn.svg',
  'winter-veg-soup': '/assets/meadow-town/dishes/turnip-soup.svg',
  'scone-jam': '/assets/meadow-town/dishes/strawberry-jam.svg',
  'summer-salad': '/assets/meadow-town/dishes/salad.svg',
};
/** Australia's items drawn with the shared CC0 icons. */
export function itemIcon(id: string) {
  const crop = id.replace(/^seed-/, '');
  if (auArt.crops.includes(crop)) return auAsset(`/assets/crops/${crop}.png`);
  return auAsset(files[id] ?? '/assets/indoor/item.png');
}

/** The game timeline as a completed questionnaire for the result page. */
export function gameDraft(state: AuState): AustraliaDraft {
  return {
    ...createAustraliaDraft(),
    ...auGame.answersAt(state.timeline, state.date),
    simulationDate: auGame.assessedOn(state),
    step: 6,
    completed: true,
  };
}

const pendingKeys: Record<AuPending, TranslationKey> = {
  medical: 'au.game.pendingMedical',
  residence: 'au.game.pendingResidence',
};

/** The game's assessment as the result page shows it. */
export const shownResult = (state: AuState) =>
  presentAustraliaResult(structuredClone(auGame.currentResult(state)));

export const auCountry: GameCountry<AuKinds> = {
  id: 'au',
  game: auGame,
  evaluate: (input) => auGame.auRules.evaluate(input),
  sound,
  art: auArt,
  asset: auAsset,
  // Saves from the PR preview before the dated records are not read: the
  // save key moved on, so such a save counts as none (review103g-5).
  storageKey: (key) => auStorageKey(`r2-${key}`),
  money: (value) =>
    `$${value.toLocaleString('en-AU', { maximumFractionDigits: 0 })}`,
  moneySymbol: '$',
  moneyMeter: 30_000,
  stats: ['money', 'mood', 'health', 'english', 'career'],
  ruleColumns: [{ id: 'pr', label: 'au.game.prColumn' }],
  outcomeLabel: ({ outcome, earliestDate }, t) =>
    isDecisionOutcome(outcome)
      ? t(`outcome.${outcome}`)
      : t(`country.status.${outcome}`).replace(
          '{date}',
          earliestDate ?? t('result.undetermined'),
        ),
  // Fees are a budget, not a requirement (see the engine's eligibility checks).
  missingRules(state) {
    const titles = auGame
      .pathwayOf(auGame.currentResult(state))
      ?.checks.filter(
        (check) => check.status !== 'MET' && !check.id.startsWith('AU-FEES-'),
      )
      .map((check) => check.title);
    return titles?.length ? [...new Set(titles)] : undefined;
  },
  visaStatus: (state) => ({
    months: auGame.visaMonthsLeft(state),
    renewed: false,
    validTo: auGame.currentVisa(state).to,
    expired: lapsedBy(state, auGame.currentVisa(state).to),
  }),
  // The reminder and the fast-forward warning, once no day to lodge is left
  // before the visa ends (or it has ended).
  visaNotice: (state) =>
    auGame.lodgingDayLeft(state) ? undefined : auGame.lodgingClosed,
  // No button to the centre once no day to lodge is left (the notice says
  // so), or once a 191 no longer fits before it shuts today.
  visaPlace: (state) =>
    auGame.lodgingDayLeft(state) && auGame.centreTimeLeft(state)
      ? 'visa'
      : null,
  absences: (state) =>
    state.timeline.trips.map((trip) => ({
      from: trip.departed,
      to: trip.returned,
    })),
  itemIcon,
  diaryText: {
    harvest: { zhCN: '社区菜园收获', en: 'Community garden harvest' },
    catch: { zhCN: '码头钓鱼', en: 'Fishing off the jetty' },
  },
  furnishingNames: auGame.auFurnishingNames,
  resultHref: (state) =>
    `${countryPath('au', 'result')}#s=${encodeDraft(australiaModule, gameDraft(state))}`,
  assessment: (state, idPrefix) => (
    <CountryAssessmentColumns
      country={australiaModule}
      result={shownResult(state)}
      simulationDate={auGame.assessedOn(state)}
      idPrefix={idPrefix}
    />
  ),
  endingAssessment: (state) => (
    <CountryAssessmentColumns
      country={australiaModule}
      result={shownResult(state)}
      simulationDate={auGame.assessedOn(state)}
      idPrefix="ending-"
    />
  ),
  // As the service centre would assess it today.
  progressDetail(state, _id, t) {
    const day = auGame.assessedToday(state);
    const today = auGame.resultOn(state, day);
    const pathway = auGame.pathwayOf(presentAustraliaResult(today));
    const pending = auGame.caseByCase(state, today);
    // The same check as the fast-forward warning (visaNotice).
    const closed = !auGame.lodgingDayLeft(state);
    if (!pathway)
      return <p className={styles.lead}>{t('result.undetermined')}</p>;
    return (
      <>
        <p className={styles.lead}>
          {pathway.title} · {pathwayTitle(pathway, t)}
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('au.game.timeDate')}</dt>
            <dd>{auGame.timeDate(state, day) ?? t('result.undetermined')}</dd>
          </div>
          <div>
            <dt>
              {t(earliestLabelFor(pathway, australiaModule.earliestLabel))}
            </dt>
            <dd>{pathway.earliestDate ?? t('result.undetermined')}</dd>
          </div>
        </dl>
        {pending && !closed && (
          <p>
            {t('au.game.caseByCase')
              .replace(
                '{items}',
                pending.map((item) => t(pendingKeys[item])).join(' · '),
              )
              .replace(
                '{fee}',
                `AUD ${auGame.lodgementFee(state).fee.toLocaleString('en-AU')}`,
              )}
          </p>
        )}
        {closed && <p>{localText(auGame.lodgingClosed, state.locale)}</p>}
      </>
    );
  },
  loadTownCanvas: () => import('./town-canvas'),
};

export const auShell = createGameShell(auCountry);
