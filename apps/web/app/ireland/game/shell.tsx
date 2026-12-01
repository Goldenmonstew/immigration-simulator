import type { CountryResult } from '@uk-immigration/engine';
import * as ieGame from '@uk-immigration/game/ie';
import type {
  IeColumn,
  IeEffect,
  IeFestival,
  IeOutcome,
  IeState,
  IeTimeline,
} from '@uk-immigration/game/ie';
import { CountryAssessmentColumns } from '../../../components/result-view';
import { isDecisionOutcome, pathwayTitle } from '../../../lib/country-module';
import {
  activeIrelandAnswers,
  createIrelandDraft,
  irelandSteps,
  type IrelandDraft,
} from '../../../lib/ireland-draft';
import {
  irelandModule,
  presentIrelandResult,
} from '../../../lib/ireland-module';
import { encodeDraft } from '../../../lib/share';
import { countryPath } from '../../../lib/site-countries';
import { offeredOnArrival } from '../../game-shell/session';
import { createGameShell } from '../../game-shell/shell';
import type { GameCountry } from '../../game-shell/types';
import styles from '../../uk/game/game.module.css';
import { ieArt, ieAsset, ieStorageKey } from './country';
import * as sound from './sound';

export type IeKinds = {
  timeline: IeTimeline;
  result: CountryResult;
  effect: IeEffect;
  rule: IeColumn;
  decision: IeOutcome;
  festival: IeFestival;
};

const files: Record<string, string> = {
  perch: '/assets/meadow-town/fish/perch.svg',
  roach: '/assets/meadow-town/fish/roach.svg',
  bream: '/assets/meadow-town/fish/bream.svg',
  pike: '/assets/meadow-town/fish/pike.svg',
  'old-boot': '/assets/meadow-town/junk/old-boot.svg',
  'shopping-trolley': '/assets/meadow-town/junk/shopping-trolley.svg',
  'breakfast-tea': '/assets/items/tea.png',
  scone: '/assets/items/biscuits.png',
  chocolates: '/assets/items/cake.png',
  flowers: '/assets/items/flowers.png',
  honey: '/assets/meadow-town/dishes/strawberry-jam.svg',
  'soda-bread': '/assets/items/cake.png',
  'shamrock-cupcake': '/assets/items/cake.png',
  'gorgonzola-sandwich': '/assets/items/meal.png',
  barmbrack: '/assets/items/cake.png',
  colcannon: '/assets/meadow-town/dishes/baked-potato.svg',
  'irish-stew': '/assets/meadow-town/dishes/turnip-soup.svg',
  'fish-pie': '/assets/meadow-town/dishes/fish-and-potatoes.svg',
  'bashed-turnip': '/assets/meadow-town/dishes/turnip-soup.svg',
  'strawberries-cream': '/assets/meadow-town/dishes/strawberry-jam.svg',
  'tomato-soup': '/assets/meadow-town/dishes/corn-soup.svg',
};
/** Ireland's items drawn with the shared CC0 icons. */
export function itemIcon(id: string) {
  const crop = id.replace(/^seed-/, '');
  if (ieArt.crops.includes(crop)) return ieAsset(`/assets/crops/${crop}.png`);
  return ieAsset(files[id] ?? '/assets/indoor/item.png');
}

/**
 * The game timeline as a completed questionnaire for the result page, on the
 * same assessment day as the game's own result.
 */
export function gameDraft(state: IeState): IrelandDraft {
  const answers = ieGame.ieAnswers(
    structuredClone(state.timeline),
    ieGame.assessmentDay(state),
    ieGame.isAbroad(state),
  );
  const draft: IrelandDraft = {
    ...createIrelandDraft(),
    ...answers,
    completed: true,
  };
  // The questionnaire keeps only the answers its pathways ask for.
  return activeIrelandAnswers({
    ...draft,
    step: irelandSteps(draft).at(-1)!.step,
  });
}

/** The game's assessment as the result page shows it. */
export const shownResult = (state: IeState) =>
  presentIrelandResult(structuredClone(state.result), {}, state.locale);

const t = (zhCN: string, en: string) => ({ zhCN, en });

