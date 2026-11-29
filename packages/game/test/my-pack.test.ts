import { beforeAll, expect, test } from 'vitest';
import { malaysiaFull2026_11 } from '@uk-immigration/policy-data';
import * as my from '../src/packs/my';
import { quarterWorkday } from '../src/packs/my/rules';

type State = ReturnType<typeof my.newGame>;
const values = malaysiaFull2026_11.values;

beforeAll(async () => {
  for (const { id } of my.characters) await my.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = my.resolve(state, my.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep on to the first day of the next quarter. */
function quarterLater(from: State) {
  let next = settle(from);
  for (let i = 0; i < 12 && next.date === from.date && !my.isOver(next); i++)
    next = settle(my.sleep(next));
  return next;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(my.tick(state, minute - state.day.minute));
  return settle(my.enter(state, place));
}
/** The same story moved to the workday of a later quarter. */
function on(state: State, date: string) {
  const next = structuredClone(settle(state));
  next.date = date;
  next.quarter = Math.ceil((Number(date.slice(5, 7)) + 1) / 3) as never;
  if (next.quarter > 4) next.quarter = 1 as never;
  next.day = { ...next.day, date: quarterWorkday(date), minute: 420 };
  next.result = my.myRules.evaluate({
    date,
    timeline: next.timeline,
    locale: 'en',
  });
  return next;
}
const ids = (state: State, place: string) =>
  my.activities(state, place).map(({ id }) => id);
const statusOf = (state: State, check: string) =>
  state.result.columns[0].pathways
    .flatMap((pathway) => pathway.checks)
    .find(({ id }) => id === check)?.status;

test('each character opens on a Taman Bayu spring morning', () => {
  const ep = my.newGame('ep', 5, 'en');
  expect(my.currentEvent(ep)?.id).toBe('opening-ep');
  expect([ep.date, ep.quarter, ep.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(ep.stats).toEqual({
    money: 60_000,
    mood: 66,
    health: 72,
    malay: 20,
    career: 35,
  });
  expect(my.resolve(ep, 'walk').stats.mood).toBe(70);
  // Months left from the first workday to each pass's last day.
  expect(my.visaMonthsLeft(ep)).toBe(35);
  expect(my.visaMonthsLeft(my.newGame('spouse', 5, 'en'))).toBe(41);
  const spouse = my.newGame('spouse', 5, 'en');
  expect(my.currentEvent(spouse)?.id).toBe('opening-spouse');
  expect(my.townsfolk(spouse).map((npc) => npc.id)).toContain('daniel');
  expect(my.townsfolk(ep).map((npc) => npc.id)).not.toContain('daniel');
  expect(my.townsfolk(ep)).toHaveLength(7);
});

test('the Malaysian rules engine assesses each character’s routes', () => {
  const ep = my.newGame('ep', 5, 'zh-CN');
  expect(ep.result.columns[0].id).toBe(malaysiaFull2026_11.ruleSetId);
  expect(ep.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'my.pr.was',
    'my.pass.rpt',
  ]);
  // Five years on student and employment passes from 2022-09-01 (SRC-505 §5.4(b)).
  expect(my.progress(ep).pr).toMatchObject({
    outcome: 'FUTURE',
    earliestDate: '2027-09-01',
  });
  // Three years on the Employment Pass from 2024-03-01 (SRC-525).
  expect(my.progress(ep).pass).toMatchObject({
    outcome: 'FUTURE',
    earliestDate: '2027-03-01',
  });
  expect(statusOf(ep, 'my.pr.referees')).toBe('NOT_MET');
  expect(statusOf(ep, 'my.pr.sponsor')).toBe('NOT_MET');
  const spouse = my.newGame('spouse', 5, 'zh-CN');
  expect(spouse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'my.pr.wife',
    'my.pass.spouse-ltsvp',
  ]);
  // Three years married from 2024-05-18 (SRC-505 §5.1(c)).
  expect(my.progress(spouse).pr).toMatchObject({
    outcome: 'FUTURE',
    earliestDate: '2027-05-18',
  });
  expect(my.progress(spouse).pass.outcome).toBe('MET');
  expect(statusOf(spouse, 'my.pr.sponsor')).toBe('MET');
});

test('referees and a sponsor join the assessment from the next quarter', () => {
  let state = settle(my.newGame('ep', 5, 'en'));
  state.friendship.lim = 200;
  state = visit(state, 'cafe', 600);
  expect(my.npcAt(state, 'lim')).toBe('cafe');
  state = my.talk(state, 'lim');
  expect(state.pendingEvent).toBe('heart-lim-2');
  state = settle(state);
  expect(state.timeline.records.at(-1)).toEqual({
    kind: 'referee',
    on: '2026-03-10',
    npc: 'lim',
  });
  // Agreed mid-quarter: today's assessment, dated 2026-03-01, has no referee.
  expect(my.requestOn(state.timeline, state.date).citizenReferees).toBe(0);
  const later = quarterLater(state);
  expect(later.date).toBe('2026-06-01');
  expect(my.requestOn(later.timeline, later.date).citizenReferees).toBe(1);
  expect(statusOf(later, 'my.pr.referees')).toBe('NOT_MET');
});

test('only the authorities’ own checks open the permanent residence application', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  start.timeline.records.push(
    { kind: 'referee', on: '2026-03-10', npc: 'lim' },
    { kind: 'referee', on: '2026-03-10', npc: 'kamala' },
    { kind: 'sponsor', on: '2026-03-10' },
  );
  const early = on(start, '2027-06-01');
  expect(ids(visit(early, 'visa', 600), 'visa')).not.toContain('settle');
  const state = visit(on(start, '2027-09-01'), 'visa', 600);
  const pathway = my.pathwayOf(state.result, state.timeline, 'pr')!;
  expect(pathway.status).toBe('UNKNOWN');
  expect(
    pathway.checks
      .filter((c) => c.kind === 'requirement' && c.status !== 'MET')
      .map((c) => c.id)
      .sort(),
  ).toEqual([
    'my.pr.discretion',
    'my.pr.field-recognition',
    'my.pr.prohibited-classes',
  ]);
  expect(my.progress(state).pr.outcome).toBe('READY');
  const settle_ = my.activities(state, 'visa').find((a) => a.id === 'settle')!;
  expect(settle_.label.en).toContain(`RM${values.prFeeRm.value}`);
  expect(settle_.label.en).toContain('RM750');
  expect(settle_.note?.en).toContain('regulator recognition');
  // Free to file: the fee is due after approval, so even a debt is no bar.
  state.stats.money = -100;
  const filed = my.doActivity(state, 'settle');
  expect(filed.ending).toBe('settled');
  expect(filed.stats.money).toBe(-100);
  expect(filed.flags).toContain('applied-pr');
  expect(my.narrative(filed).at(-1)?.en).toContain('department to decide');
});

test('Labour Day brings the tug of war and satay', () => {
  let state = settle(my.newGame('spouse', 5, 'en'));
  while (state.day.kind !== 'special') state = settle(my.sleep(state));
  expect([state.day.date, state.day.festival]).toEqual([
    '2026-05-01',
    'labour-day',
  ]);
  state = visit(state, 'green', 600);
  const after = my.doActivity(state, 'tug-of-war');
  expect(after.inventory.satay).toBe(1);
  expect(after.flags).toContain('visited-festival:labour-day');
  expect(after.outcome?.text?.en).toContain('tug of war');
});

test('a yearly tax return and a pay rise meet the RP-T requirements', () => {
  let state = visit(settle(my.newGame('ep', 5, 'en')), 'tax', 600);
  expect(ids(state, 'tax')).toEqual(['tax-return']);
  state = my.doActivity(state, 'tax-return');
  expect(state.flags).toContain('tax-filed-2025');
  expect(ids(state, 'tax')).toEqual(['tax-pay']);
  state = settle(my.doActivity(state, 'tax-pay'));
  expect(state.flags).toContain('tax-paid-2025');
  expect(ids(state, 'tax')).toEqual([]);
  state.timeline.records.push({ kind: 'salary', on: '2026-03-10', rm: 15_500 });
  const later = on(state, '2027-03-01');
  expect(my.requestOn(later.timeline, later.date).rpt?.taxYearsPaid).toBe(
    values.rpt.value.taxYears,
  );
  expect(my.pathwayOf(later.result, later.timeline, 'pass')?.status).toBe(
    'MET',
  );
  expect(ids(visit(later, 'tax', 600), 'tax')).toEqual(['tax-return']);
});

test('a save survives a JSON round trip after a trip home', () => {
  let state = visit(settle(my.newGame('spouse', 9, 'en')), 'station', 600);
  state = settle(my.doActivity(state, 'travel-1'));
  const back = quarterLater(state);
  expect(back.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10', reason: 'other' },
  ]);
  const copy = JSON.parse(JSON.stringify(back)) as State;
  expect(quarterLater(copy)).toEqual(quarterLater(back));
});

test('trips never carry the player past the pass’s last workday', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  const late = visit(on(start, '2028-09-01'), 'station', 600);
  // Back in the quarter of 2028-12-01, whose workday is in the pass.
  expect(ids(late, 'station')).toEqual(['travel-1', 'leave']);
});

