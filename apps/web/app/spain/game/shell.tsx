import type { CountryResult } from '@uk-immigration/engine';
import * as esGame from '@uk-immigration/game/es';
import type {
  EsColumn,
  EsEffect,
  EsFestival,
  EsOutcome,
  EsState,
  EsTimeline,
} from '@uk-immigration/game/es';
import { CountryAssessmentColumns } from '../../../components/result-view';
import { isDecisionOutcome, pathwayTitle } from '../../../lib/country-module';
import { encodeDraft } from '../../../lib/share';
import { countryPath } from '../../../lib/site-countries';
import {
  activeSpainAnswers,
  createSpainDraft,
  spainSteps,
  type SpainDraft,
} from '../../../lib/spain-draft';
import { presentSpainResult, spainModule } from '../../../lib/spain-module';
import { offeredOnArrival } from '../../game-shell/session';
import { createGameShell } from '../../game-shell/shell';
import type { GameCountry } from '../../game-shell/types';
import styles from '../../uk/game/game.module.css';
import { esArt, esAsset, esStorageKey } from './country';
import * as sound from './sound';

export type EsKinds = {
  timeline: EsTimeline;
  result: CountryResult;
  effect: EsEffect;
  rule: EsColumn;
  decision: EsOutcome;
  festival: EsFestival;
};

const fish = '/assets/meadow-town/fish';
const dishes = '/assets/meadow-town/dishes';
const files: Record<string, string> = {
  llobarro: `${fish}/perch.svg`,
  orada: `${fish}/bream.svg`,
  mujol: `${fish}/roach.svg`,
  sard: `${fish}/tench.svg`,
  anguila: `${fish}/pike.svg`,
  'old-boot': '/assets/meadow-town/junk/old-boot.svg',
  'shopping-trolley': '/assets/meadow-town/junk/shopping-trolley.svg',
  rice: '/assets/items/meal.png',
  oranges: '/assets/items/biscuits.png',
  fartons: '/assets/items/cake.png',
  turron: `${dishes}/dumplings.svg`,
  flowers: '/assets/items/flowers.png',
  roscon: '/assets/items/cake.png',
  bunyols: '/assets/items/biscuits.png',
  'coca-sant-joan': `${dishes}/summer-corn.svg`,
  massapa: '/assets/items/biscuits.png',
  'all-i-pebre': `${dishes}/fish-and-potatoes.svg`,
  'tortilla-de-patatas': `${dishes}/baked-potato.svg`,
  gazpacho: `${dishes}/turnip-soup.svg`,
  'arros-a-banda': `${dishes}/corn-soup.svg`,
  'maduixes-amb-nata': `${dishes}/strawberry-jam.svg`,
};
/** Spain's items drawn with the shared CC0 icons. */
export function itemIcon(id: string) {
  const crop = id.replace(/^seed-/, '');
  if (esArt.crops.includes(crop)) return esAsset(`/assets/crops/${crop}.png`);
  return esAsset(files[id] ?? '/assets/indoor/item.png');
}

/**
 * The game timeline as a completed questionnaire for the result page, with
 * only the answers the chosen routes' questions ask for, as a share link keeps.
 */
export function gameDraft(state: EsState): SpainDraft {
  const date = esGame.assessmentDate(state);
  const draft: SpainDraft = {
    ...createSpainDraft(),
    ...structuredClone(esGame.filingAnswers(state.timeline, date)),
    simulationDate: date,
    completed: true,
  };
  return activeSpainAnswers({ ...draft, step: spainSteps(draft).at(-1)!.step });
}

/** The game's assessment as the result page shows it. */
export const shownResult = (state: EsState) =>
  presentSpainResult(
    structuredClone(esGame.currentResult(state)),
    state.locale,
  );