/**
 * The IRP lapsed, or this quarter is the last with a day left to file:
 * say when the last chance is (the card date alone is not enough, as the
 * game skips days), and when the story ends once it has passed.
 */
function renewalNotice(state: IeState) {
  const outlook = ieGame.renewalOutlook(state);
  if (!outlook) return undefined;
  const { expiry, opens, lapsed, lapsesOn } = outlook;
  const what = ieGame.isGep(state)
    ? t('Stamp 4 升级', 'the Stamp 4 upgrade')
    : t('Stamp 4 续期', 'the Stamp 4 renewal');
  if (lapsed || ieGame.filingMissed(state))
    return t(
      `IRP 卡面到期日是 ${expiry}，这一局已经没有能递交${what.zhCN}的时段了。若不递交入籍申请或离开爱尔兰，故事会在 ${lapsesOn} 以身份过期收场。`,
      `Your IRP card expires on ${expiry}, and this game has no time left to file ${what.en}. Unless you apply for citizenship or leave Ireland, the story ends on ${lapsesOn} with the lapsed permission.`,
    );
  const last = ieGame.lastFilingTime(state);
  if (last) {
    const time = `${String(Math.floor(last.minute / 60)).padStart(2, '0')}:${String(last.minute % 60).padStart(2, '0')}`;
    return t(
      `IRP 卡面到期日是 ${expiry}，在线递交窗口 ${opens} 开放；材料齐全、当天评估满足时才会出现${what.zhCN}的按钮。游戏里的日子会跳过，这一局最后可用的时段是 ${last.date}，最晚 ${time} 开始办（移民服务处关门前要一小时办手续）；错过后故事会在 ${lapsesOn} 以身份过期收场。`,
      `Your IRP card expires on ${expiry}; the online window opens on ${opens}, and the button for ${what.en} appears only when the documents are complete and that day’s assessment is met. The game skips days, so the last time in this game is ${last.date}, starting by ${time} at the latest (the office needs an hour before closing); after that the story ends on ${lapsesOn} with the lapsed permission.`,
    );
  }
}

/** Why the GEP holder cannot renew Stamp 1 at the office in this game. */
const stamp1Note = t(
  'Stamp 1 的 IRP 续期要先有 DETE 批出的有效新就业许可（SRC-384 登记常见问题）。就业许可续期可以在码头区和人事部一起向 DETE 递交，但游戏不预设 DETE 的决定，所以 Stamp 1 续期在这一局里办不了；这里能办的是 57 个月满、续期窗口开放后的 Stamp 4 升级。',
  'A Stamp 1 IRP renewal needs a valid new employment permit from DETE first (SRC-384, registration FAQ). You can file the permit renewal with DETE at the Docklands with HR, but the game does not assume DETE’s decision, so the Stamp 1 renewal cannot be made in this game; what this office takes is the Stamp 4 upgrade, once the 57 months are up and the renewal window is open.',
);

// The game assesses the current law only (task 151): its panels show that
// column alone, at full width.
const gameCountry = {
  ...irelandModule,
  policy: {
    ...irelandModule.policy,
    displayedRuleSets: irelandModule.policy.displayedRuleSets.filter(
      (set) => set.kind === 'LAW',
    ),
  },
};