test('a renewal filed in time ends the story pending, not overstayed', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  start.timeline.records.push(
    { kind: 'referee', on: '2026-03-10', npc: 'lim' },
    { kind: 'referee', on: '2026-03-10', npc: 'selvam' },
    { kind: 'sponsor', on: '2026-03-10' },
  );
  const last = on(start, '2028-12-01');
  expect(my.visaMonthsLeft(last)).toBe(2);
  expect(ids(visit(last, 'visa', 600), 'visa')).not.toContain('extend');
  const centre = visit(last, 'esd', 600);
  const [extend] = my.activities(centre, 'esd');
  expect(extend.id).toBe('extend');
  expect(extend.note?.en).toContain('not as an overstay');
  const filed = my.doActivity(centre, 'extend');
  expect(filed.flags).toContain('renewal-filed');
  expect(filed.timeline.passes.at(-1)?.to).toBe('2029-02-28');
  expect(my.activities(filed, 'esd')).toEqual([]);
  // The story stops on the pass's last day with the renewal undecided.
  const pending = quarterLater(filed);
  expect([pending.ending, pending.date]).toEqual([
    'decision-pending',
    '2029-02-28',
  ]);
  const ending = my.narrative(pending).at(-1)?.en;
  expect(ending).toContain('2029-02-28');
  expect(ending).toContain('awaits the authorities’ decision');
  expect(ending).not.toMatch(/overstay|ended before you renewed/);
  // On that day the pass still counts, so the route is pending the
  // department's own checks rather than unmet.
  expect(statusOf(pending, 'my.pr.qualifying-pass')).toBe('MET');
  expect(my.pathwayOf(pending.result, pending.timeline, 'pr')?.status).toBe(
    'UNKNOWN',
  );

  // Without a renewal the pass lapses and the story ends as overstayed.
  const lapsed = quarterLater(last);
  expect([lapsed.ending, lapsed.date]).toEqual(['overstayed', '2029-03-01']);
  expect(my.narrative(lapsed).at(-1)?.en).toContain('ended before you renewed');
  expect(statusOf(lapsed, 'my.pr.qualifying-pass')).toBe('NOT_MET');
  expect(my.pathwayOf(lapsed.result, lapsed.timeline, 'pr')?.status).toBe(
    'NOT_MET',
  );
});

