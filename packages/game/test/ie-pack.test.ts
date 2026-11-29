import { beforeAll, expect, test } from 'vitest';
import { evaluateIrelandFull } from '@uk-immigration/engine';
import { irelandFull2026_11 } from '@uk-immigration/policy-data';
import * as ie from '../src/packs/ie';
import { ieBalance } from '../src/packs/ie/balance';
import { ieEvents } from '../src/packs/ie/events';
import { endingText } from '../src/packs/ie/hooks';
import { ieActions } from '../src/packs/ie/town';

type State = ReturnType<typeof ie.newGame>;
const full = irelandFull2026_11;

beforeAll(async () => {
  for (const { id } of ie.characters) await ie.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = ie.resolve(state, ie.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(ie.sleep(settle(state)));
  return state;
}
/** Sleep until the quarter changes. */
function nextQuarter(state: State) {
  const date = state.date;
  for (let i = 0; i < 12 && state.date === date && !ie.isOver(state); i++)
    state = settle(ie.sleep(settle(state)));
  return settle(state);
}
/** Play on to the quarter that starts on `date`. */
function quarterOf(state: State, date: string) {
  while (state.date < date && !ie.isOver(state)) state = nextQuarter(state);
  return state;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(ie.tick(state, minute - state.day.minute));
  return settle(ie.enter(state, place));
}
const ids = (state: State, place: string) =>
  ie.activities(state, place).map(({ id }) => id);
const pathway = (state: State, column: ie.IeColumn) =>
  ie.pathwayOf(state.result, state.timeline, column)!;
const check = (state: State, column: ie.IeColumn, id: string) =>
  pathway(state, column).checks.find((item) => item.id === id)!;

test('each character opens on their own spring morning with an Irish timeline', () => {
  const gep = ie.newGame('gep', 5, 'en');
  expect(ie.currentEvent(gep)?.id).toBe('opening-gep');
  expect([gep.date, gep.quarter, gep.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(gep.stats).toEqual({
    money: 9_000,
    mood: 66,
    health: 70,
    english: 52,
    career: 30,
  });
  expect(ie.resolve(gep, 'cook').stats.mood).toBe(70);
  expect(gep.timeline.registration.irpExpiresOn).toBe('2028-07-02');
  expect(ie.visaMonthsLeft(gep)).toBe(27);

  const spouse = ie.newGame('spouse', 5, 'en');
  expect(ie.currentEvent(spouse)?.id).toBe('opening-spouse');
  expect(ie.townsfolk(spouse).map((npc) => npc.id)).toContain('cian');
  expect(ie.townsfolk(gep).map((npc) => npc.id)).not.toContain('cian');
  expect(ie.townsfolk(gep).filter((npc) => !npc.characters)).toHaveLength(7);
});

test('the Irish rules engine assesses each route on the day being played', () => {
  const gep = settle(ie.newGame('gep', 5, 'zh-CN'));
  expect(gep.result.columns[0].id).toBe('ie.current-law-2026-11');
  expect(gep.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'IE-NATURALISATION',
    'IE-STAMP4-57',
  ]);
  // The same answers the engine gets on the day: the questionnaire's request.
  const answers = ie.ieAnswers(gep.timeline, gep.day.date);
  expect(answers.simulationDate).toBe('2026-03-10');
  expect(
    evaluateIrelandFull({
      ...ie.ieRequest(answers, 'IE-STAMP4-57'),
      locale: 'zh-CN',
    }).columns[0].pathways[0],
  ).toEqual(pathway(gep, 'stamp'));
  // Without an employer letter and checked records the upgrade is open; the
  // 57 months from 2023-07-03 end on 2028-04-03 (SRC-096).
  expect(pathway(gep, 'stamp').status).toBe('UNKNOWN');
  expect(check(gep, 'stamp', 'IE-B04').status).toBe('UNKNOWN');
  // Residence proofs, referees and the witnessed form are left to play.
  expect(check(gep, 'nat', 'IE-A07').status).toBe('UNKNOWN');
  expect(check(gep, 'nat', 'IE-A08').status).toBe('UNKNOWN');

  const spouse = settle(ie.newGame('spouse', 5, 'zh-CN'));
  expect(spouse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'IE-SPOUSE',
    'IE-STAMP4-IRISH-FAMILY',
  ]);
  // Online renewal opens 12 weeks before the 2027-06-30 expiry (SRC-384).
  expect(full.registration.value.earlyRenewalWeeks).toBe(12);
  expect(ie.progress(spouse).stamp).toMatchObject({ outcome: 'UNKNOWN' });
  const sorted = settle(ie.doActivity(spouse, 'residence-proofs'));
  expect(ie.progress(sorted).stamp).toMatchObject({
    outcome: 'FUTURE',
    earliestDate: '2027-04-07',
  });
  expect(sorted.timeline.proofsThrough).toBe(2026);

  // A new day is assessed when it begins.
  const weekend = nextDay(sorted);
  expect(weekend.day.date).toBe('2026-03-14');
  expect(ie.ieAnswers(weekend.timeline, '2026-03-14').simulationDate).toBe(
    '2026-03-14',
  );
  expect(weekend.result).toEqual(
    ie.evaluateIe(weekend.timeline, '2026-03-14', 'zh-CN'),
  );
});

test('St Patrick’s Day brings the parade and a festival treat', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  state = nextDay(nextDay(state));
  expect(state.day).toMatchObject({
    kind: 'special',
    date: '2026-03-17',
    festival: 'patrick',
  });
  state = visit(state, 'green', ieBalance.festivalStart);
  expect(ids(state, 'green')).toContain('parade');
  const after = settle(ie.doActivity(state, 'parade'));
  expect(after.inventory['shamrock-cupcake']).toBe(1);
  expect(after.flags).toContain('visited-festival:patrick');
});

test('a save survives a JSON round trip and plays the same next quarter', () => {
  const state = settle(ie.newGame('spouse', 7, 'en'));
  const copy = JSON.parse(JSON.stringify(state)) as State;
  expect(copy).toEqual(state);
  expect(nextQuarter(copy)).toEqual(nextQuarter(state));
  expect(nextQuarter(state).date).toBe('2026-06-01');
});

test('the Stamp 4 upgrade opens with a fresh employer letter and ends the story', () => {
  let state = quarterOf(settle(ie.newGame('gep', 5, 'en')), '2028-06-01');
  expect(state.day.date).toBe('2028-06-13');
  expect(pathway(state, 'stamp').status).toBe('UNKNOWN');
  state = visit(state, 'visa', 600);
  expect(ids(state, 'visa')).not.toContain('settle');
  state = visit(state, 'work', 600);
  state = settle(ie.doActivity(state, 'employer-letter'));
  // Recorded on the day it is written.
  expect(state.timeline.work?.employerLetterOn).toBe('2028-06-13');
  state = visit(state, 'council', 720);
  state = settle(ie.doActivity(state, 'revenue-records'));
  expect(pathway(state, 'stamp').status).toBe('MET');
  state = visit(state, 'visa', 780);
  expect(ids(state, 'visa')).toContain('settle');
  const money = state.stats.money;
  const filed = ie.doActivity(state, 'settle');
  expect(filed.ending).toBe('settled');
  expect(filed.stats.money).toBe(money - full.registration.value.fee);
  expect(ie.narrative(filed).at(-1)!.en).toContain('Stamp 4 upgrade');
});

test('a renewal is only filed, not granted: the engine decides once the card expires', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-03-01');
  // The window opens on 2027-04-07, after this quarter's three days.
  for (let day = 0; day < 3; day++) {
    expect(ids(visit(state, 'visa', 600), 'visa')).not.toContain('extend');
    if (day < 2) state = nextDay(state);
  }
  state = nextQuarter(state);
  expect(state.day.date).toBe('2027-06-15');
  state = visit(state, 'visa', 600);
  expect(ids(state, 'visa')).toContain('extend');
  // An Irish citizen's spouse pays no registration fee: free even when broke.
  const broke = { ...state, stats: { ...state.stats, money: -500 } };
  const filed = settle(ie.doActivity(broke, 'extend'));
  expect(filed.stats.money).toBe(-500);
  expect(filed.timeline.registration.renewalPending).toBe(true);
  // No new expiry is recorded.
  expect(filed.timeline.registration.irpExpiresOn).toBe('2027-06-30');
  expect(ie.visaMonthsLeft(filed)).toBe(0);

  // After the expiry the pending renewal leaves lawful status to ISD
  // (PD-321) and the story goes on.
  const later = quarterOf(filed, '2027-09-01');
  expect(later.ending).toBeUndefined();
  expect(check(later, 'stamp', 'IE-B01')).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-321'],
  });
  expect(check(later, 'nat', 'IE-A04').status).toBe('UNKNOWN');
  expect(ie.visaMonthsLeft(later)).toBe(0);
});