export const ieCountry: GameCountry<IeKinds> = {
  id: 'ie',
  game: ieGame,
  evaluate: (input) => ieGame.ieRules.evaluate(input),
  sound,
  art: ieArt,
  asset: ieAsset,
  storageKey: ieStorageKey,
  money: (value) =>
    `€${value.toLocaleString('en-GB', { maximumFractionDigits: 0 })}`,
  moneySymbol: '€',
  moneyMeter: 20_000,
  stats: ['money', 'mood', 'health', 'english', 'career'],
  ruleColumns: [
    { id: 'stamp', label: 'ie.game.stampColumn' },
    { id: 'nat', label: 'ie.game.natColumn' },
  ],
  outcomeLabel: ({ outcome, earliestDate }, t) =>
    isDecisionOutcome(outcome)
      ? t(`outcome.${outcome}`)
      : t(`country.status.${outcome}`).replace(
          '{date}',
          earliestDate ?? t('result.undetermined'),
        ),
  missingRules(state, id) {
    // Fees and procedure notes do not bar the route.
    const pathway = ieGame.pathwayOf(shownResult(state), state.timeline, id);
    if (pathway?.status === 'FUTURE' || pathway?.status === 'MET')
      return undefined;
    const titles = pathway?.checks
      .filter(
        (check) =>
          check.status !== 'MET' &&
          check.kind === 'requirement' &&
          // The renewal window is a date, shown in the bar itself.
          check.id !== 'IE-IRP-RENEWAL-WINDOW',
      )
      .map((check) => check.title);
    return titles?.length ? [...new Set(titles)] : undefined;
  },
  visaStatus: (state) => ({
    months: ieGame.visaMonthsLeft(state),
    renewed: false,
    // ISD decides a filed renewal after the game (PD-321).
    pending: !!state.timeline.registration.renewalPending,
    expired:
      ieGame.assessmentDay(state) > state.timeline.registration.irpExpiresOn,
    validTo: state.timeline.registration.irpExpiresOn,
  }),
  absences: (state) =>
    state.timeline.trips.map((trip) => ({
      from: trip.departed,
      to: trip.returned,
    })),
  itemIcon,
  diaryText: {
    harvest: { zhCN: '社区菜园收获', en: 'Allotment harvest' },
    catch: { zhCN: '运河船闸钓鱼', en: 'Fishing at the canal lock' },
  },
  resultHref: (state) =>
    `${countryPath('ie', 'result')}#s=${encodeDraft(irelandModule, gameDraft(state))}`,
  assessment: (state, idPrefix) => (
    <CountryAssessmentColumns
      country={gameCountry}
      result={shownResult(state)}
      simulationDate={ieGame.assessmentDay(state)}
      idPrefix={idPrefix}
    />
  ),
  endingAssessment: (state) => (
    <CountryAssessmentColumns
      country={gameCountry}
      result={shownResult(state)}
      simulationDate={ieGame.assessmentDay(state)}
      idPrefix="ending-"
    />
  ),
  progressDetail(state, id, t) {
    const pathway = ieGame.pathwayOf(shownResult(state), state.timeline, id);
    if (!pathway)
      return <p className={styles.lead}>{t('result.undetermined')}</p>;
    return (
      <>
        <p className={styles.lead}>
          {pathway.title} · {pathwayTitle(pathway, t)}
        </p>
        <dl className={styles.facts}>
          <div>
            <dt>{t('ie.game.irpValidTo')}</dt>
            <dd>{state.timeline.registration.irpExpiresOn}</dd>
          </div>
          <div>
            <dt>{t('result.earliest')}</dt>
            <dd>{pathway.earliestDate ?? t('result.undetermined')}</dd>
          </div>
        </dl>
      </>
    );
  },
  visaNotice: renewalNotice,
  // A button only when the office, reached now, takes the renewal or the
  // Stamp 4 upgrade the reminder names (review133-2).
  visaPlace: (state) =>
    offeredOnArrival(ieGame, state, 'visa', ['extend', 'settle'])
      ? 'visa'
      : null,
  placeNote(state, place) {
    if (place !== 'visa') return undefined;
    const { irpExpiresOn: expiry, renewalPending } =
      state.timeline.registration;
    if (renewalPending)
      return t(
        `IRP 到 ${expiry}。续期已在线递交，等待 ISD 决定；游戏不预设结果。`,
        `IRP valid to ${expiry}. The renewal is filed and awaits ISD’s decision; the game assumes no outcome.`,
      );
    const notice = renewalNotice(state);
    const opening = t(
      `IRP 到 ${expiry}；在线递交窗口 ${ieGame.renewalOpens(expiry)} 开放，材料齐全、当天评估满足时才能递交。`,
      `IRP valid to ${expiry}; the online window opens on ${ieGame.renewalOpens(expiry)}, and filing needs complete documents and a met assessment that day.`,
    );
    const first = notice ?? opening;
    return ieGame.isGep(state)
      ? t(`${first.zhCN}${stamp1Note.zhCN}`, `${first.en} ${stamp1Note.en}`)
      : first;
  },
  furnishingNames: ieGame.ieFurnishingNames,
  loadTownCanvas: () => import('./town-canvas'),
};

export const ieShell = createGameShell(ieCountry);
