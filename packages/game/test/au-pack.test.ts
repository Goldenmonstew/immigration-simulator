import { beforeAll, expect, test } from 'vitest';
import { evaluateAustraliaFull } from '@uk-immigration/engine';
import {
  auCharges,
  auRegionalParameters,
  australia2026_11,
  australiaFull2026_11,
} from '@uk-immigration/policy-data';
import { addDays, firstWeekday } from '../src/calendar';
import * as au from '../src/packs/au';
import { auSystemEvents } from '../src/packs/au/events';
import { afterQuarter } from '../src/packs/au/hooks';
import { auActions } from '../src/packs/au/town';

type State = ReturnType<typeof au.newGame>;

beforeAll(async () => {
  for (const { id } of au.characters) await au.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = au.resolve(state, au.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(au.sleep(settle(state)));
  return state;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(au.tick(state, minute - state.day.minute));
  return settle(au.enter(state, place));
}
/**
 * Move the timeline to another quarter start, on that quarter's workday (as
 * the shared game begins it), and reassess, as a later save would.
 */
function at(state: State, date: string, quarter = state.quarter) {
  const next = structuredClone(state);
  next.date = date;
  next.quarter = quarter;
  next.day.date = firstWeekday(addDays(date, 7), 2);
  next.result = au.auRules.evaluate(next);
  return next;
}
/** The medical and the police certificates, done in the first quarter. */
const papers = { medical: '2026-03-10', police: '2026-03-10' };
const failing = (state: State) =>
  au
    .pathwayOf(state.result)!
    .checks.filter(({ status }) => status !== 'MET')
    .map(({ id }) => id);

test('each character opens on their own autumn morning in Wattle Bay', () => {
  const nurse = au.newGame('nurse', 5, 'en');
  expect(au.currentEvent(nurse)?.id).toBe('opening-nurse');
  // The game starts on 1 March, so its quarters match the southern seasons.
  expect([nurse.date, nurse.quarter, nurse.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(nurse.stats).toEqual({
    money: 15_000,
    mood: 66,
    health: 72,
    english: 40,
    career: 34,
  });
  expect(au.resolve(nurse, 'beach').stats.mood).toBe(70);
  const graduate = au.newGame('graduate', 5, 'en');
  expect(au.currentEvent(graduate)?.id).toBe('opening-graduate');
  expect(au.townsfolk(graduate)).toHaveLength(8);
});

test('the Australian rules engine assesses each 191 stream and the time milestone', () => {
  const nurse = au.newGame('nurse', 5, 'zh-CN');
  expect(nurse.result.columns[0].id).toBe(australiaFull2026_11.ruleSetId);
  expect(nurse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'AU-191',
  ]);
  // Three years on the 491 from 2024-11-04 (SRC-062 Sch 1 item 1139(3)(c)(ii)).
  expect(au.progress(nurse).pr).toEqual({
    outcome: 'NOT_MET',
    earliestDate: '2027-11-04',
    percent: 44,
  });
  expect(failing(nurse)).toEqual([
    'AU-191-time-held',
    'AU-191-tax-notices',
    'AU-PIC-HEALTH',
    'AU-PIC-POLICE',
    'AU-FEES-APPLICATION',
  ]);
  // From the first playable day, 2026-03-10.
  expect(au.visaMonthsLeft(nurse)).toBe(43);
  const graduate = au.newGame('graduate', 5, 'zh-CN');
  expect(graduate.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'AU-191-HK',
  ]);
  // The Hong Kong 485 ends five years after it came into effect.
  expect(au.currentVisa(graduate).to).toBe('2029-07-14');
  expect(au.progress(graduate).pr).toEqual({
    outcome: 'NOT_MET',
    earliestDate: '2027-07-15',
    percent: 54,
  });
});

test('the medical, police checks and tax returns fill in the 191 evidence', () => {
  let state = settle(au.newGame('nurse', 5, 'en'));
  state = au.doActivity(visit(state, 'station', 600), 'health-exam');
  state = au.doActivity(visit(state, 'post', 900), 'police-check');
  expect(state.timeline.records).toMatchObject({
    medical: '2026-03-10',
    police: '2026-03-10',
  });
  // Both join the assessment from the next quarter: the police certificates
  // are in, and the medical result stays with Home Affairs.
  expect(failing(state)).toEqual([
    'AU-191-time-held',
    'AU-191-tax-notices',
    'AU-PIC-HEALTH',
    'AU-PIC-POLICE',
    'AU-FEES-APPLICATION',
  ]);
  expect(failing(at(state, '2026-06-01', 3))).toEqual([
    'AU-191-time-held',
    'AU-191-tax-notices',
    'AU-PIC-HEALTH',
    'AU-FEES-APPLICATION',
  ]);
  // The 2025–26 income year has not ended on 10 March 2026.
  const home = (s: State) => visit(s, 'home', 480);
  expect(au.activities(home(state), 'home').map(({ id }) => id)).not.toContain(
    'tax-return',
  );
  const lodged = au.doActivity(home(at(state, '2026-09-01')), 'tax-return');
  expect(lodged.timeline.records.notices).toEqual([
    { year: 2026, lodged: '2026-09-15' },
  ]);
  expect(lodged.stats.money).toBe(
    home(at(state, '2026-09-01')).stats.money + 650,
  );
  // The 2026–27 return goes in at the grand final on 28 August 2027, after
  // that income year ended; its notice counts from the spring quarter.
  let winter = at(lodged, '2027-06-01', 3);
  while (winter.day.index < 2) winter = nextDay(winter);
  expect(winter.day.date).toBe('2027-08-28');
  const third = au.doActivity(home(winter), 'tax-return');
  expect(
    au.answersAt(third.timeline, third.date).regional.assessmentYears,
  ).toEqual([2025, 2026]);
  const spring = nextDay(third);
  expect(spring.date).toBe('2027-09-01');
  expect(
    au.answersAt(spring.timeline, spring.date).regional.assessmentYears,
  ).toHaveLength(auRegionalParameters.relevantAssessments.value);
  // Time and the medical result are what is left.
  expect(failing(spring)).toEqual([
    'AU-191-time-held',
    'AU-PIC-HEALTH',
    'AU-FEES-APPLICATION',
  ]);
  expect(au.progress(spring).pr).toMatchObject({
    outcome: 'UNKNOWN',
    earliestDate: '2027-11-04',
  });
});

test('the autumn festival is Anzac Day on the foreshore, with a biscuit and a diary flag', () => {
  const state = nextDay(nextDay(au.newGame('nurse', 5, 'en')));
  expect([state.day.kind, state.day.date, state.day.festival]).toEqual([
    'special',
    '2026-04-25',
    'anzac-day',
  ]);
  const foreshore = visit(state, 'green', 600);
  expect(au.activities(foreshore, 'green').map(({ id }) => id)).toEqual([
    'free-bbq',
    'festival',
    'anzac-rosemary',
  ]);
  const service = au.doActivity(foreshore, 'anzac-rosemary');
  expect(service.inventory['anzac-biscuit']).toBe(1);
  expect(service.flags).toContain('visited-festival:anzac-day');
  expect(au.shop(service, 'green').map(({ id }) => id)).toEqual([
    'anzac-biscuit',
  ]);
});

test('a JSON save round trip continues the same quarter after a trip home', () => {
  const station = visit(au.newGame('nurse', 21, 'en'), 'station', 600);
  // The month abroad runs to the end of the quarter, then returns home.
  const state = settle(au.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  expect([state.date, state.quarter]).toEqual(['2026-06-01', 3]);
  const restored: State = JSON.parse(JSON.stringify(state));
  const quarterLater = (from: State) => {
    let next = from;
    for (let i = 0; i < 12 && next.date === from.date; i++)
      next = settle(au.sleep(next));
    return next;
  };
  const played = quarterLater(state);
  expect(played.date).toBe('2026-09-01');
  expect(quarterLater(restored)).toEqual(played);
});

test.each([
  ['nurse', '2027-12-01', auCharges.regional.value.standard[0]],
  ['graduate', '2027-09-01', auCharges.regionalHk.value.standard[0]],
] as const)(
  'the %s lodges once only the medical result is left for Home Affairs, paying its charge',
  (id, date, fee) => {
    const start = settle(au.newGame(id, 5, 'en'));
    Object.assign(start.timeline.records, papers);
    start.timeline.regional.assessmentYears = [2025, 2026, 2027];
    const ready = at(start, date);
    expect(ready.result).toEqual(
      evaluateAustraliaFull({
        ...au.answersAt(ready.timeline, date),
        simulationDate: date,
        locale: 'en',
      }),
    );
    // The engine leaves the medical result unknown; Home Affairs decides it.
    expect(au.pathwayOf(ready.result)?.status).toBe('UNKNOWN');
    expect(failing(ready)).toEqual(['AU-PIC-HEALTH', 'AU-FEES-APPLICATION']);
    expect(au.caseByCase(ready)).toEqual(['medical']);
    const office = visit(ready, 'visa', 600);
    const lodge = au.activities(office, 'visa').find((a) => a.id === 'settle')!;
    expect(lodge.label.en).toContain(`AUD ${fee.toLocaleString('en-AU')}`);
    expect(lodge.label.en).toContain('Home Affairs decides the medical result');
    const ended = au.doActivity(office, 'settle');
    expect(ended.ending).toBe('settled');
    expect(ended.stats.money).toBe(office.stats.money - fee);
    // The ending is written as the 191 is lodged, in the character's words,
    // with the medical result still to come.
    const { settlement } = au.characterOf(id);
    const ending = au.narrative(ended).at(-1)!;
    expect(ending.zhCN.startsWith(settlement.zhCN)).toBe(true);
    expect(ending.zhCN).toContain('体检结果由诊所上传、内政部评估');
    expect(ending.en).toContain('Home Affairs still has to decide');
    expect(ended.log.filter(({ kind }) => kind === 'ending')).toEqual([
      expect.objectContaining({ id: 'settled', text: ending }),
    ]);
  },
);

test('the diary casts a line off the jetty, not at a pond', () => {
  const jetty = visit(au.newGame('nurse', 5, 'en'), 'pond', 600);
  const cast = au.fish(jetty, false);
  expect(cast.log.at(-1)).toMatchObject({
    id: 'fishing',
    text: { zhCN: '在码头抛竿', en: 'Cast at the jetty' },
  });
  const diary = au.narrative(cast);
  expect(diary.map(({ zhCN }) => zhCN).join('\n')).toContain('码头抛竿 1 次。');
  expect(diary.map(({ en }) => en).join('\n')).toContain('1 cast at the jetty');
  expect(JSON.stringify(diary)).not.toMatch(/池塘|pond/);
  // Harvests come from the community garden, not the shared garden plot.
  cast.log.push({ ...cast.log.at(-1)!, id: 'harvest' });
  const harvested = au.narrative(cast);
  expect(harvested.map(({ zhCN }) => zhCN).join('\n')).toContain(
    '社区菜园收成 1 次',
  );
  expect(harvested.map(({ en }) => en).join('\n')).toContain(
    '1 harvest from the community garden',
  );
  expect(JSON.stringify(harvested)).not.toMatch(/菜地|garden plot/);
});

test('an ended visa closes the story', () => {
  let state = settle(au.newGame('graduate', 5, 'en'));
  au.currentVisa(state).to = '2026-04-30';
  for (let i = 0; i < 6 && !au.isOver(state); i++) state = nextDay(state);
  expect(state.ending).toBe('overstayed');
});

test.each([
  ['nurse', '2029-09-01', 'AU-191-time-held'],
  ['graduate', '2029-06-01', 'AU-191-HK-time-held'],
] as const)(
  'when the %s visa ends unlodged, the ending assessment shows the 191 not met',
  (id, lastQuarter, held) => {
    const start = settle(au.newGame(id, 5, 'en'));
    Object.assign(start.timeline.records, papers);
    start.timeline.regional.assessmentYears = [2025, 2026, 2027, 2028];
    let state = at(start, lastQuarter);
    // Only the medical result is open before the visa ends.
    expect(au.caseByCase(state)).toEqual(['medical']);
    for (let i = 0; i < 6 && !au.isOver(state); i++) state = nextDay(state);
    expect(state.ending).toBe('overstayed');
    // The visa's end date in the timeline is its status: the engine no longer
    // finds the qualifying visa held at lodgement (Sch 1 item 1139(3)).
    expect(au.currentVisa(state).to! < state.date).toBe(true);
    const pathway = au.pathwayOf(state.result)!;
    expect(pathway.status).toBe('NOT_MET');
    expect(pathway.checks.find((check) => check.id === held)?.status).toBe(
      'NOT_MET',
    );
    expect(au.progress(state).pr.outcome).toBe('NOT_MET');
  },
);

test('a festival after the visa has ended shows the lapse, and leaving is assessed that day', () => {
  const start = settle(au.newGame('graduate', 5, 'en'));
  Object.assign(start.timeline.records, papers);
  // The winter quarter of 2029: the 485 ends on 14 July, the grand final is
  // on 25 August.
  let state = at(start, '2029-06-01', 3);
  expect(au.caseByCase(state)).toEqual(['medical']);
  while (state.day.index < 2) state = nextDay(state);
  expect([state.day.date, state.day.festival]).toEqual([
    '2029-08-25',
    'footy-final',
  ]);
  expect(au.currentVisa(state).to).toBe('2029-07-14');
  expect(au.visaMonthsLeft(state)).toBe(0);
  expect(au.assessedOn(state)).toBe('2029-08-25');
  expect(au.pathwayOf(au.currentResult(state))?.status).toBe('NOT_MET');
  expect(au.progress(state).pr.outcome).toBe('NOT_MET');
  const left = au.doActivity(visit(state, 'station', 900), 'leave');
  expect(left.ending).toBe('left');
  expect(au.assessedOn(left)).toBe('2029-08-25');
  expect(au.pathwayOf(au.currentResult(left))?.status).toBe('NOT_MET');
  expect(au.currentResult(left)).toEqual(
    evaluateAustraliaFull({
      ...au.answersAt(left.timeline, left.date),
      simulationDate: '2029-08-25',
      locale: 'en',
    }),
  );
});

test('after a trip home, the Hong Kong stream can be lodged once only usual residence (PD-108) is pending', () => {
  let state = settle(au.newGame('graduate', 5, 'en'));
  state = au.doActivity(visit(state, 'station', 540), 'health-exam');
  state = au.doActivity(visit(state, 'post', 900), 'police-check');
  const station = visit(state, 'station', 1000);
  // The trip's note says what the trip does to the stream.
  const trip = au
    .activities(station, 'station')
    .find(({ id }) => id === 'travel-1')!;
  expect(trip.note?.zhCN).toContain('PD-108');
  expect(trip.note?.zhCN).toContain('仍可在政府服务中心递交');
  expect(trip.note?.en).toContain('you can still lodge');
  // Only trips back within the stream's years before lodging count.
  const years = australia2026_11.values.hongKongRegionalYears.value;
  expect(trip.note?.zhCN).toContain(`回来后的 ${years} 年内`);
  expect(trip.note?.en).toContain(`for ${years} years after you return`);
  expect(trip.note?.zhCN).not.toContain('一直');
  state = settle(au.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  const later = at(state, '2027-09-01', 4);
  const pathway = au.pathwayOf(later.result)!;
  expect(pathway.status).toBe('UNKNOWN');
  expect(failing(later)).toEqual([
    'AU-191-HK-time-residence',
    'AU-PIC-HEALTH',
    'AU-FEES-APPLICATION',
  ]);
  expect(au.caseByCase(later)).toEqual(['medical', 'residence']);
  expect(
    pathway.checks.find(({ id }) => id === 'AU-191-HK-time-residence')
      ?.pendingDetails,
  ).toContain('PD-108');
  const office = visit(later, 'visa', 600);
  const lodge = au.activities(office, 'visa').find((a) => a.id === 'settle');
  expect(lodge?.label.zhCN).toContain('内政部核对');
  expect(lodge?.label.en).toContain('Home Affairs');
  expect(lodge?.note?.zhCN).toContain('PD-108');
  const ended = au.doActivity(office, 'settle');
  expect(ended.ending).toBe('settled');
  const ending = au.narrative(ended).at(-1)!;
  expect(ending.zhCN).toContain(au.characterOf('graduate').settlement.zhCN);
  expect(ending.zhCN).toContain('PD-108');
  expect(ending.en).toContain('PD-108');
  // Still closed while the time requirement itself is not met.
  const early = visit(at(state, '2026-12-01', 1), 'visa', 600);
  expect(au.pathwayOf(early.result)?.status).toBe('NOT_MET');
  expect(au.activities(early, 'visa').map(({ id }) => id)).not.toContain(
    'settle',
  );
});

test.each([
  ['nurse', '2029-03-01', 2, '2029-06-12'],
  ['graduate', '2028-12-01', 1, '2029-03-13'],
] as const)(
  'the %s cannot take a trip that would miss the last workday before the visa ends',
  (id, date, quarter, workday) => {
    const start = settle(au.newGame(id, 5, 'en'));
    Object.assign(start.timeline.records, papers);
    start.timeline.regional.assessmentYears = [2025, 2026, 2027, 2028];
    // Play into the next quarter's workday.
    let state = at(start, date, quarter);
    state = nextDay(nextDay(nextDay(state)));
    expect(state.day.date).toBe(workday);
    const trips = au
      .activities(visit(state, 'station', 600), 'station')
      .filter(({ id }) => id.startsWith('travel-'));
    // A month away comes back in time for the next quarter's workday; three
    // months would skip it, and the visa ends before the one after.
    expect(trips.map(({ id }) => id)).toEqual(['travel-1']);
    expect(trips[0].note?.en).toContain('workday');
    const back = settle(
      au.doActivity(visit(state, 'station', 600), 'travel-1'),
    );
    expect(back.ending).toBeUndefined();
    expect(back.day.date <= au.currentVisa(back).to!).toBe(true);
    expect(
      au.activities(visit(back, 'visa', 600), 'visa').map(({ id }) => id),
    ).toContain('settle');
  },
);

test('the tax and application notes follow each stream and the fee table date', () => {
  const home = (id: 'nurse' | 'graduate') =>
    au
      .activities(
        visit(
          at(settle(au.newGame(id, 5, 'en')), '2026-09-01', 4),
          'home',
          480,
        ),
        'home',
      )
      .find((a) => a.id === 'tax-return')!;
  const notices = `${auRegionalParameters.relevantAssessments.value} completed income years`;
  expect(home('nurse').note?.en).toContain(notices);
  // The Hong Kong stream does not assess notices of assessment.
  const graduate = home('graduate').note!;
  expect(graduate.en).not.toContain(notices);
  expect(graduate.en).toContain('Hong Kong');
  expect(graduate.zhCN).toContain('香港类别不看评税通知');
  // The charge is the fee table in force from its effective date.
  const start = settle(au.newGame('nurse', 5, 'en'));
  Object.assign(start.timeline.records, papers);
  start.timeline.regional.assessmentYears = [2025, 2026, 2027];
  const lodge = au
    .activities(visit(at(start, '2027-12-01', 1), 'visa', 600), 'visa')
    .find((a) => a.id === 'settle')!;
  expect(lodge.note?.zhCN).toContain(
    `按 ${auCharges.effectiveFrom.value} 生效的费率估算`,
  );
  expect(lodge.note?.en).toContain(auCharges.effectiveFrom.value);
  expect(lodge.note?.zhCN).not.toContain('游戏日期适用的现行费率');
});

test('the summer call from Hong Kong and the Christmas invitation come at their time of year', () => {
  const seen: [string, string, number, string][] = [];
  for (let seed = 1; seed <= 20; seed++) {
    let state = au.newGame('graduate', seed, 'en');
    for (
      let i = 0;
      i < 400 && !au.isOver(state) && state.date < '2028-03-01';
      i++
    ) {
      const event = au.currentEvent(state);
      if (!event) state = au.fastForward(state);
      else {
        if (event.id === 'grad-home-call' || event.id === 'au-christmas')
          seen.push([event.id, state.day.date, state.quarter, state.day.kind]);
        state = au.resolve(state, event.choices[0].id);
      }
    }
  }
  const calls = seen.filter(([id]) => id === 'grad-home-call');
  const christmas = seen.filter(([id]) => id === 'au-christmas');
  expect(calls.length).toBeGreaterThan(0);
  expect(christmas.length).toBeGreaterThan(0);
  // “It's winter there”: the southern winter quarter.
  for (const [, date, quarter] of calls)
    expect([date, quarter]).toEqual([date, 3]);
  // An invitation for Christmas Day comes before it, in December.
  for (const [, date] of christmas) {
    expect(date.slice(5, 7)).toBe('12');
    expect(date.slice(8) < '25').toBe(true);
  }
}, 60_000);

test('every change of address says the game files the 491 notice', () => {
  const cheap = auSystemEvents
    .find(({ id }) => id === 'system-debt')!
    .choices.find(({ id }) => id === 'cheap')!;
  const leave = auActions.find(({ id }) => id === 'leave-brighter-home')!;
  const rent = auActions.find(({ id }) => id === 'rent-brighter-home')!;
  for (const note of [cheap.note, leave.note, rent.note]) {
    expect(note?.zhCN).toContain('condition 8578');
    expect(note?.en).toContain('condition 8578');
  }
  // A low balance ends the sea-view lease on its own at the quarter's end.
  expect(rent.note?.zhCN).toContain('自动退租');
  expect(rent.note?.en).toContain('low balance');
});

test('no call asks the player to turn up while they are away on a trip', () => {
  const abroad: string[] = [];
  let christmasTrips = 0;
  for (let seed = 1; seed <= 40 && christmasTrips < 3; seed++) {
    let state = settle(au.newGame('nurse', seed, 'en'));
    while (state.date < '2026-12-01') state = nextDay(state);
    // Leaving on the summer quarter's workday with the Christmas call drawn.
    if (
      !state.eventQueue.includes('au-christmas') &&
      !state.day.deliveries.some(({ eventId }) => eventId === 'au-christmas')
    )
      continue;
    christmasTrips++;
    let trip = au.doActivity(visit(state, 'station', 600), 'travel-1');
    for (let i = 0; i < 20 && trip.trip; i++) {
      const event = au.currentEvent(trip);
      if (!event) trip = au.sleep(trip);
      else {
        if (event.channel === 'phone') abroad.push(`${seed} ${event.id}`);
        trip = au.resolve(trip, event.choices[0].id);
      }
    }
  }
  expect(christmasTrips).toBeGreaterThan(0);
  expect(abroad).toEqual([]);
}, 60_000);

test('a tax return lodged on the day picks the income year of that day and counts from the next quarter', () => {
  // The grand final on 29 August 2026 comes after the 2025–26 income year
  // ended on 30 June, though the quarter began on 1 June.
  let state = at(settle(au.newGame('nurse', 5, 'en')), '2026-06-01', 3);
  while (state.day.index < 2) state = nextDay(state);
  expect([state.day.date, state.day.festival]).toEqual([
    '2026-08-29',
    'footy-final',
  ]);
  const home = visit(state, 'home', 480);
  const lodge = au
    .activities(home, 'home')
    .find(({ id }) => id === 'tax-return');
  expect(lodge?.label.en).toBe('Lodge your 2025–26 tax return on myGov');
  const lodged = au.doActivity(home, 'tax-return');
  expect(lodged.timeline.records.notices).toEqual([
    { year: 2026, lodged: '2026-08-29' },
  ]);
  expect(lodged.outcome?.text?.en).toContain('June 2026');
  // The same return is not offered twice.
  expect(au.activities(lodged, 'home').map(({ id }) => id)).not.toContain(
    'tax-return',
  );
  // This quarter's assessment and ending link still hold the 2025 notice only.
  expect(
    au.answersAt(lodged.timeline, lodged.date).regional.assessmentYears,
  ).toEqual([2025]);
  expect(lodged.result).toEqual(
    evaluateAustraliaFull({
      ...au.answersAt(lodged.timeline, '2026-06-01'),
      simulationDate: '2026-06-01',
      locale: 'en',
    }),
  );
  const spring = nextDay(lodged);
  expect(spring.date).toBe('2026-09-01');
  expect(
    au.answersAt(spring.timeline, spring.date).regional.assessmentYears,
  ).toEqual([2025, 2026]);
});

test('the visa medical is recorded as done; its result stays with Home Affairs', () => {
  const state = settle(au.newGame('nurse', 5, 'en'));
  const examined = au.doActivity(visit(state, 'station', 600), 'health-exam');
  expect(examined.timeline.records.medical).toBe('2026-03-10');
  expect(examined.timeline.publicInterest.health).toBe('no-known-condition');
  const health = (s: State) =>
    au
      .pathwayOf(au.currentResult(s))!
      .checks.find(({ id }) => id === 'AU-PIC-HEALTH')!.status;
  expect(health(examined)).toBe('UNKNOWN');
  expect(health(at(examined, '2026-06-01', 3))).toBe('UNKNOWN');
  expect(
    au
      .activities(visit(examined, 'station', 900), 'station')
      .map(({ id }) => id),
  ).not.toContain('health-exam');
});

test('police certificates applied for today cannot back a 191 lodged today', () => {
  // The graduate's medical was done in her first quarter.
  let state = settle(au.newGame('graduate', 5, 'en'));
  state = au.doActivity(visit(state, 'station', 540), 'health-exam');
  const autumn = at(state, '2027-09-01', 4);
  expect(autumn.day.date).toBe('2027-09-14');
  const applied = au.doActivity(visit(autumn, 'post', 540), 'police-check');
  expect(applied.timeline.records.police).toBe('2027-09-14');
  expect(applied.outcome?.text?.en).toContain('next quarter');
  // Not in this quarter's assessment, so no 191 at 13:00 the same day.
  expect(failing(applied)).toContain('AU-PIC-POLICE');
  expect(
    au.activities(visit(applied, 'visa', 780), 'visa').map(({ id }) => id),
  ).not.toContain('settle');
  // The certificates are in from the next quarter.
  const summer = at(applied, '2027-12-01', 1);
  expect(failing(summer)).not.toContain('AU-PIC-POLICE');
  expect(
    au.activities(visit(summer, 'visa', 600), 'visa').map(({ id }) => id),
  ).toContain('settle');
});

test('a 191 is assessed on the day it is lodged, with the evidence of its quarter', () => {
  const start = settle(au.newGame('nurse', 5, 'en'));
  Object.assign(start.timeline.records, papers);
  start.timeline.regional.assessmentYears = [2025, 2026, 2027];
  const office = visit(at(start, '2027-12-01', 1), 'visa', 600);
  expect(office.day.date).toBe('2027-12-14');
  const ended = au.doActivity(office, 'settle');
  expect(ended.ending).toBe('settled');
  expect(ended.timeline.records.lodged).toBe('2027-12-14');
  expect(au.assessedOn(ended)).toBe('2027-12-14');
  expect(ended.result).toEqual(
    evaluateAustraliaFull({
      ...au.answersAt(ended.timeline, '2027-12-01'),
      simulationDate: '2027-12-14',
      locale: 'en',
    }),
  );
  expect(au.currentResult(ended)).toEqual(ended.result);
});

test('a lease that runs out while the nurse is away is reported under 8578 when she is back', () => {
  let state = settle(au.newGame('nurse', 1, 'en'));
  state = au.doActivity(visit(state, 'home', 480), 'rent-brighter-home');
  state = au.doActivity(visit(state, 'station', 600), 'travel-6');
  for (let i = 0; i < 20 && state.trip; i++)
    state = state.pendingEvent
      ? au.resolve(state, au.currentEvent(state)!.choices[0].id)
      : au.sleep(state);
  state = settle(state);
  expect(state.date).toBe('2026-12-01');
  // The let ended at the close of the autumn quarter, with her abroad.
  expect(state.flags).not.toContain('brighter-home');
  expect(
    state.log.find(({ id }) => id === 'brighter-home-return'),
  ).toMatchObject({ year: 1, quarter: 2 });
  // Back home, the move and its notice carry the same day (after the move
  // into the let on the first day).
  expect(state.timeline.records.addresses).toEqual([
    { moved: '2026-03-10', notified: '2026-03-10' },
    { moved: '2026-12-01', notified: '2026-12-01' },
  ]);
  const notice = state.log.filter(({ id }) => id === 'address-notice').at(-1)!;
  expect(notice.text.en).toContain('2026-12-01');
  expect(notice.text.en).toContain('condition 8578');
});

test('a 485 holder has no 8578 notice to file when a lease runs out', () => {
  const state = settle(au.newGame('graduate', 1, 'en'));
  state.log.push({
    year: state.year,
    quarter: state.quarter,
    kind: 'action',
    id: 'brighter-home-return',
    text: { zhCN: '', en: '' },
  });
  afterQuarter(state);
  expect(state.timeline.records.addresses).toEqual([]);
  expect(state.flags).not.toContain('lease-notice-due');
});

test('the last day to lodge closes when a 191 no longer fits before the centre shuts', () => {
  const start = settle(au.newGame('graduate', 5, 'en'));
  Object.assign(start.timeline.records, papers);
  // The 485 ends on 2029-07-14; 2029-06-12 is the last workday before it.
  const last = at(start, '2029-06-01', 3);
  expect(last.day.date).toBe('2029-06-12');
  const lodgeable = (minute: number) => {
    const office = visit(last, 'visa', minute);
    return [
      au.lodgingDayLeft(office),
      au.activities(office, 'visa').some(({ id }) => id === 'settle'),
    ];
  };
  expect(lodgeable(960)).toEqual([true, true]);
  expect(lodgeable(961)).toEqual([false, false]);
});

test('the Melbourne Cup card in September is set before the race', () => {
  // Nurse, seed 18: the card comes at the hospital on 2026-09-15, weeks
  // before the race in November.
  let state = settle(au.newGame('nurse', 18, 'en'));
  while (state.date < '2026-09-01') state = nextDay(state);
  state = settle(au.tick(settle(state), 900 - state.day.minute));
  const card = au.currentEvent(au.enter(state, 'work'))!;
  expect([card.id, state.day.date]).toEqual(['au-cup-sweep', '2026-09-15']);
  for (const text of [
    card.title,
    card.text,
    ...card.choices.map(({ label }) => label),
  ]) {
    expect(text.zhCN).not.toMatch(/那天|直播|看比赛/);
    expect(text.en).not.toMatch(/Cup day|watch the race|live/i);
  }
  expect(card.text.zhCN).toContain('还有好几个星期');
  expect(card.text.en).toContain('weeks before the race');
});

test('the nurse’s own moves record the new address and its notice on the day', () => {
  let state = settle(au.newGame('nurse', 5, 'en'));
  state = au.doActivity(visit(state, 'home', 480), 'rent-brighter-home');
  expect(state.timeline.records.addresses).toEqual([
    { moved: '2026-03-10', notified: '2026-03-10' },
  ]);
  const weekend = nextDay(state);
  const back = au.doActivity(
    visit(weekend, 'home', 480),
    'leave-brighter-home',
  );
  expect(back.timeline.records.addresses.at(-1)).toEqual({
    moved: weekend.day.date,
    notified: weekend.day.date,
  });
  // The empty-account card's cheaper share house is a move too.
  const debt = structuredClone(back);
  debt.pendingEvent = 'system-debt';
  const cheap = au.resolve(debt, 'cheap');
  expect(cheap.timeline.records.addresses).toHaveLength(3);
  expect(cheap.timeline.records.addresses.at(-1)).toEqual({
    moved: debt.day.date,
    notified: debt.day.date,
  });
  expect(
    cheap.log.filter(({ id }) => id === 'address-notice').at(-1)?.text.en,
  ).toContain(`${debt.day.date}: the new address reported`);
  // A 485 holder has no condition 8578 to report under.
  const saver = settle(au.newGame('graduate', 5, 'en'));
  saver.stats.money = 20_000;
  const graduate = au.doActivity(
    visit(saver, 'home', 480),
    'rent-brighter-home',
  );
  expect(graduate.flags).toContain('brighter-home');
  expect(graduate.timeline.records.addresses).toEqual([]);
});