test('a lapsed IRP ends the story with both routes unmet', () => {
  const state = quarterOf(settle(ie.newGame('spouse', 5, 'en')), '2027-09-01');
  expect(state.ending).toBe('overstayed');
  expect(state.timeline.lapsed).toBe(true);
  const answers = ie.ieAnswers(state.timeline, state.date);
  expect(answers.registration?.validPermission).toBe(false);
  expect(answers.permissions[0].to).toBe('2027-06-30');
  expect(pathway(state, 'stamp').status).toBe('NOT_MET');
  expect(pathway(state, 'nat').status).toBe('NOT_MET');
  expect(ie.narrative(state).at(-1)!.en).toContain('IRP expired');
});

test('the spouse files for citizenship once only ISD’s check of the pending renewal is open', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-06-01');
  expect(state.day.date).toBe('2027-06-15');
  state = settle(ie.doActivity(visit(state, 'visa', 600), 'extend'));
  state = quarterOf(state, '2027-09-01');
  state = settle(ie.doActivity(visit(state, 'home', 600), 'residence-proofs'));
  state = visit(state, 'college', 660);
  state = settle(ie.doActivity(state, 'witness'));
  state = settle(ie.doActivity(state, 'declaration'));
  expect(ids(state, 'college')).not.toContain('referees');
  for (const npc of ['nora', 'declan', 'aoife']) state.friendship[npc] = 300;
  expect(ids(state, 'college')).toContain('referees');
  state = settle(ie.doActivity(state, 'referees'));
  expect(state.timeline.citizenship.refereeCount).toBe(
    full.naturalisation.identity.value.referees,
  );
  const nat = pathway(state, 'nat');
  expect(nat.status).toBe('UNKNOWN');
  expect(ie.awaitingIsdOnly(state, nat)).toBe(true);
  state = visit(state, 'visa', 780);
  const action = ie
    .activities(state, 'visa')
    .find(({ id }) => id === 'naturalise')!;
  expect(action.label.en).toContain('the Department checks lawful status');
  const money = state.stats.money;
  const filed = ie.doActivity(state, 'naturalise');
  expect(filed.ending).toBe('settled');
  expect(filed.stats.money).toBe(money - full.naturalisation.fee.value.apply);
  expect(filed.flags).toContain('applied-nat');
  expect(ie.narrative(filed).at(-1)!.en).toContain('citizenship application');
});

