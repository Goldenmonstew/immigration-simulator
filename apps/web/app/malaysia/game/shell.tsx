import type { CountryResult, MyPathwayId } from '@uk-immigration/engine';
import * as myGame from '@uk-immigration/game/my';
import type {
  MyColumn,
  MyEffect,
  MyFestival,
  MyOutcome,
  MyState,
  MyTimeline,
} from '@uk-immigration/game/my';
import { CountryAssessmentColumns } from '../../../components/result-view';
import { isDecisionOutcome, pathwayTitle } from '../../../lib/country-module';
import {
  activeMalaysiaAnswers,
  createMalaysiaDraft,
  malaysiaStepList,
  type MalaysiaDraft,
} from '../../../lib/malaysia-draft';
import { myPathwayByTarget, type MyTarget } from '../../../lib/malaysia-fields';
import { malaysiaModule } from '../../../lib/malaysia-module';
import { encodeDraft } from '../../../lib/share';
import { countryPath } from '../../../lib/site-countries';
import { createGameShell } from '../../game-shell/shell';
import type { GameCountry } from '../../game-shell/types';
import styles from '../../uk/game/game.module.css';
import { myArt, myAsset, myStorageKey } from './country';
import * as sound from './sound';

export type MyKinds = {
  timeline: MyTimeline;
  result: CountryResult;
  effect: MyEffect;
  rule: MyColumn;
  decision: MyOutcome;
  festival: MyFestival;
};

const files: Record<string, string> = {
  tilapia: '/assets/meadow-town/fish/carp.svg',
  keli: '/assets/meadow-town/fish/tench.svg',
  haruan: '/assets/meadow-town/fish/pike.svg',
  sebarau: '/assets/meadow-town/fish/perch.svg',
  'old-boot': '/assets/meadow-town/junk/old-boot.svg',
  'shopping-trolley': '/assets/meadow-town/junk/shopping-trolley.svg',
  milo: '/assets/items/tea.png',
  kuih: '/assets/items/biscuits.png',
  'kuih-bangkit': '/assets/items/biscuits.png',
  'pineapple-tarts': '/assets/items/cake.png',
  'kek-lapis': '/assets/items/cake.png',
  cendol: '/assets/items/tea.png',
  satay: '/assets/items/meal.png',
  flowers: '/assets/items/flowers.png',
  'nasi-lemak': '/assets/items/meal.png',
  'ikan-bakar': '/assets/meadow-town/dishes/fish-and-potatoes.svg',
  'asam-laksa': '/assets/meadow-town/dishes/turnip-soup.svg',
  'jagung-rebus': '/assets/meadow-town/dishes/summer-corn.svg',
  rojak: '/assets/meadow-town/dishes/salad.svg',
  'kuih-keledek': '/assets/meadow-town/dishes/baked-potato.svg',
};
/** Malaysia's items drawn with the shared CC0 icons. */
export function itemIcon(id: string) {
  const crop = id.replace(/^seed-/, '');
  if (myArt.crops.includes(crop)) return myAsset(`/assets/crops/${crop}.png`);
  return myAsset(files[id] ?? '/assets/indoor/item.png');
}

const targetOf = Object.fromEntries(
  Object.entries(myPathwayByTarget).map(([target, id]) => [id, target]),
) as Record<MyPathwayId, MyTarget>;

/**
 * The game timeline as a completed questionnaire for the result page: the
 * answers as they stood on the assessment date, limited to what the
 * questionnaire asks for these routes.
 */
export function gameDraft(state: MyState): MalaysiaDraft {
  const { pathways, previousPrRefusalOn, ...request } = myGame.requestOn(
    state.timeline,
    state.date,
  );
  const draft: MalaysiaDraft = {
    ...createMalaysiaDraft(),
    ...request,
    // Neither character's routes ask the citizenship questions.
    citizenship: {},
    targets: pathways!.map((id) => targetOf[id]),
    ...(previousPrRefusalOn === null && { prRefused: false }),
    simulationDate: state.date,
    completed: true,
  };
  return activeMalaysiaAnswers({
    ...draft,
    step: malaysiaStepList(draft).at(-1)!.step,
  });
}

const t2 = (zhCN: string, en: string) => ({ zhCN, en });