test('months left and expiry follow the day, not the quarter', () => {
  const state = on(settle(my.newGame('spouse', 5, 'en')), '2029-06-01');
  state.day.date = '2029-08-15';
  expect([my.visaMonthsLeft(state), my.passExpired(state)]).toEqual([0, false]);
  state.day.date = '2029-09-01';
  expect([my.visaMonthsLeft(state), my.passExpired(state)]).toEqual([0, true]);
});

// review115g-1
test('RP-T counts only the latest unbroken run of paid tax years', () => {
  const start = settle(my.newGame('ep', 1, 'en'));
  start.timeline.records.push({ kind: 'salary', on: '2026-03-10', rm: 15_500 });
  // Skip the 2025 return and file only 2026's, in 2027.
  let state = visit(on(start, '2027-03-01'), 'tax', 600);
  const filing = my.activities(state, 'tax').map(({ id }) => id);
  expect(filing).toContain('tax-return');
  state = settle(my.doActivity(state, 'tax-return'));
  // A filed return is not yet a paid year.
  let later = on(state, '2027-09-01');
  expect(my.requestOn(later.timeline, later.date).rpt?.taxYearsPaid).toBe(0);
  state = settle(my.doActivity(state, 'tax-pay'));
  later = on(state, '2027-09-01');
  // 2026 is paid but 2025 is not, so the run is one year, not two.
  expect(my.requestOn(later.timeline, later.date).rpt?.taxYearsPaid).toBe(1);
  expect(my.pathwayOf(later.result, later.timeline, 'pass')?.status).toBe(
    'NOT_MET',
  );
});

test('the Employment Pass renewal opens three months before expiry', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  const early = visit(on(start, '2028-09-01'), 'esd', 600);
  expect(early.day.date).toBe('2028-09-12');
  expect(ids(early, 'esd')).not.toContain('extend');
  const last = visit(on(start, '2028-12-01'), 'esd', 600);
  expect(ids(last, 'esd')).toContain('extend');
  expect(values.employmentPass.value.renewalWindowMonths).toBe(3);
});

test('an ending counts months from the ending date', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  const last = on(start, '2028-12-01');
  const lapsed = quarterLater(last);
  expect(lapsed.ending).toBe('overstayed');
  expect([my.passExpired(lapsed), my.visaMonthsLeft(lapsed)]).toEqual([
    true,
    0,
  ]);
  const pending = quarterLater(
    my.doActivity(visit(last, 'esd', 600), 'extend'),
  );
  expect(pending.ending).toBe('decision-pending');
  expect([my.passExpired(pending), my.visaMonthsLeft(pending)]).toEqual([
    false,
    0,
  ]);
});