test('a move is reported within the day, and only offered while that is possible', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  expect(full.addressChange.value.hours).toBe(48);
  const late = visit(state, 'home', 1380);
  expect(ids(late, 'home')).not.toContain('rent-brighter-home');
  state = visit(state, 'home', 1200);
  state = settle(ie.doActivity(state, 'rent-brighter-home'));
  expect(state.flags).toContain('moved-on:2026-03-10');
  expect(
    pathway(state, 'stamp').checks.find(({ id }) => id === 'IE-B01')!.status,
  ).toBe('NOT_MET');
  state = settle(ie.doActivity(state, 'report-address'));
  expect(state.timeline.registration.addressCurrent).toBe(true);
  expect(state.flags).not.toContain('address-report-due');
  // review109g-2 suggestion: the report day is kept with the move.
  expect(state.timeline.moves).toEqual([
    { movedOn: '2026-03-10', reportedOn: '2026-03-10' },
  ]);
});

test('a lease that ends on a low balance is a move to report the next morning', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  state = visit(state, 'home', 600);
  state = settle(ie.doActivity(state, 'rent-brighter-home'));
  state = settle(ie.doActivity(state, 'report-address'));
  state = { ...state, stats: { ...state.stats, money: 1_000 } };
  // End the quarter without answering the next morning's cards.
  let next = state;
  for (let i = 0; i < 12 && next.date === state.date; i++)
    next = ie.sleep(settle(next));
  expect(next.flags).not.toContain('brighter-home');
  expect(ie.currentEvent(next)?.id).toBe('system-lease-ended');
  next = ie.resolve(next, 'move-back');
  expect(next.flags).toContain(`moved-on:${next.day.date}`);
  expect(next.timeline.registration.addressCurrent).toBe(false);
});