export const myCountry: GameCountry<MyKinds> = {
  id: 'my',
  game: myGame,
  evaluate: (input) => myGame.myRules.evaluate(input),
  sound,
  art: myArt,
  asset: myAsset,
  storageKey: myStorageKey,
  money: (value) =>
    `RM${value.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`,
  moneySymbol: 'RM',
  moneyMeter: 100_000,
  stats: ['money', 'mood', 'health', 'malay', 'career'],
  ruleColumns: [
    { id: 'pr', label: 'my.game.prColumn' },
    { id: 'pass', label: 'my.game.passColumn' },
  ],
  // FUTURE only says when the time requirement is met, as the detail does.
  outcomeLabel: ({ outcome, earliestDate }, t) =>
    outcome === 'READY'
      ? t('my.game.ready')
      : outcome === 'FUTURE_RENEWAL'
        ? t('my.game.timeFutureRenewal').replace(
            '{date}',
            earliestDate ?? t('result.undetermined'),
          )
        : isDecisionOutcome(outcome)
          ? t(`outcome.${outcome}`)
          : t(
              outcome === 'FUTURE'
                ? 'my.game.timeFuture'
                : `country.status.${outcome}`,
            ).replace('{date}', earliestDate ?? t('result.undetermined')),
  missingRules(state, id) {
    const titles = myGame
      .pathwayOf(state.result, state.timeline, id)
      ?.checks.filter(
        (check) =>
          check.kind === 'requirement' &&
          check.applicable !== false &&
          check.status !== 'MET',
      )
      .map((check) => check.title);
    return titles?.length ? [...new Set(titles)] : undefined;
  },
  visaStatus: (state) => ({
    months: myGame.visaMonthsLeft(state),
    renewed: false,
    validTo: myGame.currentPass(state).to,
    expired: myGame.passExpired(state),
  }),
  absences: (state) =>
    state.timeline.trips.map((trip) => ({
      from: trip.departed,
      to: trip.returned,
    })),
  itemIcon,
  diaryText: {
    harvest: { zhCN: '社区菜园收获', en: 'Community garden harvest' },
    catch: { zhCN: '巴尤湖钓鱼', en: 'Fishing at Tasik Bayu' },
  },
  furnishingNames: myGame.myFurnishingNames,
  resultHref: (state) =>
    `${countryPath('my', 'result')}#s=${encodeDraft(malaysiaModule, gameDraft(state))}`,
  assessment: (state, idPrefix) => (
    <CountryAssessmentColumns
      country={malaysiaModule}
      result={state.result}
      simulationDate={state.date}
      idPrefix={idPrefix}
    />
  ),
  endingAssessment: (state) => (
    <CountryAssessmentColumns
      country={malaysiaModule}
      result={state.result}
      simulationDate={state.date}
      idPrefix="ending-"
    />
  ),
  progressDetail(state, id, t) {
    const pathway = myGame.pathwayOf(state.result, state.timeline, id);
    if (!pathway)
      return <p className={styles.lead}>{t('result.undetermined')}</p>;
    return (
      <>
        <p className={styles.lead}>
          {pathway.title} · {pathwayTitle(pathway, t)}
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('my.game.timeDate')}</dt>
            <dd>{pathway.timeEarliestDate ?? t('result.undetermined')}</dd>
          </div>
          <div>
            <dt>{t('my.game.passValidTo')}</dt>
            <dd>{myGame.currentPass(state).to}</dd>
          </div>
        </dl>
        {pathway.assumptions?.map((assumption) => (
          <p key={assumption} className={styles.lead}>
            {assumption}
          </p>
        ))}
      </>
    );
  },
  visaNotice: myGame.renewalNotice,
  visaPlace: myGame.renewalPlace,
  placeNote(state, place) {
    const to = myGame.currentPass(state).to;
    if (place === 'esd')
      return myGame.isEmployee(state)
        ? t2(
            `就业准证到 ${to}，由公司在这里递交续签。`,
            `Employment Pass valid to ${to}; your employer files renewals here.`,
          )
        : t2(
            '这里只办就业准证。公民配偶准证在移民局办事处续签。',
            'Employment Passes only. The spouse pass is renewed at the immigration office.',
          );
    if (place !== 'visa') return undefined;
    const notice = myGame.renewalNotice(state);
    if (notice) return notice;
    const date = myGame.pathwayOf(
      state.result,
      state.timeline,
      'pr',
    )?.timeEarliestDate;
    return t2(
      `准证到 ${to}。条件满足后可在这里递交永久居留申请${date ? `（年限条件最早 ${date}）` : ''}。`,
      `Pass valid to ${to}. Apply here for permanent residence once you qualify${date ? ` (time requirement from ${date})` : ''}.`,
    );
  },
  loadTownCanvas: () => import('./town-canvas'),
};

export const myShell = createGameShell(myCountry);