test('the RP-T bar says its date assumes a renewal without a break', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  const state = on(start, '2028-12-01');
  const pass = my.pathwayOf(state.result, state.timeline, 'pass')!;
  expect(pass.status).toBe('NOT_MET');
  expect(my.progress(state).pass).toMatchObject({
    outcome: 'FUTURE_RENEWAL',
    earliestDate: '2029-03-01',
  });
});

test('the New Year countdown runs on the night of 31 December', () => {
  const state = settle(on(settle(my.newGame('spouse', 5, 'en')), '2026-12-01'));
  state.quarter = 1;
  expect(my.myGameContent.calendar!(state)).toEqual({
    date: '2026-12-31',
    festival: 'new-year',
  });
  const countdown = my.myGameContent.actions.find(
    ({ id }) => id === 'countdown',
  )!;
  const start = countdown.when!.find((c) => 'minuteMin' in c) as {
    minuteMin: number;
  };
  // Open from 21:00; the countdown itself runs on to just before midnight.
  expect(start.minuteMin).toBe(21 * 60);
});

test('permanent residence closes on the day the pass ends', () => {
  const start = settle(my.newGame('ep', 5, 'en'));
  start.timeline.records.push(
    { kind: 'referee', on: '2026-03-10', npc: 'lim' },
    { kind: 'referee', on: '2026-03-10', npc: 'selvam' },
    { kind: 'sponsor', on: '2026-03-10' },
  );
  const state = visit(on(start, '2027-09-01'), 'visa', 600);
  expect(ids(state, 'visa')).toContain('settle');
  // A pass ending mid-quarter, before today's working day.
  state.timeline.passes.at(-1)!.to = '2027-09-10';
  expect(state.day.date > '2027-09-10').toBe(true);
  expect(ids(state, 'visa')).not.toContain('settle');
});

// Task 131: professional visit passes count apart, and only a combined
// five years is pending (PD-426, PD-407). Ananya held none, so her student
// and Employment Pass run stays one unbroken five years.
test('the fully foreign route reads the student and Employment Pass run as one', () => {
  const start = settle(my.newGame('ep', 5, 'zh-CN'));
  start.timeline.records.push(
    { kind: 'referee', on: '2026-03-10', npc: 'lim' },
    { kind: 'referee', on: '2026-03-10', npc: 'selvam' },
    { kind: 'sponsor', on: '2026-03-10' },
  );
  const check = (state: State) =>
    my
      .pathwayOf(state.result, state.timeline, 'pr')!
      .checks.find(({ id }) => id === 'my.pr.qualifying-pass')!;
  const before = on(start, '2027-06-01');
  expect(check(before).status).toBe('NOT_MET');
  expect(my.progress(before).pr).toMatchObject({
    outcome: 'FUTURE',
    earliestDate: '2027-09-01',
  });
  for (const date of ['2027-09-01', '2028-12-01']) {
    const state = on(start, date);
    expect(check(state).status).toBe('MET');
    expect(check(state).pendingDetails ?? []).not.toContain('PD-426');
    expect(my.progress(state).pr.outcome).toBe('READY');
  }
});

// review115g-2
test('the New Year countdown can be joined any time after 21:00', () => {
  let state = settle(on(settle(my.newGame('spouse', 5, 'en')), '2026-12-01'));
  state.quarter = 1;
  for (let i = 0; i < 6 && state.day.kind !== 'special'; i++)
    state = settle(my.sleep(state));
  expect([state.day.date, state.day.festival]).toEqual([
    '2026-12-31',
    'new-year',
  ]);
  for (const minute of [1260, 1355, 1425]) {
    const at = visit(state, 'green', minute);
    expect(ids(at, 'green'), String(minute)).toContain('countdown');
    const after = my.doActivity(at, 'countdown');
    expect(after.day.date).toBe('2026-12-31');
    expect(after.day.minute).toBeLessThan(24 * 60);
    expect(after.outcome?.text?.en).toContain('Fireworks');
    expect(after.inventory['kuih-bangkit']).toBe(1);
  }
});

test('the last renewal day says when the counter opens and the latest start', () => {
  const morning = on(settle(my.newGame('spouse', 5, 'en')), '2029-06-01');
  expect([morning.day.date, morning.day.minute]).toEqual(['2029-06-12', 420]);
  const notice = my.renewalNotice(morning)!;
  expect(notice.en).toContain('8:00');
  expect(notice.en).toContain('16:00');
  // Not open yet: no place to send the player to.
  expect(my.renewalPlace(morning)).toBeNull();
  const open = settle(my.tick(morning, 60));
  expect(my.renewalPlace(open)).toBe('visa');
  const late = settle(my.tick(morning, 16 * 60 - 420 + 10));
  expect(my.renewalPlace(late)).toBeNull();
});