test('a trip may not skip the last working day before the IRP expiry', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2026-09-01');
  state = visit(state, 'station', 600);
  // Six months from 2026-09-08 resume on 2027-06-15, the last working day
  // on or before the 2027-06-30 expiry.
  expect(ids(state, 'station')).toEqual(
    expect.arrayContaining(['travel-1', 'travel-3', 'travel-6']),
  );
  state = quarterOf(state, '2027-03-01');
  state = visit(state, 'station', 600);
  // Three months from 2027-03-09 resume on 2027-09-14: no day left to renew.
  expect(ids(state, 'station')).toContain('travel-1');
  expect(ids(state, 'station')).not.toContain('travel-3');
  expect(ids(state, 'station')).not.toContain('travel-6');
  // A filed renewal sets no new expiry: a return after 06-30 is still out.
  state = quarterOf(state, '2027-06-01');
  state = settle(ie.doActivity(visit(state, 'visa', 600), 'extend'));
  expect(ids(visit(state, 'station', 700), 'station')).not.toContain(
    'travel-1',
  );
});

test('the diary casts a line at the canal lock', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  state = visit(state, 'pond', 600);
  state = settle(ie.fish(state, true));
  expect(JSON.stringify(ie.narrative(state))).toContain('the canal lock');
});

// review109g-1
test('the spouse renews only when the engine finds the renewal met that day', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-06-01');
  state = visit(state, 'home', 600);
  state = settle(ie.doActivity(state, 'rent-brighter-home'));
  expect(check(state, 'stamp', 'IE-B01').status).toBe('NOT_MET');
  expect(pathway(state, 'stamp').status).toBe('NOT_MET');
  expect(ids(visit(state, 'visa', 720), 'visa')).not.toContain('extend');
  state = settle(ie.doActivity(visit(state, 'home', 740), 'report-address'));
  expect(pathway(state, 'stamp').status).toBe('MET');
  state = visit(state, 'visa', 760);
  expect(ids(state, 'visa')).toContain('extend');
  const filed = settle(ie.doActivity(state, 'extend'));
  // The filing day is kept with the pending renewal.
  expect(filed.timeline.renewalFiledOn).toBe('2027-06-15');
});

test('the GEP renewal goes to DETE first; the IRP renewal needs the new permit', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  // DETE takes renewals within 4 months of the permit expiry (SRC-394).
  expect(full.work.permitRenewal.value.windowMonths).toBe(4);
  state = quarterOf(state, '2027-12-01');
  expect(ids(visit(state, 'work', 600), 'work')).not.toContain(
    'permit-renewal',
  );
  state = quarterOf(state, '2028-03-01');
  state = visit(state, 'work', 600);
  expect(ids(state, 'work')).toContain('permit-renewal');
  const money = state.stats.money;
  state = settle(ie.doActivity(state, 'permit-renewal'));
  expect(state.stats.money).toBe(money - full.work.fees.value.gepRenewLong);
  expect(state.timeline.permitRenewalFiledOn).toBe('2028-03-14');
  // DETE's decision is not assumed: no IRP renewal is pending or offered.
  expect(state.timeline.registration.renewalPending).toBeUndefined();
  state = quarterOf(state, '2028-06-01');
  expect(ids(visit(state, 'visa', 600), 'visa')).not.toContain('extend');
  const lapsed = quarterOf(state, '2028-09-01');
  expect(lapsed.ending).toBe('overstayed');
  expect(ie.narrative(lapsed).at(-1)!.en).toContain('DETE');
});

test('a lapsed GEP story no longer counts the employment permit as valid', () => {
  const state = quarterOf(settle(ie.newGame('gep', 5, 'en')), '2028-09-01');
  expect(state.ending).toBe('overstayed');
  expect(
    ie.ieAnswers(state.timeline, state.date).work?.validCorrespondingPermission,
  ).toBe(false);
  expect(check(state, 'stamp', 'IE-B03').status).toBe('NOT_MET');
});

test('the time-limit ending only says the player qualified when an application was open', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-06-01');
  state = settle(ie.doActivity(visit(state, 'visa', 600), 'extend'));
  state = quarterOf(state, '2027-09-01');
  expect(ie.awaitingIsdOnly(state, pathway(state, 'nat'))).toBe(false);
  expect(endingText(state, 'timeout').en).not.toContain('already qualified');
});

test('the last renewal chance is the last open hour on the last playable day before expiry', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-06-01');
  expect(ie.lastFilingTime(state)).toEqual({ date: '2027-06-23', minute: 960 });
  state = nextDay(nextDay(state));
  expect(state.day.date).toBe('2027-06-23');
  expect(ids(visit(state, 'visa', 960), 'visa')).toContain('extend');
  const late = visit(state, 'visa', 961);
  expect(ids(late, 'visa')).not.toContain('extend');
  expect(ie.filingMissed(late)).toBe(true);
  expect(ie.filingMissed(visit(state, 'visa', 960))).toBe(false);
});