export const esCountry: GameCountry<EsKinds> = {
  id: 'es',
  game: esGame,
  evaluate: (input) => esGame.esRules.evaluate(input),
  sound,
  art: esArt,
  asset: esAsset,
  storageKey: esStorageKey,
  money: (value) =>
    `€${value.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`,
  moneySymbol: '€',
  moneyMeter: 20_000,
  stats: ['money', 'mood', 'health', 'spanish', 'career'],
  ruleColumns: [
    { id: 'lt', label: 'es.game.ltColumn' },
    { id: 'nat', label: 'es.game.natColumn' },
  ],
  outcomeLabel: ({ outcome, earliestDate }, t) =>
    outcome === 'TIME_ONLY'
      ? t('es.game.timeFuture').replace('{date}', earliestDate!)
      : isDecisionOutcome(outcome)
        ? t(`outcome.${outcome}`)
        : t(`country.status.${outcome}`).replace(
            '{date}',
            earliestDate ?? t('result.undetermined'),
          ),
  missingRules(state, id) {
    const pathway = esGame.pathwayOf(esGame.currentResult(state), id);
    const titles = pathway?.checks
      .filter(
        (check) =>
          pathway.decidedBy?.includes(check.id) && check.status !== 'MET',
      )
      .map((check) => check.title);
    return titles?.length ? [...new Set(titles)] : undefined;
  },
  // An expired card is shown as such through the shared shell's `pending`
  // display; the reminder and fast-forward warning still come, with the card
  // notice. While there is a notice (the card's last office day in this game
  // is today or past), the fast-forward warning shows this season.
  visaStatus: (state) => {
    const to = esGame.currentPermit(state).to!;
    return {
      months: esGame.visaMonthsLeft(state),
      renewed: false,
      validTo: esGame.cardNotice(state) ? state.day.date : to,
      ...(to < state.day.date && { pending: true }),
    };
  },
  absences: (state) =>
    state.timeline.trips.map((trip) => ({
      from: trip.departed,
      to: trip.returned,
    })),
  itemIcon,
  furnishingNames: esGame.esFurnishingNames,
  diaryText: {
    harvest: { zhCN: '街区菜园收获', en: 'Allotment harvest' },
    catch: { zhCN: '防波堤钓鱼', en: 'Fishing off the breakwater' },
  },
  resultHref: (state) =>
    `${countryPath('es', 'result')}#s=${encodeDraft(spainModule, gameDraft(state))}`,
  assessment: (state, idPrefix) => (
    <CountryAssessmentColumns
      country={spainModule}
      result={shownResult(state)}
      simulationDate={esGame.assessmentDate(state)}
      idPrefix={idPrefix}
    />
  ),
  endingAssessment: (state) => (
    <CountryAssessmentColumns
      country={spainModule}
      result={shownResult(state)}
      simulationDate={esGame.assessmentDate(state)}
      idPrefix="ending-"
    />
  ),
  progressDetail(state, id, t) {
    const pathway = esGame.pathwayOf(shownResult(state), id);
    if (!pathway)
      return <p className={styles.lead}>{t('result.undetermined')}</p>;
    return (
      <>
        <p className={styles.lead}>
          {pathway.title} · {pathwayTitle(pathway, t)}
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('es.game.timeDate')}</dt>
            <dd>{pathway.pathwayCompletionDate ?? t('result.undetermined')}</dd>
          </div>
          <div>
            <dt>{t('result.earliest')}</dt>
            <dd>{pathway.earliestDate ?? t('result.undetermined')}</dd>
          </div>
        </dl>
        {id === 'nat' && !state.timeline.steps.filed && (
          <p>{t('es.game.feeOnFiling')}</p>
        )}
      </>
    );
  },
  // As the card's last office day in this game comes or has passed: what can
  // still be filed, and when the story ends.
  visaNotice: esGame.cardNotice,
  // The button walks to where the step the reminder names can be taken now
  // (review133-2): while the card is valid, nationality at the civil
  // registry, which needs no appointment; long-term residence needs a cita
  // previa at the library first, then the filing at the immigration office,
  // both before it closes today.
  visaPlace(state) {
    const valid = esGame.currentPermit(state).to! >= state.day.date;
    if (valid && offeredOnArrival(esGame, state, 'bureau', ['naturalise']))
      return 'bureau';
    if (!esGame.fileableToday(state, 'lt')) return null;
    return state.flags.includes('cita-booked')
      ? offeredOnArrival(esGame, state, 'visa', ['settle'])
        ? 'visa'
        : null
      : offeredOnArrival(esGame, state, 'library', ['cita-previa'])
        ? 'library'
        : null;
  },
  visaVisitLabels: {
    bureau: 'es.game.visaVisitBureau',
    library: 'es.game.visaVisitLibrary',
  },
  placeNote(state, place) {
    if (place !== 'visa') return;
    const to = esGame.currentPermit(state).to!;
    const lt = esGame.pathwayOf(esGame.currentResult(state), 'lt')?.status;
    const cita =
      lt === 'MET' &&
      !state.flags.includes('cita-booked') &&
      !esGame.ltFilingClosed(state)
        ? {
            zhCN: '长期居留的条件已满足：先在图书馆抢一个 cita previa。',
            en: 'You meet the long-term residence conditions: book a cita previa at the library first.',
          }
        : undefined;
    const card = esGame.cardNotice(state) ?? {
      zhCN: `居留卡有效期至 ${to}。游戏不办理临时居留续期，到期前请递交长期居留或入籍申请。`,
      en: `Your residence card is valid until ${to}. The game does not renew temporary permits, so apply for long-term residence or nationality before then.`,
    };
    return cita
      ? { zhCN: `${card.zhCN}${cita.zhCN}`, en: `${card.en} ${cita.en}` }
      : card;
  },
  loadTownCanvas: () => import('./town-canvas'),
};

export const esShell = createGameShell(esCountry);
