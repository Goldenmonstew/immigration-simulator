import { beforeAll, expect, test, vi } from 'vitest';
import { evaluateUnitedStatesFull } from '@uk-immigration/engine';
import {
  unitedStates2026_11,
  unitedStatesFull2026_11,
} from '@uk-immigration/policy-data';
import * as us from '../src/packs/us';
import { usBalance } from '../src/packs/us/balance';
import { renewalNote } from '../src/packs/us/town';

type State = ReturnType<typeof us.newGame>;
const fees = unitedStatesFull2026_11.values.fees.value;

beforeAll(async () => {
  for (const { id } of us.characters) await us.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = us.resolve(state, us.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(us.sleep(settle(state)));
  return state;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(us.tick(state, minute - state.day.minute));
  return settle(us.enter(state, place));
}
function quarterLater(from: State) {
  let next = from;
  for (let i = 0; i < 12 && next.date === from.date && !us.isOver(next); i++)
    next = settle(us.sleep(next));
  return next;
}
/** Play quarters until the game date reaches the given quarter start. */
function playTo(state: State, date: string) {
  while (state.date < date && !us.isOver(state)) state = quarterLater(state);
  return settle(state);
}
const ids = (state: State, place: string) =>
  us.activities(state, place).map(({ id }) => id);

test('each character opens on their own spring morning in Lakebend', () => {
  const engineer = us.newGame('engineer', 5, 'en');
  expect(us.currentEvent(engineer)?.id).toBe('opening-engineer');
  expect([engineer.date, engineer.quarter, engineer.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(engineer.stats).toEqual({
    money: 14_000,
    mood: 64,
    health: 72,
    english: 52,
    career: 34,
  });
  expect(us.resolve(engineer, 'walk').stats.mood).toBe(68);

  const spouse = us.newGame('spouse', 5, 'en');
  expect(us.currentEvent(spouse)?.id).toBe('opening-spouse');
  expect(us.townsfolk(spouse).map((npc) => npc.id)).toContain('marcus');
  expect(us.townsfolk(engineer).map((npc) => npc.id)).not.toContain('marcus');
  expect(us.townsfolk(engineer).filter((npc) => !npc.characters)).toHaveLength(
    7,
  );
});

test('policy periods in the story come from policy-data, and class waits for evening', () => {
  const time = unitedStates2026_11.values;
  const spouse = us.characters.find(({ id }) => id === 'spouse')!;
  expect(spouse.intro.zhCN).toContain(`${time.conditionalYears.value} 年期`);
  expect(spouse.intro.en).toContain(`${time.conditionalYears.value}-year`);
  const checklist = us
    .characterOf('engineer')
    .events.find(({ id }) => id === 'eng-n400-folder')!;
  expect(checklist.text.zhCN).toContain(
    `${time.naturalizationYears.value} 年一项项对`,
  );
  expect(checklist.text.en).toContain(
    `${time.naturalizationYears.value} years`,
  );
  // The filing deadline is not in the source register, so no date is given.
  const taxes = us.usGameContent.events!.find(({ id }) => id === 'us-tax-day')!;
  expect(`${taxes.text.zhCN} ${taxes.text.en}`).not.toMatch(
    /\d+ 月 \d+ 日|April \d+/,
  );
  // A workday class starts after work (game setting in usBalance).
  const workday = settle(us.newGame('engineer', 5, 'en'));
  const at = (minute: number) =>
    ids({ ...workday, day: { ...workday.day, minute } }, 'college');
  expect(at(usBalance.classFromMinute - 1)).not.toContain('class');
  expect(at(usBalance.classFromMinute)).toContain('class');
});

test('the I-90 note reads as whole sentences', () => {
  expect(renewalNote.en).not.toMatch(/\.\s+[a-z]/);
  expect(renewalNote.zhCN).not.toMatch(/。按寄出那天算。/);
});

test('the I-90 note treats the mailing day as the day USCIS receives it', () => {
  // A paper filing is filed when USCIS receives it (SRC-081 1 USCIS-PM B.6
  // note 1); the game counts the mailing day.
  expect(renewalNote.zhCN).not.toContain('按寄出那天算');
  expect(renewalNote.zhCN).toContain('游戏把寄件日视作送达日');
  expect(renewalNote.en).not.toMatch(/counted on the day you mail it/);
  expect(renewalNote.en).toMatch(
    /treats the mailing day as the day USCIS receives/,
  );
  for (const text of [renewalNote.zhCN, renewalNote.en])
    expect(text).toContain('SRC-081, 1 USCIS-PM B.6');
});

test('the English text uses American words', () => {
  const english = JSON.stringify([
    us.characters.map(({ intro }) => intro.en),
    us.characters.map(({ id }) => us.characterOf(id)),
    us.places,
    us.usGameContent.actions,
    us.usGameContent.events,
    us.usGameContent.systemEvents,
  ]);
  expect(english).not.toMatch(/\bMum\b|top-floor flat|at the weekend/);
});

test('the US rules engine assesses each character’s green card and citizenship pathways', () => {
  const engineer = us.newGame('engineer', 5, 'zh-CN');
  expect(engineer.result.columns[0].id).toBe('us.current-law-2026-11');
  expect(engineer.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'US-TRAVEL',
    'US-NATURALIZATION',
  ]);
  // Five years from the 2023-06-15 green card, filed up to 90 days early
  // (SRC-079 8 U.S.C. 1427(a), SRC-080 8 CFR 334.2(b)).
  expect(unitedStates2026_11.values.earlyFilingDays.value).toBe(90);
  // Filing opens on 2028-03-17; approval stays open until the English and
  // civics tests, so the bar shows the result page's outcome, UNKNOWN.
  expect(us.pathwayOf(engineer.result, 'cit')).toMatchObject({
    status: 'FUTURE',
    approvalStatus: 'UNKNOWN',
  });
  expect(us.progress(engineer)).toEqual({
    gc: { outcome: 'MET', percent: 100 },
    cit: { outcome: 'UNKNOWN', earliestDate: '2028-03-17', percent: 57 },
  });
  // The same answers on the questionnaire give the same assessment.
  const direct = evaluateUnitedStatesFull(
    us.usRequest(engineer.timeline, 'US-NATURALIZATION', '2026-03-02', 'zh-CN'),
  ).columns[0].pathways[0];
  expect(us.pathwayOf(engineer.result, 'cit')).toEqual(direct);

  const spouse = us.newGame('spouse', 5, 'zh-CN');
  expect(spouse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'US-CONDITIONS',
    'US-SPOUSE',
  ]);
  // The conditional card ends on the second anniversary; I-751 opens 90
  // days before it (SRC-079 8 U.S.C. 1186a(d)(2)(A), SRC-080 8 CFR 216.4(a)(1)).
  expect(spouse.timeline.travel.cardExpiresOn).toBe('2027-09-15');
  expect(us.visaMonthsLeft(spouse)).toBe(18);
  // USCIS decides whether to waive the interview (SRC-080 8 CFR
  // 216.4(b)(1)), so approval stays open and the bar shows UNKNOWN, as for
  // the engineer's citizenship.
  expect(us.pathwayOf(spouse.result, 'gc')).toMatchObject({
    status: 'FUTURE',
    approvalStatus: 'UNKNOWN',
  });
  expect(us.progress(spouse).gc).toEqual({
    outcome: 'UNKNOWN',
    earliestDate: '2027-06-17',
    percent: 26,
  });
  // No I-751 is pending before its window, so the citizen's-spouse filing
  // cannot rest on one yet (C02 open, no projected filing date).
  expect(
    us.usRequest(spouse.timeline, 'US-SPOUSE', '2026-03-02', 'zh-CN')
      .naturalization?.conditionalStatusResolved,
  ).toBeUndefined();
  expect(us.progress(spouse).cit).toEqual({ outcome: 'UNKNOWN', percent: 0 });
});

test('the spring festival is Cinco de Mayo in the park, with elote and a diary flag', () => {
  const state = nextDay(nextDay(us.newGame('engineer', 5, 'en')));
  expect([state.day.kind, state.day.date, state.day.festival]).toEqual([
    'special',
    '2026-05-05',
    'cinco-de-mayo',
  ]);
  const park = visit(state, 'green', 600);
  expect(ids(park, 'green')).toEqual(['festival', 'folklorico']);
  const danced = us.doActivity(park, 'folklorico');
  expect(danced.inventory.elote).toBe(1);
  expect(danced.flags).toContain('visited-festival:cinco-de-mayo');
  expect(us.shop(danced, 'green').map(({ id }) => id)).toEqual(['elote']);
});

test('the diary casts a line off the lakefront pier, not at a pond', () => {
  const pier = visit(us.newGame('engineer', 5, 'en'), 'pond', 600);
  const cast = us.fish(pier, false);
  expect(cast.log.at(-1)).toMatchObject({
    id: 'fishing',
    text: { zhCN: '在湖边防波堤抛竿', en: 'Cast at the lakefront pier' },
  });
  const diary = us.narrative(cast);
  expect(diary.map(({ zhCN }) => zhCN).join('\n')).toContain(
    '湖边防波堤抛竿 1 次',
  );
  expect(JSON.stringify(diary)).not.toMatch(/池塘|the pond/);
});

test('a JSON save round trip continues the same game after a trip home', () => {
  const station = visit(us.newGame('spouse', 21, 'en'), 'station', 600);
  // The month abroad runs to the end of the quarter, then returns home.
  const state = settle(us.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  expect([state.date, state.quarter]).toEqual(['2026-06-01', 3]);
  const restored: State = JSON.parse(JSON.stringify(state));
  const played = quarterLater(state);
  expect(played.date).toBe('2026-09-01');
  expect(quarterLater(restored)).toEqual(played);
});

test('a six-month trip is presumed to break continuous residence for naturalization', () => {
  const station = visit(us.newGame('engineer', 21, 'en'), 'station', 600);
  const back = settle(us.doActivity(station, 'travel-6'));
  expect(back.timeline.trips.at(-1)).toEqual({
    departed: '2026-03-10',
    returned: '2026-09-10',
  });
  const citizenship = us.pathwayOf(back.result, 'cit')!;
  expect(
    citizenship.checks.find(({ id }) => id === 'US-TIME-CONTINUOUS-RESIDENCE')
      ?.status,
  ).not.toBe('MET');
  expect(citizenship.earliestDate! > '2028-03-17').toBe(true);
  // The green card stays a valid return document after a short absence.
  expect(us.pathwayOf(back.result, 'gc')?.status).toBe('MET');
});

test('a move and its AR-11 report carry the day and join the next quarter’s assessment', () => {
  const address = (state: State) =>
    us
      .pathwayOf(state.result, 'gc')!
      .checks.find(({ id }) => id === 'US-C19-ADDRESS')!.status;
  // The answers the questionnaire gets for this quarter's assessment date.
  const answers = (state: State) =>
    us.usRequest(state.timeline, 'US-TRAVEL', us.filingDay(state.date), 'en')
      .travel;
  const home = visit(us.newGame('engineer', 5, 'en'), 'home', 480);
  expect([us.filingDay(home.date), home.day.date]).toEqual([
    '2026-03-02',
    '2026-03-10',
  ]);
  const moved = settle(us.doActivity(home, 'rent-brighter-home'));
  expect(moved.flags).toContain('address-report-due');
  // The move happens after the assessment date, so it waits for next quarter.
  expect(answers(moved)).toMatchObject({ movedOn: 'no-move' });
  expect(ids(visit(moved, 'home', 500), 'home')).toContain('address-report');
  const reported = settle(
    us.doActivity(visit(moved, 'home', 500), 'address-report'),
  );
  expect(reported.flags).not.toContain('address-report-due');
  expect(answers(reported)).toMatchObject({ movedOn: 'no-move' });
  const next = quarterLater(reported);
  expect(answers(next)).toMatchObject({
    movedOn: '2026-03-10',
    addressReportedOn: '2026-03-10',
  });
  expect(address(next)).toBe('MET');
  // Not reported at all.
  expect(address(quarterLater(moved))).toBe('NOT_MET');
  // Reported on the festival day, eight weeks after the move.
  const festival = nextDay(nextDay(moved));
  expect(festival.day.date).toBe('2026-05-05');
  const late = settle(
    us.doActivity(visit(festival, 'home', 600), 'address-report'),
  );
  expect(address(late)).toBe('MET');
  const after = quarterLater(late);
  expect(answers(after)).toMatchObject({
    movedOn: '2026-03-10',
    addressReportedOn: '2026-05-05',
  });
  expect(address(after)).toBe('NOT_MET');
});

test('a move is offered only while the AR-11 can still be filed that day', () => {
  const evening = visit(us.newGame('engineer', 5, 'en'), 'home', 1370);
  expect(ids(evening, 'home')).toContain('rent-brighter-home');
  expect(ids(settle(us.tick(evening, 1)), 'home')).not.toContain(
    'rent-brighter-home',
  );
  const moved = settle(us.doActivity(evening, 'rent-brighter-home'));
  expect(ids(moved, 'home')).toContain('address-report');
  const back = visit(nextDay(moved), 'home', 1370);
  expect(ids(back, 'home')).toContain('leave-brighter-home');
  expect(ids(settle(us.tick(back, 1)), 'home')).not.toContain(
    'leave-brighter-home',
  );
});

test('a short let that ends for lack of money is a move to report', () => {
  const home = visit(us.newGame('engineer', 5, 'en'), 'home', 480);
  const moved = settle(us.doActivity(home, 'rent-brighter-home'));
  const reported = settle(
    us.doActivity(visit(moved, 'home', 500), 'address-report'),
  );
  // Too little left for next quarter's rent: the let ends at quarter end.
  reported.stats.money = 1_000;
  const next = quarterLater(reported);
  expect(next.flags).not.toContain('brighter-home');
  // The move back is recorded on the first morning, with the AR-11 due.
  expect(next.timeline.moves).toHaveLength(2);
  expect(next.timeline.moves.at(-1)).toEqual({ movedOn: next.day.date });
  expect(next.flags).toContain('address-report-due');
  expect(ids(visit(next, 'home', 500), 'home')).toContain('address-report');
  // Abroad when the let ends: the move waits for the trip home.
  const station = visit(reported, 'station', 600);
  station.stats.money = 4_500;
  const back = settle(us.doActivity(station, 'travel-3'));
  expect(back.flags).not.toContain('brighter-home');
  const last = back.timeline.moves.at(-1)!;
  expect(last.movedOn >= back.timeline.trips.at(-1)!.returned).toBe(true);
  expect(back.flags).toContain('address-report-due');
});

test('trips that would skip the only I-751 filing day are not offered', () => {
  const trips = (state: State) =>
    ids(state, 'station').filter((id) => id.startsWith('travel-'));
  // Each quarter's workday is a Tuesday: 2027-06-15 is before the window
  // opens (2027-06-17), so 2027-09-14 is the only day the I-751 can go in.
  const spring = visit(
    playTo(us.newGame('spouse', 3, 'en'), '2027-03-01'),
    'station',
    600,
  );
  expect(spring.day.date).toBe('2027-03-09');
  expect(us.workdayOf(spring.date)).toBe(spring.day.date);
  // Six months away would keep her abroad through the September quarter.
  expect(trips(spring)).toEqual(['travel-1', 'travel-3']);
  const summer = visit(playTo(spring, '2027-06-01'), 'station', 600);
  expect(summer.day.date).toBe('2027-06-15');
  expect(us.workdayOf('2027-09-01')).toBe('2027-09-14');
  expect(trips(summer)).toEqual(['travel-1']);
  // The station says why the longer trips are missing.
  const [trip] = us.activities(summer, 'station');
  expect(trip.note?.en).toMatch(/I-751/);
  // After the petition is mailed, only the card's date limits trips.
  const mailed = settle(
    us.doActivity(visit(playTo(summer, '2027-09-01'), 'visa', 600), 'extend'),
  );
  expect(mailed.day.date).toBe('2027-09-14');
  // The engineer, with no I-751 to file, keeps every trip.
  const engineer = visit(
    playTo(us.newGame('engineer', 3, 'en'), '2027-06-01'),
    'station',
    600,
  );
  expect(trips(engineer)).toEqual(['travel-1', 'travel-3', 'travel-6']);
});

test('the I-751 is mailed on a day inside its window and stays pending', () => {
  const answers = (state: State, pathway: 'US-SPOUSE' | 'US-TRAVEL') =>
    us.usRequest(state.timeline, pathway, us.filingDay(state.date), 'en');
  const state = playTo(us.newGame('spouse', 5, 'en'), '2027-09-01');
  const office = visit(state, 'visa', 600);
  // The window runs from 90 days before the second anniversary to the day
  // before it, judged on the day the petition goes in the mail.
  const on = (date: string) =>
    ids({ ...office, day: { ...office.day, date } }, 'visa');
  expect(on('2027-06-16')).toEqual([]);
  expect(on('2027-06-17')).toEqual(['extend']);
  expect(on('2027-09-14')).toEqual(['extend']);
  expect(on('2027-09-15')).toEqual([]);
  expect(office.day.date <= '2027-09-14').toBe(true);
  const filed = us.doActivity(office, 'extend');
  expect(filed.stats.money).toBe(office.stats.money - fees.i751.paper);
  // No decision and no new card: USCIS has not adjudicated the petition.
  expect(filed.timeline.travel.cardExpiresOn).toBe('2027-09-15');
  expect(filed.log.at(-1)?.renewalValidTo).toBeUndefined();
  expect(filed.outcome?.text?.en).not.toMatch(/new|green card arrives/i);
  expect(ids(filed, 'visa')).toEqual([]);
  // Mailed after the assessment date: still the I-751 column this quarter.
  expect(
    answers(filed, 'US-SPOUSE').naturalization?.conditionalStatusResolved,
  ).toBeUndefined();
  expect(us.pathwayOf(filed.result, 'gc')?.id).toBe('US-CONDITIONS');
  // From next quarter the petition is pending with status maintained
  // (SRC-080 8 CFR 216.4(a)(1)); the green card column keeps the card.
  const next = quarterLater(filed);
  expect(us.isOver(next)).toBe(false);
  expect(
    answers(next, 'US-SPOUSE').naturalization?.conditionalStatusResolved,
  ).toBe(false);
  expect(us.pathwayOf(next.result, 'gc')).toMatchObject({
    id: 'US-TRAVEL',
    status: 'MET',
  });
  expect(
    us
      .pathwayOf(next.result, 'cit')!
      .checks.find(({ id }) => id === 'US-C02-LAWFUL-LPR'),
  ).toMatchObject({ filingStatus: 'MET', status: 'UNKNOWN' });
  // A pending petition keeps status: no lapse when the card's date passes.
  const later = playTo(next, '2028-03-01');
  expect(us.isOver(later)).toBe(false);
  expect(ids(visit(later, 'visa', 600), 'visa')).toEqual([]);
  // How long the receipt notice extends the card is not in policy-data
  // (PD-432), so the game books no trips past the printed date.
  expect(
    ids(visit(later, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    ),
  ).toEqual([]);
});

test('USCIS decides whether the I-751 needs an interview, so approval stays open', () => {
  // SRC-080 8 CFR 216.4(b)(1): USCIS reviews the petition to decide whether
  // to waive the interview. The game does not preset that decision.
  const state = playTo(us.newGame('spouse', 5, 'en'), '2027-09-01');
  expect(state.timeline.filed.i751).toBeUndefined();
  expect(state.timeline.conditions?.marriage?.interviewRequirement).toBe(
    undefined,
  );
  const card = us.pathwayOf(state.result, 'gc')!;
  expect([card.id, card.status, card.approvalStatus]).toEqual([
    'US-CONDITIONS',
    'MET',
    'UNKNOWN',
  ]);
  expect(
    card.checks.find(({ id }) => id === 'US-C16-I751-FILING'),
  ).toMatchObject({ filingStatus: 'MET', status: 'UNKNOWN' });
});

test('the I-751 note treats the mailing day as the day USCIS receives it', () => {
  // A paper filing is filed when USCIS receives it (SRC-081 1 USCIS-PM B.6
  // note 1; SRC-080 8 CFR 216.4(a)(1)); the game counts the mailing day.
  const office = visit(
    playTo(us.newGame('spouse', 5, 'en'), '2027-09-01'),
    'visa',
    600,
  );
  const note = us
    .activities(office, 'visa')
    .find(({ id }) => id === 'extend')!.note!;
  expect(note.zhCN).not.toContain('按寄出那天算');
  expect(note.zhCN).toContain('游戏把寄件日视作送达日');
  expect(note.en).not.toMatch(/counted on the day you mail it/);
  expect(note.en).toMatch(/treats the mailing day as the day USCIS receives/);
  for (const text of [note.zhCN, note.en]) {
    expect(text).toContain('SRC-081, 1 USCIS-PM B.6');
    expect(text).toContain('SRC-080, 8 CFR 216.4(b)(1)');
  }
  // The game still records the petition on the day it is mailed.
  const filed = us.doActivity(office, 'extend');
  expect(filed.timeline.filed.i751).toBe(office.day.date);
});

test('the I-90 renewal opens six months before expiry and stays pending', () => {
  const travel = (state: State) =>
    us.usRequest(state.timeline, 'US-TRAVEL', us.filingDay(state.date), 'en')
      .travel!;
  const renewal = (state: State) =>
    us
      .pathwayOf(state.result, 'gc')!
      .checks.find(({ id }) => id === 'US-C19-REPLACEMENT')?.status;
  const december = visit(
    playTo(us.newGame('engineer', 5, 'en'), '2032-12-01'),
    'visa',
    600,
  );
  // The card ends 2033-06-15; renewal opens on the day six months before,
  // judged on the day the form goes in the mail.
  expect(december.timeline.travel.cardExpiresOn).toBe('2033-06-15');
  const on = (date: string) =>
    ids({ ...december, day: { ...december.day, date } }, 'visa').includes(
      'extend',
    );
  expect(on('2032-12-14')).toBe(false);
  expect(on('2032-12-15')).toBe(true);
  const office = visit(playTo(december, '2033-03-01'), 'visa', 600);
  expect(renewal(office)).toBe('NOT_MET');
  const mailed = office.day.date;
  const filed = us.doActivity(office, 'extend');
  expect(filed.stats.money).toBe(office.stats.money - fees.i90.paper);
  // No new card: USCIS has not decided, and the card keeps its date.
  expect(filed.timeline.travel.cardExpiresOn).toBe('2033-06-15');
  expect(filed.log.at(-1)?.renewalValidTo).toBeUndefined();
  expect(travel(filed).replacementFiledOn).toBe('not-filed');
  expect(ids(filed, 'visa')).not.toContain('extend');
  // From next quarter the engine sees the filing on its own day.
  const next = quarterLater(filed);
  expect(travel(next)).toMatchObject({
    replacementFiledOn: mailed,
    replacementReason: 'renewal',
  });
  expect(renewal(next)).toBe('MET');
  expect(ids(visit(next, 'visa', 600), 'visa')).not.toContain('extend');
  // Past the card's date no trips are booked (PD-432).
  const expired = playTo(next, '2033-09-01');
  expect(
    ids(visit(expired, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    ),
  ).toEqual([]);
});

test('missing the I-751 window ends conditional residence', () => {
  const state = playTo(us.newGame('spouse', 5, 'en'), '2027-12-01');
  expect(state.ending).toBe('overstayed');
  // The ending's assessment shows the lapse: no timely petition and no
  // permanent residence to naturalize from.
  const status = (column: 'gc' | 'cit', id: string) =>
    us.pathwayOf(state.result, column)!.checks.find((check) => check.id === id)
      ?.status;
  expect(status('gc', 'US-TIME-CONDITIONS-FILING')).toBe('NOT_MET');
  expect(status('cit', 'US-C02-LAWFUL-LPR')).toBe('NOT_MET');
  expect(
    state.result.columns[0].pathways.map(({ id, status, approvalStatus }) => [
      id,
      status,
      approvalStatus,
    ]),
  ).toEqual([
    ['US-CONDITIONS', 'NOT_MET', 'NOT_MET'],
    ['US-SPOUSE', 'NOT_MET', 'NOT_MET'],
  ]);
});

test('a damaged I-751 record does not keep conditional residence', () => {
  const september = playTo(us.newGame('spouse', 5, 'en'), '2027-09-01');
  // Not a date, not a calendar day, or a day still to come: not mailed.
  for (const value of ['invalid', '1', 0, true, '2027-02-29', '2028-01-01']) {
    const state = structuredClone(september);
    (state.timeline.filed as Record<string, unknown>).i751 = value;
    // The post office still offers the I-751 inside its window.
    expect(ids(visit(state, 'visa', 600), 'visa')).toContain('extend');
    const ended = playTo(state, '2027-12-01');
    expect(ended.ending).toBe('overstayed');
    expect(us.pathwayOf(ended.result, 'gc')?.id).toBe('US-CONDITIONS');
  }
});

test('naturalization runs from the N-400 through the interview to the oath', () => {
  // The answers the questionnaire gets for a quarter's assessment date.
  const answers = (state: State) =>
    us.usRequest(
      state.timeline,
      'US-NATURALIZATION',
      us.filingDay(state.date),
      'en',
    );
  let state = playTo(us.newGame('engineer', 5, 'en'), '2028-03-01');
  expect(us.pathwayOf(state.result, 'cit')?.status).toBe('FUTURE');
  state = playTo(state, '2028-06-01');
  expect(us.pathwayOf(state.result, 'cit')?.status).toBe('MET');
  const office = visit(state, 'visa', 600);
  expect(ids(office, 'visa')).toEqual(['n400']);
  // Mailed on the quarter's workday, after its assessment date.
  const mailed = office.day.date;
  expect(mailed > us.filingDay(office.date)).toBe(true);
  const filed = us.doActivity(office, 'n400');
  expect(filed.stats.money).toBe(office.stats.money - fees.n400.paper);
  expect(answers(filed).fees?.filingOn).toBeUndefined();
  // USCIS schedules the interview later: next quarter in the game.
  expect(ids(filed, 'visa')).toEqual([]);
  const later = playTo(filed, '2028-09-01');
  expect(answers(later).fees?.filingOn).toBe(mailed);
  later.stats.english = 64;
  const interview = visit(later, 'visa', 600);
  expect(ids(interview, 'visa')).toEqual(['interview']);
  const interviewed = interview.day.date;
  const passed = settle(us.doActivity(interview, 'interview'));
  expect(passed.flags).toContain('interview-passed');
  // The tests are passed on the day, so they join next quarter's assessment.
  expect(answers(passed).naturalization).toMatchObject({
    english: 'preparing',
    civics: 'preparing',
  });
  expect(answers(passed).naturalization?.interviewOn).toBeUndefined();
  expect(us.pathwayOf(passed.result, 'cit')?.approvalStatus).toBe('UNKNOWN');
  expect(ids(visit(passed, 'visa', 700), 'visa')).toEqual([]);
  const sworn = playTo(passed, '2028-12-01');
  expect(answers(sworn).naturalization).toMatchObject({
    english: 'passed',
    civics: 'passed',
    interviewOn: interviewed,
  });
  // Five full years from 2023-06-15 have passed, so approval is met too.
  expect(us.pathwayOf(sworn.result, 'cit')?.approvalStatus).toBe('MET');
  const oath = visit(sworn, 'visa', 600);
  expect(ids(oath, 'visa')).toEqual(['oath']);
  const ended = us.doActivity(oath, 'oath');
  expect(ended.ending).toBe('settled');
  expect(us.narrative(ended).at(-1)).toEqual(
    us.characterOf('engineer').settlement,
  );
});

test('the spouse naturalizes while USCIS has yet to decide the I-751', () => {
  let state = playTo(us.newGame('spouse', 5, 'en'), '2027-09-01');
  state = settle(us.doActivity(visit(state, 'visa', 600), 'extend'));
  state = playTo(state, '2028-09-01');
  // Three years from 2025-09-15, filed up to 90 days early (2028-06-20).
  expect(us.pathwayOf(state.result, 'cit')).toMatchObject({
    id: 'US-SPOUSE',
    status: 'MET',
  });
  state.stats.money = Math.max(state.stats.money, fees.n400.paper);
  state = playTo(
    us.doActivity(visit(state, 'visa', 600), 'n400'),
    '2028-12-01',
  );
  state.stats.english = 64;
  state = settle(us.doActivity(visit(state, 'visa', 600), 'interview'));
  state = playTo(state, '2029-03-01');
  // Approval waits only on the undecided I-751 (C02).
  const citizenship = us.pathwayOf(state.result, 'cit')!;
  expect(citizenship.approvalStatus).toBe('UNKNOWN');
  expect(
    citizenship.checks
      .filter(
        (check) =>
          check.applicable !== false &&
          !check.informational &&
          check.status !== 'MET',
      )
      .map(({ id }) => id),
  ).toEqual(['US-C02-LAWFUL-LPR']);
  const office = visit(state, 'visa', 600);
  const [oath] = us.activities(office, 'visa');
  expect(oath.id).toBe('oath');
  expect(oath.note?.en).toMatch(/USCIS has not decided the I-751/);
  // The oath is the only settled ending; its text is the character's own.
  const ended = us.doActivity(office, 'oath');
  expect(ended.ending).toBe('settled');
  const settlement = us.characterOf('spouse').settlement;
  expect(us.narrative(ended).at(-1)).toEqual(settlement);
  expect(ended.log.at(-1)?.text).toEqual(settlement);
});

test('the time-limit ending says how far the naturalization got', () => {
  let state = playTo(us.newGame('engineer', 5, 'en'), '2035-12-01');
  expect(us.isOver(state)).toBe(false);
  const drawer = us.usGameContent.endingText(state, 'timeout');
  expect(drawer.en).toMatch(/still in the drawer/);
  // Mailed in the last quarter: the ending must not say it is in the drawer.
  state.stats.money = Math.max(state.stats.money, fees.n400.paper);
  expect(us.pathwayOf(state.result, 'cit')?.status).toBe('MET');
  state = us.doActivity(visit(state, 'visa', 600), 'n400');
  const ended = quarterLater(state);
  expect(ended.ending).toBe('timeout');
  const text = us.narrative(ended).at(-1)!;
  expect(text.en).toMatch(/N-400 is in the mail/);
  expect(ended.log.at(-1)?.text).toEqual(text);
  // As the ending is written, the date is already the next quarter's.
  const final = (interview: string) => {
    const at = structuredClone(ended);
    at.flags.push('interview-passed');
    at.timeline.filed.interview = interview;
    return us.usGameContent.endingText(at, 'timeout').en;
  };
  // Interviewed in the last quarter: the oath had not opened yet.
  expect(final('2035-12-11')).toMatch(/oath ceremony has not come yet/);
  // Interviewed long before: the oath was open and not taken.
  expect(final('2028-09-12')).toMatch(/oath ceremony was open/);
});

test('failing the interview twice denies the N-400, which can be filed again', () => {
  let state = playTo(us.newGame('engineer', 5, 'en'), '2028-06-01');
  state = us.doActivity(visit(state, 'visa', 600), 'n400');
  state = playTo(state, '2028-09-01');
  state.stats.english = 40;
  const first = settle(us.doActivity(visit(state, 'visa', 600), 'interview'));
  expect(first.flags).toContain('interview-retest');
  expect(first.timeline.naturalization.english).toBe('preparing');
  expect(ids(first, 'visa')).toEqual([]);
  const retest = playTo(first, '2028-12-01');
  retest.stats.english = 40;
  const room = visit(retest, 'visa', 600);
  // The denial is assessed at once, without the denied N-400's filing date.
  const evaluate = us.usRules.evaluate;
  const assessed: (string | undefined)[] = [];
  const spy = vi.spyOn(us.usRules, 'evaluate').mockImplementation((input) => {
    assessed.push(input.timeline.filed.n400);
    return evaluate(input);
  });
  const denied = us.doActivity(room, 'interview');
  spy.mockRestore();
  expect(denied.timeline.filed.n400).toBeUndefined();
  expect(assessed.length).toBeGreaterThan(0);
  expect(assessed.at(-1)).toBeUndefined();
  expect(denied.flags).not.toContain('n400-filed');
  expect(ids(visit(denied, 'visa', 700), 'visa')).toEqual(['n400']);
});