test('a festival moved past its customary date is held as a late celebration', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  state = quarterOf(state, '2027-06-01');
  state = nextDay(nextDay(state));
  expect(state.day).toMatchObject({
    date: '2027-06-23',
    festival: 'bloomsday-late',
  });
  const festival = ie.festivals.find(({ id }) => id === state.day.festival)!;
  expect(festival.name.en).not.toBe('Bloomsday');
  expect(ids(visit(state, 'green', 600), 'green')).toContain('reading');
  // On the customary date the festival keeps its own name.
  let on = settle(ie.newGame('gep', 5, 'en'));
  on = nextDay(nextDay(on));
  expect(on.day).toMatchObject({ date: '2026-03-17', festival: 'patrick' });
});

test('no card names a day the game cannot be on', () => {
  const cards = [
    ...ie.ieCharacters.flatMap((character) => character.events),
    ...ieEvents,
  ];
  for (const card of cards)
    expect(`${card.text.zhCN}${card.text.en}`, card.id).not.toMatch(
      /圣诞早上|除夕|Christmas morning|New Year’s Eve|All-Ireland final|cygnets/,
    );
  const spring = cards.find(({ id }) => id === 'sp-spring-festival')!;
  expect(spring.when).toContainEqual({ dayKind: 'special' });
});

test('a cheaper house share chosen abroad is a move recorded back home', () => {
  let state = settle(ie.newGame('gep', 5, 'en'));
  state = visit(state, 'station', 600);
  // No pay while away, so two quarters in the red bring the debt card.
  state = {
    ...state,
    stats: { ...state.stats, money: 6_000 },
    timeline: { ...state.timeline, netIncome: 0 },
  };
  state = ie.doActivity(state, 'travel-6');
  while (state.pendingEvent && state.pendingEvent !== 'system-debt')
    state = ie.resolve(state, ie.currentEvent(state)!.choices[0].id);
  expect(state.pendingEvent).toBe('system-debt');
  expect(state.trip).toBeDefined();
  state = ie.resolve(state, 'cheap');
  expect(state.timeline.registration.addressCurrent).toBe(true);
  while (state.trip && state.pendingEvent)
    state = ie.resolve(state, ie.currentEvent(state)!.choices[0].id);
  expect(state.trip).toBeUndefined();
  // The move happens on the first morning back, when it can be reported.
  for (let i = 0; i < 6 && state.pendingEvent !== 'system-share-move'; i++)
    state = ie.resolve(state, ie.currentEvent(state)!.choices[0].id);
  expect(state.pendingEvent).toBe('system-share-move');
  state = ie.resolve(state, 'move');
  expect(state.flags).toContain(`moved-on:${state.day.date}`);
  expect(state.timeline.registration.addressCurrent).toBe(false);
});

// Task 130: IE-A08 reads the years of residence claimed from the residence
// clock; `requiredYears` lists only other years ISD names.
test('residence proofs cover each claimed year with a strong and a supporting document', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  const unsorted = ie.ieAnswers(state.timeline, state.day.date);
  expect(unsorted.citizenship?.residenceEvidence).toEqual({
    requiredYears: [],
    years: [],
  });
  expect(check(state, 'nat', 'IE-A08').status).toBe('UNKNOWN');
  state = settle(ie.doActivity(state, 'residence-proofs'));
  expect(
    ie.ieAnswers(state.timeline, state.day.date).citizenship?.residenceEvidence,
  ).toEqual({
    requiredYears: [],
    years: [2024, 2025, 2026].map((year) => ({
      year,
      strong: 1,
      supporting: 1,
    })),
  });
  expect(check(state, 'nat', 'IE-A08').status).toBe('MET');
  // A new calendar year in the year before filing needs its own proofs.
  state = quarterOf(state, '2027-03-01');
  expect(check(state, 'nat', 'IE-A08').status).toBe('UNKNOWN');
  expect(check(state, 'nat', 'IE-A08').explanation).toContain('2027');
  state = settle(ie.doActivity(visit(state, 'home', 600), 'residence-proofs'));
  expect(check(state, 'nat', 'IE-A08').status).toBe('MET');
});

