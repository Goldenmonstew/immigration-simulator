import { beforeAll, expect, test } from 'vitest';
import { evaluateGermanyFull } from '@uk-immigration/engine';
import { germanyFull2026_11 } from '@uk-immigration/policy-data';
import * as de from '../src/packs/de';

type State = ReturnType<typeof de.newGame>;
const values = germanyFull2026_11.values;

beforeAll(async () => {
  for (const { id } of de.characters) await de.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = de.resolve(state, de.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(de.sleep(settle(state)));
  return state;
}
/** Sleep on to the first day of the next quarter. */
function quarterLater(from: State) {
  let next = from;
  for (let i = 0; i < 12 && next.date === from.date; i++)
    next = settle(de.sleep(next));
  return next;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(de.tick(state, minute - state.day.minute));
  return settle(de.enter(state, place));
}
const pathway = (state: State, column: de.DeColumn) =>
  de.pathwayOf(state.result, state.timeline, column)!;
const ids = (state: State, place: string) =>
  de.activities(state, place).map(({ id }) => id);
/** B1 and a Leben in Deutschland result, as the exams record them. */
function certified(state: State, correct = 20) {
  state.timeline.common.provenGerman = 'B1';
  state.timeline.citizenship.germanEvidence = 'B1';
  state.timeline.common.orientationScore = correct;
  state.timeline.citizenship.knowledge = { kind: 'lid', correct };
  state.flags.push('german-b1');
  state.result = de.deRules.evaluate(state);
  return state;
}

test('each character opens on their own spring morning with a German timeline', () => {
  const card = de.newGame('bluecard', 5, 'en');
  expect(de.currentEvent(card)?.id).toBe('opening-bluecard');
  expect([card.date, card.quarter, card.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(card.stats).toEqual({
    money: 15_000,
    mood: 64,
    health: 72,
    german: 36,
    career: 32,
  });
  expect(de.resolve(card, 'walk').stats.mood).toBe(68);

  const spouse = de.newGame('spouse', 5, 'en');
  expect(de.currentEvent(spouse)?.id).toBe('opening-spouse');
  expect(de.townsfolk(spouse).map((npc) => npc.id)).toContain('lena');
  expect(de.townsfolk(card).map((npc) => npc.id)).not.toContain('lena');
  expect(de.townsfolk(card).filter((npc) => !npc.characters)).toHaveLength(8);
  expect(de.visaMonthsLeft(card)).toBe(34);
  expect(de.visaMonthsLeft(spouse)).toBe(23);
});

test('the German rules engine assesses each route and sets the progress bars', () => {
  const card = de.newGame('bluecard', 5, 'zh-CN');
  expect(card.result.columns[0].id).toBe(germanyFull2026_11.ruleSetId);
  expect(card.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'DE-R03',
    'DE-R07',
  ]);
  // 27 months of Blue Card work without B1 (SRC-100 § 18c Abs. 2).
  expect(de.progress(card).settle).toEqual({
    outcome: 'NOT_MET',
    earliestDate: '2027-05-01',
    percent: 49,
  });
  // Five years of residence from 2025-01-15 (SRC-101 § 10 Abs. 1), past the
  // end of the card, which the engine takes as renewed on time.
  expect(de.progress(card).nat).toEqual({
    outcome: 'NOT_MET',
    earliestDate: '2030-01-15',
    percent: 22,
  });

  const spouse = de.newGame('spouse', 5, 'zh-CN');
  expect(spouse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'DE-R04',
    'DE-R08',
  ]);
  // Three years on the family permit (SRC-100 § 28 Abs. 2) and three years'
  // residence with two years' marriage (SRC-101 § 9).
  expect(de.progress(spouse).settle).toMatchObject({
    outcome: 'NOT_MET',
    earliestDate: '2027-03-01',
  });
  expect(de.progress(spouse).nat).toMatchObject({
    outcome: 'NOT_MET',
    earliestDate: '2027-03-01',
  });
});

test('the B1 exam and the Leben in Deutschland test go into the assessment', () => {
  const weekend = nextDay(settle(de.newGame('bluecard', 5, 'en')));
  expect(weekend.day.kind).toBe('weekend');
  weekend.stats.german = 50;
  const college = visit(weekend, 'college', 600);
  expect(ids(college, 'college')).toEqual(
    expect.arrayContaining(['exam', 'orientation-test']),
  );
  // 50 points answer 16 questions: enough for settlement, not naturalisation.
  const tested = de.doActivity(college, 'orientation-test');
  expect(tested.stats.money).toBe(
    college.stats.money - values.externalOrientationFee.value,
  );
  expect(tested.timeline.common.orientationScore).toBe(16);
  expect(tested.timeline.citizenship.knowledge).toEqual({
    kind: 'lid',
    correct: 16,
  });
  const check = (state: State, column: de.DeColumn, id: string) =>
    pathway(state, column).checks.find((c) => c.id === id)!.status;
  expect(check(tested, 'settle', 'DE-C09')).toBe('MET');
  expect(check(tested, 'nat', 'DE-C51')).toBe('NOT_MET');

  const failed = de.doActivity(college, 'exam');
  expect(failed.timeline.common.provenGerman).toBe('A2');
  expect([failed.pendingEvent, ...failed.eventQueue]).toContain(
    'system-exam-failed',
  );
  const ready = structuredClone(college);
  ready.stats.german = 60;
  const passed = de.doActivity(ready, 'exam');
  expect(passed.timeline.common.provenGerman).toBe('B1');
  expect(passed.timeline.citizenship.germanEvidence).toBe('B1');
  expect(ids(passed, 'college')).not.toContain('exam');
  // With B1 the Blue Card needs 21 months (SRC-100 § 18c Abs. 2 Satz 3).
  expect(de.progress(passed).settle).toMatchObject({
    earliestDate: '2026-11-01',
  });
});

test('the spring festival is May Day on the market square, with Bratwurst and a diary flag', () => {
  const state = nextDay(nextDay(de.newGame('bluecard', 5, 'en')));
  expect([state.day.kind, state.day.date, state.day.festival]).toEqual([
    'special',
    '2026-05-01',
    'maifest',
  ]);
  const square = visit(state, 'green', 600);
  expect(ids(square, 'green')).toEqual(['festival', 'maibaum']);
  const maypole = de.doActivity(square, 'maibaum');
  expect(maypole.inventory.bratwurst).toBe(1);
  expect(maypole.flags).toContain('visited-festival:maifest');
  expect(de.shop(maypole, 'green').map(({ id }) => id)).toEqual(['bratwurst']);
});

test('home visits are unpaid: quarter-end pay drops by the months abroad, as employment does', () => {
  const settlements = (state: State) =>
    state.log
      .filter(({ kind }) => kind === 'quarter')
      .slice(-2)
      .map(({ statDeltas }) => statDeltas!.money!);
  for (const [id, annual] of [
    ['bluecard', 64_000],
    ['spouse', 22_000],
  ] as const) {
    const start = quarterLater(quarterLater(settle(de.newGame(id, 4, 'en'))));
    const station = visit(start, 'station', 600);
    expect(station.day.date).toBe('2026-09-15');
    // Back on 2026-12-15: the trip months ending 15 Oct and 15 Nov are
    // settled this quarter, the one ending 15 Dec the next.
    const away = settle(de.doActivity(station, 'travel-3'));
    const stayed = quarterLater(quarterLater(station));
    expect([away.date, stayed.date]).toEqual(['2027-03-01', '2027-03-01']);
    const [first, second] = settlements(stayed);
    const [awayFirst, awaySecond] = settlements(away);
    expect(first - awayFirst).toBeCloseTo(annual / 6);
    expect(second - awaySecond).toBeCloseTo(annual / 12);
    if (id === 'bluecard')
      expect(away.timeline.blueCardEmploymentMonths).toBe(
        stayed.timeline.blueCardEmploymentMonths! - 3,
      );
  }
});

/**
 * A home visit from a given day against staying put: per-quarter differences
 * in the quarter-end settlement, and the Blue Card employment months lost.
 */
function tripAgainstStaying(
  id: string,
  quarterStart: string,
  dayDate: string,
  months: 1 | 3 | 6,
) {
  const state = settle(de.newGame(id, 4, 'en'));
  state.date = quarterStart;
  state.day.date = dayDate;
  state.result = de.deRules.evaluate(state);
  const station = visit(state, 'station', 600);
  const away = settle(de.doActivity(station, `travel-${months}`));
  let stayed = station;
  while (stayed.date < away.date) stayed = quarterLater(stayed);
  const settlements = (state: State) =>
    state.log
      .filter(({ kind }) => kind === 'quarter')
      .map(({ statDeltas }) => statDeltas!.money!);
  const kept = settlements(stayed);
  return {
    lost: settlements(away).map((money, i) => kept[i] - money),
    cardMonths:
      (stayed.timeline.blueCardEmploymentMonths ?? 0) -
      (away.timeline.blueCardEmploymentMonths ?? 0),
  };
}
const monthsOfPay = (annual: number, lost: number[]) =>
  lost.map((money) => Math.round((money * 12) / annual));

test('a trip is unpaid for its own length, shared out over the quarters it spans', () => {
  // Out 2028-03-18, back 2028-06-18: the trip months ending 18 April and
  // 18 May are settled in the first quarter, the one ending 18 June in the
  // second, so two and one, not three and one.
  const three = tripAgainstStaying('bluecard', '2028-03-01', '2028-03-18', 3);
  expect(monthsOfPay(64_000, three.lost)).toEqual([2, 1]);
  expect(three.cardMonths).toBe(3);
  // Six months to 2028-09-18: two, three and one.
  const six = tripAgainstStaying('bluecard', '2028-03-01', '2028-03-18', 6);
  expect(monthsOfPay(64_000, six.lost)).toEqual([2, 3, 1]);
  expect(six.cardMonths).toBe(6);
  // Six months from 2028-01-15: one, three and two; a quarter never settles
  // more than its three months.
  const winter = tripAgainstStaying('bluecard', '2027-12-01', '2028-01-15', 6);
  expect(monthsOfPay(64_000, winter.lost)).toEqual([1, 3, 2]);
  expect(winter.cardMonths).toBe(6);
  // One month from 2028-05-20 ends on 20 June, in the next quarter.
  const one = tripAgainstStaying('bluecard', '2028-03-01', '2028-05-20', 1);
  expect(monthsOfPay(64_000, one.lost)).toEqual([0, 1]);
  expect(one.cardMonths).toBe(1);
  // Mateo's pay follows the same months.
  const mateo = tripAgainstStaying('spouse', '2027-03-01', '2027-03-18', 3);
  expect(monthsOfPay(22_000, mateo.lost)).toEqual([2, 1]);
});

test('a trip month ending on the first day of a quarter is settled in that quarter', () => {
  // A normal start, seed 4: sleep to the May Day holiday and leave for a month.
  let state = settle(de.newGame('bluecard', 4, 'en'));
  for (let i = 0; i < 3 && state.day.date < '2026-05-01'; i++)
    state = nextDay(state);
  expect(state.day.date).toBe('2026-05-01');
  const station = visit(state, 'station', 600);
  const away = settle(de.doActivity(station, 'travel-1'));
  // Back on 2026-06-01, the first day of summer: the month is summer's.
  expect(away.timeline.trips).toEqual([
    { departed: '2026-05-01', returned: '2026-06-01' },
  ]);
  const stayed = quarterLater(station);
  expect([away.date, stayed.date]).toEqual(['2026-06-01', '2026-06-01']);
  const cardMonths = (state: State) =>
    state.timeline.blueCardEmploymentMonths ?? 0;
  expect(cardMonths(away)).toBe(cardMonths(stayed));
  const [awaySummer, stayedSummer] = [quarterLater(away), quarterLater(stayed)];
  const settlements = (state: State) =>
    state.log
      .filter(({ kind }) => kind === 'quarter')
      .map(({ statDeltas }) => statDeltas!.money!);
  const kept = settlements(stayedSummer);
  const lost = settlements(awaySummer).map((money, i) => kept[i] - money);
  // Spring is paid in full, summer a month short, as the Blue Card months.
  expect(monthsOfPay(64_000, lost)).toEqual([0, 1]);
  expect(lost[1]).toBeCloseTo(64_000 / 12);
  expect(cardMonths(stayedSummer) - cardMonths(awaySummer)).toBe(1);
});

test('a quarter of Blue Card work counts, months abroad do not, and a save round trip continues', () => {
  const start = settle(de.newGame('bluecard', 21, 'en'));
  expect(quarterLater(start).timeline.blueCardEmploymentMonths).toBe(16);
  const station = visit(start, 'station', 600);
  // The month abroad runs to the end of the quarter, then returns home.
  const state = settle(de.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  expect(state.timeline.mobility.titles[0].trips).toEqual([
    {
      departed: '2026-03-10',
      returned: '2026-04-10',
      nonTemporary: false,
      exception: 'none',
    },
  ]);
  expect([state.date, state.quarter]).toEqual(['2026-06-01', 3]);
  expect(state.timeline.blueCardEmploymentMonths).toBe(15);
  expect(
    pathway(state, 'settle').checks.find(({ id }) => id === 'DE-C63-current')
      ?.status,
  ).toBe('MET');
  const restored: State = JSON.parse(JSON.stringify(state));
  const played = quarterLater(state);
  expect(played.date).toBe('2026-09-01');
  expect(played.timeline.blueCardEmploymentMonths).toBe(18);
  expect(quarterLater(restored)).toEqual(played);
});

test('housing has no invented local minimum, so the office checks the local standard', () => {
  for (const { id } of de.characters)
    expect(de.newGame(id, 5, 'en').timeline.common.housing).toEqual({
      usableM2: 48,
      qualityAndOccupancyConfirmed: true,
    });
  const state = certified(settle(de.newGame('bluecard', 5, 'en')));
  state.date = '2026-12-01';
  state.timeline.blueCardEmploymentMonths = 22;
  state.result = de.deRules.evaluate(state);
  const settlement = pathway(state, 'settle');
  // Without a local minimum the engine leaves housing pending (PD-348).
  expect(settlement.status).toBe('UNKNOWN');
  expect(settlement.checks.find(({ id }) => id === 'DE-C10')!.status).toBe(
    'UNKNOWN',
  );
  expect(de.officePending(state)).toEqual(['DE-C03', 'DE-C10']);
  const apply = de
    .activities(visit(state, 'visa', 600), 'visa')
    .find(({ id }) => id === 'settle')!;
  expect(apply.label.en).toContain('local housing standard');
  expect(apply.note?.en).toContain('PD-348');
  // The office assesses the livelihood; the game does not presume it (PD-341).
  expect(settlement.checks.find(({ id }) => id === 'DE-C03')!.status).toBe(
    'UNKNOWN',
  );
  expect(apply.label.en).toContain('the household livelihood');
  expect(apply.note?.en).toContain('PD-341');
});

test('settling uses the engine’s assessment and the scheduled fee', () => {
  const state = certified(settle(de.newGame('bluecard', 5, 'en')));
  state.date = '2026-12-01';
  state.timeline.blueCardEmploymentMonths = 22;
  state.result = de.deRules.evaluate(state);
  // Everything but the livelihood and the local housing standard, which the
  // office assesses, is met (see the housing test).
  expect(de.officePending(state)).toEqual(['DE-C03', 'DE-C10']);
  const office = visit(state, 'visa', 600);
  const apply = de
    .activities(office, 'visa')
    .find(({ id }) => id === 'settle')!;
  const fee = values.settlementFees.value.general;
  expect(
    evaluateGermanyFull({
      ...state.timeline,
      simulationDate: state.date,
      locale: 'en',
    }).columns[0].pathways[0].checks.find(({ id }) => id === 'DE-C65')!
      .explanation,
  ).toContain(`€${fee.toFixed(2)}`);
  expect(apply.label.en).toContain(`€${fee}`);
  const ended = de.doActivity(office, 'settle');
  expect(ended.ending).toBe('settled');
  expect(ended.stats.money).toBe(office.stats.money - fee);
  expect(de.narrative(ended).at(-1)).toEqual(
    de.characterOf('bluecard').settlement,
  );

  state.stats.money = fee - 1;
  expect(ids(visit(state, 'visa', 600), 'visa')).not.toContain('settle');
});

test('a year without a published Blue Card pay threshold leaves that check to the office too', () => {
  const state = certified(settle(de.newGame('bluecard', 5, 'en')));
  state.date = '2028-03-01';
  state.timeline.blueCardEmploymentMonths = 25;
  state.result = de.deRules.evaluate(state);
  const settlement = pathway(state, 'settle');
  expect(settlement.status).toBe('UNKNOWN');
  expect(settlement.checks.find(({ id }) => id === 'DE-C21-pay')!.status).toBe(
    'UNKNOWN',
  );
  expect(de.officePending(state)).toEqual(['DE-C03', 'DE-C10', 'DE-C21-pay']);
  expect(de.progress(state).settle).toEqual({
    outcome: 'UNKNOWN',
    percent: 100,
  });
  const office = visit(state, 'visa', 600);
  const apply = de
    .activities(office, 'visa')
    .find(({ id }) => id === 'settle')!;
  expect(apply.label.en).toContain(
    'the local housing standard and this year’s Blue Card pay threshold',
  );
  expect(apply.note?.en).toContain('PD-350');
  // Any other open requirement keeps the window closed.
  state.timeline.common.orientationScore = undefined;
  state.timeline.citizenship.knowledge = { kind: 'none' };
  state.result = de.deRules.evaluate(state);
  expect(de.officePending(state)).toBeUndefined();
  expect(ids(visit(state, 'visa', 600), 'visa')).not.toContain('settle');
});

test('applying for naturalisation ends with the naturalisation text', () => {
  const state = certified(settle(de.newGame('spouse', 5, 'zh-CN')));
  state.date = '2027-03-01';
  state.result = de.deRules.evaluate(state);
  // Settlement waits only for the office's livelihood assessment.
  expect(de.officePending(state)).toEqual(['DE-C03']);
  expect(pathway(state, 'nat').status).toBe('MET');
  const office = visit(state, 'bureau', 600);
  const fee = values.naturalisationFees.value.standard;
  const ended = de.doActivity(office, 'naturalise');
  expect(ended.ending).toBe('settled');
  expect(ended.stats.money).toBe(office.stats.money - fee);
  const text = de.narrative(ended).at(-1)!;
  expect(text.zhCN).toContain('入籍申请递进了入籍科');
  expect(text).not.toEqual(de.characterOf('spouse').settlement);
  expect(ended.log.find(({ kind }) => kind === 'ending')?.text).toEqual(text);
});

/** The Blue Card at the office in March 2028, ten months before it ends. */
function onWorkday(dayDate: string, id = 'bluecard') {
  const state = settle(de.newGame(id, 5, 'en'));
  state.date = `${dayDate.slice(0, 7)}-01`;
  state.day.date = dayDate;
  state.result = de.deRules.evaluate(state);
  return state;
}
function beforeExpiry(dayDate = '2028-03-14') {
  return visit(onWorkday(dayDate), 'visa', 600);
}

test('a Blue Card extension is filed, not granted: the card continues under § 81 Abs. 4', () => {
  const fee = values.extensionFee.value;
  // More than the game's window (12 months) before the card ends.
  expect(ids(beforeExpiry('2027-12-14'), 'visa')).not.toContain('extend');
  const office = beforeExpiry();
  expect(de.visaMonthsLeft(office)).toBe(10);
  const extend = de
    .activities(office, 'visa')
    .find(({ id }) => id === 'extend')!;
  expect(extend.label.en).toContain(`€${fee}`);
  // For naturalisation the waiting period is lawful residence; only holding
  // the title on the day rests on § 81 Abs. 4 (PD-124).
  expect(extend.note?.zhCN).toContain('审理期间按合法居留计入入籍年限');
  expect(extend.note?.zhCN).not.toContain('取决于延期最终获批');
  const filed = de.doActivity(office, 'extend');
  expect(filed.stats.money).toBe(office.stats.money - fee);
  // Only the application is recorded, on the day; no new card or date.
  expect(filed.timeline.permits).toEqual([
    {
      kind: 'blue-card',
      from: '2025-01-15',
      to: '2029-01-14',
      renewing: true,
    },
  ]);
  expect(filed.timeline.mobility.titles).toHaveLength(1);
  expect(filed.timeline.mobility.titles[0].continuingUnder81).toBe(true);
  expect(filed.timeline.mobility.blueCard!.applicationOn).toBe('2028-03-14');
  expect(filed.log.at(-1)?.renewalValidTo).toBeUndefined();
  expect(ids(filed, 'visa')).not.toContain('extend');
  // The quarter is assessed from its first day: the application joins next quarter.
  expect(de.timelineOn(filed.timeline, filed.date)).toEqual(office.timeline);
  const next = quarterLater(filed);
  expect(de.timelineOn(next.timeline, next.date).permits[0].renewing).toBe(
    true,
  );
  // With too little money for the fee there is no application.
  const poor = structuredClone(office);
  poor.stats.money = fee - 1;
  expect(ids(poor, 'visa')).not.toContain('extend');
});

test('while the extension is pending the card does not lapse', () => {
  let state = de.doActivity(beforeExpiry('2028-12-14'), 'extend');
  for (let i = 0; i < 6 && state.date < '2029-03-01'; i++)
    state = nextDay(state);
  expect(state.date).toBe('2029-03-01');
  expect(state.ending).toBeUndefined();
  expect(de.visaMonthsLeft(state)).toBe(0);
  const checks = pathway(state, 'settle').checks;
  expect(checks.find(({ id }) => id === 'DE-C63-current')!.status).toBe('MET');
});

test('once the extension is filed, the permit-date card no longer comes home', () => {
  /** Due at home today, as a drawn card would be; go out and come back. */
  const homeCard = (state: State) => {
    state = settle(state);
    state.firedEvents = state.firedEvents.filter(
      (id) => id !== 'bc-permit-date',
    );
    state.day.deliveries.push({
      eventId: 'bc-permit-date',
      channel: 'place:home',
    });
    return visit(visit(state, 'station', 600), 'home', 660).firedEvents;
  };
  // Without an application the card arrives ten months before expiry.
  expect(homeCard(beforeExpiry())).toContain('bc-permit-date');
  const filed = de.doActivity(beforeExpiry(), 'extend');
  expect(homeCard(filed)).not.toContain('bc-permit-date');
  // Filed, home, then past the card's own date.
  let later = de.doActivity(beforeExpiry('2028-12-14'), 'extend');
  for (let i = 0; i < 6 && later.date < '2029-03-01'; i++)
    later = nextDay(later);
  expect(later.date).toBe('2029-03-01');
  expect(de.visaMonthsLeft(later)).toBe(0);
  expect(homeCard(later)).not.toContain('bc-permit-date');
});

test('time running out with the extension pending says which applications were never filed', () => {
  let state = settle(de.doActivity(beforeExpiry(), 'extend'));
  for (let i = 0; i < 45 && !de.isOver(state); i++) state = quarterLater(state);
  // Forty quarters from 2028-03-01: the card date passed long ago, the
  // application is still pending, and nothing else was filed.
  expect([state.ending, state.date]).toEqual(['timeout', '2038-03-01']);
  expect(de.extensionPending(state)).toBe(true);
  const text = de.narrative(state).at(-1)!;
  expect(text.zhCN).not.toContain('申请材料还在抽屉里');
  expect(text.zhCN).toContain('定居和入籍申请都还没有递交');
  expect(text.zhCN).toContain('2028-03-14');
  expect(text.en).toContain('never applied for settlement or naturalisation');
  expect(text.en).toContain('filed on 2028-03-14 is still pending');
});

test('after five years under the pending extension, naturalisation waits only for the office', () => {
  const filed = certified(de.doActivity(beforeExpiry(), 'extend'));
  filed.date = '2030-03-01';
  filed.day.date = '2030-03-12';
  filed.result = de.deRules.evaluate(filed);
  const nat = pathway(filed, 'nat');
  // Whether the waiting period counts depends on the renewal (PD-124).
  expect(nat.status).toBe('UNKNOWN');
  expect(de.officePending(filed, 'nat')).toEqual(['DE-C55']);
  expect(de.progress(filed).nat.percent).toBe(100);
  const bureau = visit(filed, 'bureau', 600);
  const apply = de
    .activities(bureau, 'bureau')
    .find(({ id }) => id === 'naturalise')!;
  expect(apply.label.zhCN).toContain('入籍时的持证情况待入籍机关核对');
  expect(apply.label.en).toContain(
    'holding a title on the day of naturalisation to be checked by the office',
  );
  // The office checks DE-C55; the game does not claim it is the only reason.
  expect(apply.note?.zhCN).toContain(
    '居住与入籍时的持证这一项待确认，由主管机关核对',
  );
  expect(apply.note?.zhCN).toContain('延期审理期间按合法居留计入入籍年限');
  expect(apply.note?.zhCN).not.toContain('能否计入');
  expect(apply.note?.en).toContain('PD-124');
  const ended = de.doActivity(bureau, 'naturalise');
  expect(ended.ending).toBe('settled');
  expect(de.narrative(ended).at(-1)!.en).toContain('naturalisation');
  // Without the pending extension that check is not left to the office.
  const lapsed = structuredClone(filed);
  delete lapsed.timeline.permits[0].renewing;
  lapsed.result = de.deRules.evaluate(lapsed);
  expect(de.officePending(lapsed, 'nat')).toBeUndefined();
});

test('without an application in, no trip skips the last workday before the card ends', () => {
  const trips = (state: State) =>
    ids(visit(state, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    );
  // Back on 2028-10-12, the 2028-12 quarter's workday (12 Dec) is before
  // 14 Jan; back on 2028-12-12, play resumes on 2029-03-01, after it.
  const card = onWorkday('2028-09-12');
  expect(trips(card)).toEqual(['travel-1']);
  const note = de
    .activities(visit(card, 'station', 600), 'station')
    .find(({ id }) => id === 'travel-1')!.note!;
  expect(note.zhCN).toContain('回国那一季的工作日');
  // Once the extension is filed, the card continues while it is decided.
  const filed = de.doActivity(visit(card, 'visa', 600), 'extend');
  expect(trips(filed)).toEqual(['travel-1', 'travel-3']);
  // Mateo's family permit ends 2028-02-29.
  expect(trips(onWorkday('2027-09-14', 'spouse'))).toEqual(['travel-1']);
});

test('the lapse ending mentions the Blue Card extension only for Jiahe', () => {
  const ending = (id: string) => {
    let state = settle(de.newGame(id, 5, 'zh-CN'));
    de.currentPermit(state).to = '2026-04-30';
    for (let i = 0; i < 6 && !de.isOver(state); i++) state = nextDay(state);
    return de.narrative(state).at(-1)!;
  };
  expect(ending('bluecard').zhCN).toContain('递交蓝卡延期申请');
  expect(ending('bluecard').en).toContain('extend your Blue Card');
  expect(ending('spouse').zhCN).not.toContain('蓝卡');
});

test('the review letter is not sent when pay is already at or above its raise', () => {
  /** The letter on the doormat this morning, read at home. */
  const letter = (gross: number) => {
    const state = settle(de.newGame('bluecard', 5, 'en'));
    // The letter's own conditions: the second year and a career of 40.
    state.year = 2;
    state.stats.career = 45;
    state.timeline.mobility.blueCard!.countableAnnualGross = gross;
    state.day.deliveries.push({ eventId: 'bc-review', channel: 'letter' });
    return de.readMail(state).pendingEvent;
  };
  expect(letter(64_000)).toBe('bc-review');
  // After two promotions (×1.04 each) pay is above the letter's €68,000.
  expect(letter(69_222)).toBeUndefined();
  expect(letter(68_000)).toBeUndefined();
});

test('a review letter held back by a trip is dropped once a promotion pays more', () => {
  /** The letter is due later this quarter when the player leaves for a month. */
  const trip = (career: number) => {
    const state = settle(de.newGame('bluecard', 5, 'en'));
    state.year = 2;
    state.stats.career = career;
    state.flags.push('promotion-50');
    state.timeline.mobility.blueCard!.countableAnnualGross = 66_560;
    state.eventQueue.push('bc-review');
    return settle(de.doActivity(visit(state, 'station', 600), 'travel-1'));
  };
  // The promotion at 75 career, at the quarter's end, pays above €68,000:
  // the letter would sit unread in the mailbox.
  const promoted = trip(80);
  expect(promoted.trip).toBeUndefined();
  expect(promoted.timeline.mobility.blueCard!.countableAnnualGross).toBe(
    69_222,
  );
  expect(de.mailbox(promoted)).not.toContain('bc-review');
  expect(promoted.eventQueue).not.toContain('bc-review');
  expect(promoted.flags).not.toContain('travel-deferred:bc-review');
  // Without the promotion the letter is waiting at home and can be read.
  const waiting = trip(60);
  expect(waiting.timeline.mobility.blueCard!.countableAnnualGross).toBe(66_560);
  expect(de.mailbox(waiting)).toContain('bc-review');
  const read = settle(de.readMail(waiting));
  expect(read.timeline.mobility.blueCard!.countableAnnualGross).toBe(68_000);
});

test('letters held back by a trip that no longer apply on the return are dropped', () => {
  const away = (id: string, setup: (state: State) => void) => {
    const state = settle(de.newGame('bluecard', 5, 'en'));
    setup(state);
    state.eventQueue.push(id);
    const back = settle(
      de.doActivity(visit(state, 'station', 600), 'travel-1'),
    );
    expect(back.trip).toBeUndefined();
    return back;
  };
  // The tax return letter is a spring card: the trip runs into summer.
  const tax = away('de-tax-return', (state) => {
    state.quarter = 2;
  });
  expect(tax.quarter).not.toBe(2);
  expect(de.mailbox(tax)).not.toContain('de-tax-return');
  expect(tax.eventQueue).not.toContain('de-tax-return');
  expect(tax.flags).not.toContain('travel-deferred:de-tax-return');
  // The review needs a career of 40, and the quarter's end takes one point.
  const review = away('bc-review', (state) => {
    state.year = 2;
    state.stats.career = 40;
  });
  expect(review.stats.career).toBeLessThan(40);
  expect(de.mailbox(review)).not.toContain('bc-review');
  expect(review.flags).not.toContain('travel-deferred:bc-review');
});

test('the annual review never lowers the Blue Card salary', () => {
  const review = (gross: number) => {
    const state = settle(de.newGame('bluecard', 5, 'en'));
    state.timeline.mobility.blueCard!.countableAnnualGross = gross;
    state.pendingEvent = 'bc-review';
    return de.resolve(state, 'thanks').timeline.mobility.blueCard!
      .countableAnnualGross;
  };
  // After two promotions (×1.04 each) the letter's raise must not cut pay.
  expect(review(69_222)).toBe(69_222);
  expect(review(64_000)).toBe(68_000);
});

test('the annual review raise applies from this quarter, as the letter says', () => {
  const state = settle(de.newGame('bluecard', 5, 'en'));
  state.pendingEvent = 'bc-review';
  const letter = de.currentEvent(state)!;
  expect(letter.text.zhCN).toContain('从本季度起');
  expect(letter.text.en).toContain('from this quarter');
  expect(JSON.stringify(letter)).not.toMatch(/明年|next year/);
  const raised = de.resolve(state, 'thanks');
  // The quarter is assessed and paid on the new salary.
  expect(raised.timeline.mobility.blueCard!.countableAnnualGross).toBe(68_000);
  const unraised = structuredClone(raised);
  unraised.timeline.mobility.blueCard!.countableAnnualGross = 64_000;
  expect(
    quarterLater(raised).stats.money - quarterLater(unraised).stats.money,
  ).toBe((68_000 - 64_000) / 4);
});

test('the registration certificate says the address stays registered throughout', () => {
  const ward = visit(de.newGame('bluecard', 5, 'en'), 'ward', 600);
  const certificate = de
    .activities(ward, 'ward')
    .find(({ id }) => id === 'ward-certificate')!;
  expect(certificate.note?.zhCN).toContain('本局住址一直按已登记计');
  expect(certificate.note?.en).toContain(
    'your address counts as registered throughout',
  );
});

test('the diary casts a line on the Lindenkanal, not at a pond', () => {
  const bank = visit(de.newGame('bluecard', 5, 'en'), 'pond', 600);
  const cast = de.fish(bank, false);
  expect(cast.log.at(-1)).toMatchObject({
    id: 'fishing',
    text: { zhCN: '在林登运河抛竿', en: 'Cast at the Lindenkanal' },
  });
  expect(JSON.stringify(de.narrative(cast))).not.toMatch(/池塘|pond/);
});

test('an expired permit ends the story and the ending assessment shows it', () => {
  let state = settle(de.newGame('spouse', 5, 'en'));
  de.currentPermit(state).to = '2026-04-30';
  for (let i = 0; i < 6 && !de.isOver(state); i++) state = nextDay(state);
  expect(state.ending).toBe('overstayed');
  const checks = state.result.columns[0].pathways.flatMap((p) => p.checks);
  const status = (id: string) => checks.find((c) => c.id === id)?.status;
  expect(status('DE-C63-current')).toBe('NOT_MET');
  expect(status('DE-C47')).toBe('NOT_MET');
  for (const pathway of state.result.columns[0].pathways)
    expect(pathway.status).toBe('NOT_MET');
});

test('a save from before the livelihood question changed is restored as not yet assessed (review126-3 #1)', () => {
  for (const id of ['bluecard', 'spouse']) {
    const timeline = structuredClone(de.newGame(id, 5, 'en').timeline);
    const common = { ...timeline.common, livelihoodConfirmed: true };
    delete common.livelihoodAuthority;
    const saved = { ...timeline, common };
    const restored = de.restoreTimeline(id, saved);
    expect(restored.common.livelihoodAuthority).toBe('pending');
    expect(restored.common).not.toHaveProperty('livelihoodConfirmed');
    expect(restored).toEqual(timeline);
    // A current save is left as it is.
    expect(de.restoreTimeline(id, timeline)).toBe(timeline);
  }
});

test('a save from before the § 35a question is restored with no withdrawal or finding, as a new game (task 140)', () => {
  for (const id of ['bluecard', 'spouse']) {
    const state = de.newGame(id, 5, 'en');
    const nat = de.pathwayOf(state.result, state.timeline, 'nat');
    expect(nat?.checks.find((c) => c.id === 'DE-C53-bar')?.status).toBe('MET');
    const timeline = structuredClone(state.timeline);
    const citizenship = { ...timeline.citizenship };
    delete citizenship.naturalisationBar;
    const restored = de.restoreTimeline(id, { ...timeline, citizenship });
    expect(restored).toEqual(timeline);
    expect(de.restoreTimeline(id, timeline)).toBe(timeline);
  }
});