// review109g-2
test('a lapsed GEP story points to the Stamp 4 upgrade, with or without a DETE filing', () => {
  const lapsed = quarterOf(settle(ie.newGame('gep', 5, 'en')), '2028-09-01');
  const text = ie.narrative(lapsed).at(-1)!;
  expect(lapsed.ending).toBe('overstayed');
  expect(text.en).toContain('Stamp 4 upgrade');
  expect(text.en).not.toMatch(/renew online/);
  expect(text.zhCN).not.toContain('在线续期');
  let filed = quarterOf(settle(ie.newGame('gep', 5, 'en')), '2028-03-01');
  filed = settle(ie.doActivity(visit(filed, 'work', 600), 'permit-renewal'));
  const after = ie.narrative(quarterOf(filed, '2028-09-01')).at(-1)!;
  expect(after.en).toContain('Stamp 4 upgrade');
  expect(after.en).toContain('DETE');
});

test('the time-limit ending says a filing left to the Department’s check could be made, not that she qualified', () => {
  let state = settle(ie.newGame('spouse', 5, 'en'));
  state = settle(ie.doActivity(state, 'residence-proofs'));
  state = quarterOf(state, '2027-06-01');
  state = settle(ie.doActivity(visit(state, 'visa', 600), 'extend'));
  state = quarterOf(state, '2027-09-01');
  state = settle(ie.doActivity(visit(state, 'home', 600), 'residence-proofs'));
  state = visit(state, 'college', 660);
  state = settle(ie.doActivity(state, 'witness'));
  state = settle(ie.doActivity(state, 'declaration'));
  for (const npc of ['nora', 'declan', 'aoife']) state.friendship[npc] = 300;
  state = settle(ie.doActivity(state, 'referees'));
  expect(ie.awaitingIsdOnly(state, pathway(state, 'nat'))).toBe(true);
  const text = endingText(state, 'timeout');
  expect(text.en).not.toContain('already qualified');
  expect(text.en).toContain('the Department checks lawful status');
  expect(text.zhCN).toContain('合法身份由司法部核对');
});

test('the Spring Festival call and line do not claim the day is New Year', () => {
  const card = ie.ieCharacters
    .find(({ id }) => id === 'spouse')!
    .events.find(({ id }) => id === 'sp-spring-festival')!;
  const line = ie.npcs
    .find(({ id }) => id === 'cian')!
    .lines.find(({ text }) => text.en.includes('Chengdu'))!;
  for (const text of [card.text, line.text]) {
    expect(text.zhCN).not.toMatch(/正是过年|这时候在过年/);
    expect(text.en).not.toMatch(/Spring Festival time/);
  }
});

test('the move note keeps the advance notice duty and the GEP renewal source links to the GEP page', () => {
  const rent = ieActions.find(({ id }) => id === 'rent-brighter-home')!;
  expect(rent.note!.zhCN).toContain('s9(2)(c)(i)');
  expect(rent.note!.zhCN).not.toContain('可以先');
  expect(rent.note!.en).not.toMatch(/You may tell/);
  expect(rent.note!.en).toMatch(/simplif/);
  expect(full.addressChange.value.hours).toBe(48);
  expect(full.addressChange.sources[0].locator).toContain('s9(2)(c)');
  expect(full.work.permitRenewal.sources[0]).toMatchObject({
    srcId: 'SRC-394',
    url: expect.stringContaining('general-employment-permit'),
  });
});

test('a call during a trip is assessed abroad and offers nothing that needs Ireland', () => {
  let state = settle(ie.newGame('gep', 2, 'en'));
  state = ie.doActivity(visit(state, 'station', 600), 'travel-6');
  while (state.pendingEvent && state.pendingEvent !== 'gep-mum-call') {
    const event = ie.currentEvent(state)!;
    state = ie.resolve(state, event.choices[0].id);
  }
  if (state.pendingEvent === 'gep-mum-call') {
    expect(state.trip).toBeDefined();
    const labels = ie.currentEvent(state)!.choices.map(({ label }) => label.en);
    expect(labels.join(' ')).not.toMatch(/window|canal/);
  }
  const abroad = settle(
    ie.doActivity(
      visit(settle(ie.newGame('gep', 5, 'en')), 'station', 600),
      'travel-1',
    ),
  );
  expect(abroad.trip).toBeUndefined();
  const during = {
    ...settle(ie.newGame('gep', 5, 'en')),
    trip: { from: '2026-03-10', to: '2026-09-10' },
  };
  expect(ie.isAbroad(during)).toBe(true);
  expect(
    ie.ieAnswers(during.timeline, during.day.date, true).currentLocation,
  ).toBe('elsewhere');
  expect(ie.ieRules.evaluate({ ...during, locale: 'en' })).toEqual(
    ie.evaluateIe(during.timeline, during.day.date, 'en', true),
  );
});
