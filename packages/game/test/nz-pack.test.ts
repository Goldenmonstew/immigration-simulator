import { beforeAll, expect, test } from 'vitest';
import {
  evaluateNewZealand,
  evaluateNewZealandFull,
} from '@uk-immigration/engine';
import {
  newZealand2026_11,
  newZealandFull2026_11,
  nzResidentParameters,
} from '@uk-immigration/policy-data';
import { createGame } from '../src/game';
import * as nz from '../src/packs/nz';

type State = ReturnType<typeof nz.newGame>;

beforeAll(async () => {
  for (const { id } of nz.characters) await nz.loadCharacter(id);
});

/** Take each event's first choice until nothing is pending. */
function settle(state: State) {
  while (state.pendingEvent)
    state = nz.resolve(state, nz.currentEvent(state)!.choices[0].id);
  return state;
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(nz.sleep(settle(state)));
  return state;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(nz.tick(state, minute - state.day.minute));
  return settle(nz.enter(state, place));
}

/** Jump to a later quarter, its assessment and its playable workday. */
function jump(from: State, date: string, day: string) {
  const state = structuredClone(from);
  state.date = date;
  state.day = { ...state.day, date: day, minute: 540, done: [] };
  state.result = nz.nzRules.evaluate(state);
  return state;
}

test('each character opens on their own autumn morning with a resident visa', () => {
  const nurse = nz.newGame('nurse', 5, 'en');
  expect(nz.currentEvent(nurse)?.id).toBe('opening-nurse');
  // Quarter 2 is March to May: autumn in the southern hemisphere.
  expect([nurse.date, nurse.quarter, nurse.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(nurse.stats).toEqual({
    money: 14_000,
    mood: 66,
    health: 70,
    tereo: 8,
    career: 40,
  });
  expect(nz.resolve(nurse, 'coffee').stats.mood).toBe(70);
  // The general categories' travel conditions run two years from the
  // first day as a resident (SRC-072 R5.66.5(a)).
  expect(newZealand2026_11.values.travelYears.value.general).toBe(2);
  expect(nz.travelEnd(nurse)).toBe('2027-08-17');
  expect(nz.visaMonthsLeft(nurse)).toBe(17);

  const partner = nz.newGame('partner', 5, 'en');
  expect(nz.currentEvent(partner)?.id).toBe('opening-partner');
  expect(partner.timeline.residentVisa).toEqual({
    granted: '2026-01-20',
    category: 'general',
  });
  expect(nz.travelEnd(partner)).toBe('2028-01-19');
  expect(nz.townsfolk(partner).map((npc) => npc.id)).toContain('aroha');
  expect(nz.townsfolk(nurse).map((npc) => npc.id)).not.toContain('aroha');
  expect(nz.townsfolk(nurse).filter((npc) => !npc.characters)).toHaveLength(7);
});

test('the New Zealand rules engine assesses the permanent resident visa and citizenship', () => {
  const nurse = nz.newGame('nurse', 5, 'zh-CN');
  expect(nurse.result.columns[0].id).toBe(newZealandFull2026_11.ruleSetId);
  expect(nurse.result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'NZ-PRV',
    'NZ-CITIZENSHIP',
  ]);
  // 730 days from the onshore grant on 2025-08-18 (SRC-072 RV2.5). The fee
  // is paid with the application, so the bar names the time requirement.
  expect(nz.progress(nurse).prv).toEqual({
    outcome: 'TIME_ONLY',
    earliestDate: '2027-08-18',
    percent: 27,
  });
  // The full assessment gives no citizenship date yet. The bar keeps the
  // result page's outcome and fills with the engine's presence projection
  // (SRC-070 s8).
  expect(nz.pathwayOf(nurse.result, 'cit')?.status).toBe('NOT_MET');
  expect(
    evaluateNewZealand({
      ...nurse.timeline,
      simulationDate: nurse.date,
    }).pathways.find(({ id }) => id === 'NZ-CITIZENSHIP')?.earliestDate,
  ).toBe('2030-04-15');
  // The bar draws towards the presence date; the label stays "not met".
  expect(nz.progress(nurse).cit).toEqual({
    outcome: 'NOT_MET',
    earliestDate: '2030-04-15',
    percent: 11,
  });
  const partner = nz.newGame('partner', 5, 'zh-CN');
  expect(nz.progress(partner).prv).toMatchObject({
    outcome: 'TIME_ONLY',
    earliestDate: '2028-01-20',
  });
});

test('the autumn festival is the Pasifika festival at the domain, with panikeke', () => {
  const state = nextDay(nextDay(nz.newGame('nurse', 5, 'en')));
  expect([state.day.kind, state.day.date, state.day.festival]).toEqual([
    'special',
    '2026-03-21',
    'pasifika',
  ]);
  const domain = visit(state, 'green', 600);
  expect(nz.activities(domain, 'green').map(({ id }) => id)).toEqual([
    'festival',
    'pasifika-dance',
  ]);
  const danced = nz.doActivity(domain, 'pasifika-dance');
  expect(danced.inventory.panikeke).toBe(1);
  expect(danced.flags).toContain('visited-festival:pasifika');
  expect(nz.shop(danced, 'green').map(({ id }) => id)).toEqual(['panikeke']);
});

test('a JSON save round trip continues the same quarter after a trip', () => {
  const station = visit(nz.newGame('partner', 21, 'en'), 'station', 600);
  const state = settle(nz.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  expect([state.date, state.quarter]).toEqual(['2026-06-01', 3]);
  // A month away keeps the PRV date but moves citizenship presence back.
  expect(nz.progress(state).prv.earliestDate).toBe('2028-01-20');
  expect(
    nz.timeProjection(state).find(({ id }) => id === 'NZ-CITIZENSHIP')
      ?.earliestDate,
  ).toBe('2030-10-17');
  const restored: State = JSON.parse(JSON.stringify(state));
  const quarterLater = (from: State) => {
    let next = from;
    for (let i = 0; i < 12 && next.date === from.date; i++)
      next = settle(nz.sleep(next));
    return next;
  };
  const played = quarterLater(state);
  expect(played.date).toBe('2026-09-01');
  expect(quarterLater(restored)).toEqual(played);
});

test('trips must be back before the travel conditions end', () => {
  const state = visit(nz.newGame('nurse', 5, 'en'), 'station', 600);
  state.timeline.travelConditionsEnd = '2026-05-31';
  expect(nz.activities(state, 'station').map(({ id }) => id)).toEqual([
    'travel-1',
    'leave',
  ]);
  state.timeline.travelConditionsEnd = '2026-04-09';
  expect(nz.activities(state, 'station').map(({ id }) => id)).toEqual([
    'leave',
  ]);
});

test('a trip back before the travel conditions end misses no deadline', () => {
  // Back mid-quarter, the player stays away until the next quarter starts
  // (2027-09-01), after the conditions end on 2027-08-17. The record keeps
  // the real return day, and nothing in New Zealand has to be done by a
  // set day: the PRV is still there to apply for.
  const station = visit(
    jump(settle(nz.newGame('nurse', 5, 'en')), '2027-06-01', '2027-06-08'),
    'station',
    600,
  );
  expect(nz.activities(station, 'station').map(({ id }) => id)).toEqual([
    'travel-1',
    'leave',
  ]);
  const back = settle(nz.doActivity(station, 'travel-1'));
  expect(back.timeline.trips.at(-1)).toEqual({
    departed: '2027-06-08',
    returned: '2027-07-08',
  });
  expect([back.date, back.ending]).toEqual(['2027-09-01', undefined]);
  expect(nz.progress(back).prv.outcome).toBe('READY_TO_FILE');
  expect(nz.nzRules.expired).toBeUndefined();
  const office = visit(back, 'visa', 600);
  expect(nz.activities(office, 'visa').map(({ id }) => id)).toEqual(['settle']);
});

test('free counters stay open in debt; only a fee is checked against the balance', () => {
  const counter = visit(nz.newGame('nurse', 5, 'en'), 'dia', 600);
  counter.stats.money = -50;
  expect(nz.activities(counter, 'dia').map(({ id }) => id)).toEqual([
    'citizenship-info',
  ]);
  const fee = nzResidentParameters.residentFeeReference.value.permanent;
  const office = visit(
    jump(settle(nz.newGame('nurse', 5, 'en')), '2027-09-01', '2027-09-14'),
    'visa',
    600,
  );
  office.stats.money = fee - 1;
  expect(nz.activities(office, 'visa')).toEqual([]);
  office.stats.money = fee;
  expect(nz.activities(office, 'visa').map(({ id }) => id)).toEqual(['settle']);
});

test('the travel conditions count down from the day being played', () => {
  const state = settle(nz.newGame('nurse', 5, 'en'));
  expect([state.date, state.day.date]).toEqual(['2026-03-01', '2026-03-10']);
  // A month from the quarter's start, but less than one from today.
  state.timeline.travelConditionsEnd = '2026-04-05';
  expect(nz.visaMonthsLeft(state)).toBe(0);
  state.timeline.travelConditionsEnd = '2026-04-10';
  expect(nz.visaMonthsLeft(state)).toBe(1);
  state.timeline.travelConditionsEnd = '2026-03-05';
  expect(nz.visaMonthsLeft(state)).toBe(0);
});

test('a permanent resident visa application uses the engine assessment and the reference fee', () => {
  const state = jump(
    settle(nz.newGame('nurse', 5, 'en')),
    '2027-09-01',
    '2027-09-14',
  );
  // Met but for the fee, which goes in with the application on the day.
  expect(nz.progress(state).prv.outcome).toBe('READY_TO_FILE');
  expect(
    evaluateNewZealandFull({
      ...nz.gameAnswers(state.timeline),
      common: { ...state.timeline.common, requiredFeePaid: true },
      simulationDate: state.day.date,
      locale: 'en',
    }).columns[0].pathways.find(({ id }) => id === 'NZ-PRV')?.status,
  ).toBe('MET');
  expect(nz.visaMonthsLeft(state)).toBe(0);
  const office = visit(state, 'visa', 600);
  const fee = nzResidentParameters.residentFeeReference.value.permanent;
  const apply = nz.activities(office, 'visa');
  expect(apply.map(({ id }) => id)).toEqual(['settle']);
  expect(apply[0].label.en).toContain(`NZ$${fee}`);
  const ended = nz.doActivity(office, 'settle');
  expect(ended.ending).toBe('settled');
  expect(ended.stats.money).toBe(office.stats.money - fee);
  expect(nz.narrative(ended).at(-1)).toEqual(
    nz.characterOf('nurse').settlement,
  );
});

// INZ and Internal Affairs decide each application; an ending only records
// that it was lodged.
test('a PRV application goes by the day it is lodged, not the quarter’s start', () => {
  // Two three-month trips home. On the quarter's first day (2028-06-01) the
  // engine's rolling presence years are met; on its workday (2028-06-13) they
  // fall a day short (SRC-072 RV2.5), so nothing can be lodged that day.
  const home = settle(nz.newGame('nurse', 1, 'en'));
  home.timeline.trips = [
    { departed: '2026-06-13', returned: '2026-09-13' },
    { departed: '2027-03-09', returned: '2027-06-09' },
  ];
  const short = visit(jump(home, '2028-06-01', '2028-06-13'), 'visa', 600);
  const onTheDay = (date: string) =>
    nz.nzRules.evaluate({
      date,
      timeline: {
        ...short.timeline,
        common: { ...short.timeline.common, requiredFeePaid: true },
      },
      locale: 'en',
    });
  expect(nz.pathwayOf(onTheDay('2028-06-01'), 'prv')?.status).toBe('MET');
  const day = nz.pathwayOf(onTheDay('2028-06-13'), 'prv');
  expect([day?.status, day?.earliestDate]).toEqual(['FUTURE', '2028-06-14']);
  expect(nz.activities(short, 'visa')).toEqual([]);
  // A day later it can go in, and the ending is assessed on that day.
  const office = visit(jump(home, '2028-06-01', '2028-06-14'), 'visa', 600);
  expect(nz.activities(office, 'visa').map(({ id }) => id)).toEqual(['settle']);
  const filed = nz.doActivity(office, 'settle');
  expect(filed.ending).toBe('settled');
  expect(filed.timeline.filedOn).toBe('2028-06-14');
  expect(nz.assessedOn(filed)).toBe('2028-06-14');
  expect(nz.pathwayOf(filed.result, 'prv')?.status).toBe('MET');
  // Before it went in, the game assessed the day being played.
  expect(nz.assessedOn(office)).toBe('2028-06-14');
});

test('the bars read the same day as the counter', () => {
  // Maricel after two three-month trips: the counter waits for 2028-06-14 on
  // 2028-06-13, so the bar must not say everything but the fee is met.
  const home = settle(nz.newGame('nurse', 1, 'en'));
  home.timeline.trips = [
    { departed: '2026-06-13', returned: '2026-09-13' },
    { departed: '2027-03-09', returned: '2027-06-09' },
  ];
  const short = jump(home, '2028-06-01', '2028-06-13');
  const bar = nz.progress(short).prv;
  expect([bar.outcome, bar.earliestDate]).toEqual(['TIME_ONLY', '2028-06-14']);
  expect(bar.percent).toBeLessThan(100);
  expect(nz.assessedOn(short)).toBe('2028-06-13');
  // Lukas, never away: the time requirement is met on 2028-01-20, so on
  // Waitangi Day 2028 only the fee paid with the application is left.
  const lukas = jump(
    settle(nz.newGame('partner', 1, 'en')),
    '2027-12-01',
    '2028-02-06',
  );
  expect(nz.progress(lukas).prv).toMatchObject({
    outcome: 'READY_TO_FILE',
    percent: 100,
  });
  expect(
    nz
      .pathwayOf(nz.currentResult(lukas), 'prv')
      ?.checks.filter(({ status }) => status !== 'MET')
      .map(({ id }) => id),
  ).toEqual(['NZ-FILING-FEE', 'NZ-P2-7']);
});

test('the application fee is unpaid until an application goes in with it', () => {
  const fee = (state: State, column: nz.NzColumn) =>
    nz
      .pathwayOf(state.result, column)
      ?.checks.find(({ id }) => id === 'NZ-FILING-FEE')?.status;
  const nurse = settle(nz.newGame('nurse', 5, 'en'));
  expect(nurse.timeline.common?.requiredFeePaid).toBe(false);
  expect([fee(nurse, 'prv'), fee(nurse, 'cit')]).toEqual([
    'NOT_MET',
    'NOT_MET',
  ]);
  expect(nz.pathwayOf(nurse.result, 'prv')?.status).toBe('NOT_MET');
  // The bar reads the PRV as an application with its fee would: only the
  // time requirement is left.
  expect(nz.progress(nurse).prv).toMatchObject({
    outcome: 'TIME_ONLY',
    earliestDate: '2027-08-18',
  });
  const office = visit(jump(nurse, '2027-09-01', '2027-09-14'), 'visa', 600);
  expect(nz.pathwayOf(office.result, 'prv')?.status).toBe('NOT_MET');
  expect(nz.progress(office).prv.outcome).toBe('READY_TO_FILE');
  expect(nz.activities(office, 'visa').map(({ id }) => id)).toEqual(['settle']);
  const filed = nz.doActivity(office, 'settle');
  expect(filed.timeline.common?.requiredFeePaid).toBe(true);
  expect(fee(filed, 'prv')).toBe('MET');
  expect(nz.pathwayOf(filed.result, 'prv')?.status).toBe('MET');
  expect(nz.progress(filed).prv.outcome).toBe('MET');
});

const granted = /获批|批下来|宣誓|granted|oath/i;

test.each(['nurse', 'partner'])(
  'the %s’s permanent resident visa ending records a lodged application',
  (id) => {
    const state = jump(
      settle(nz.newGame(id, 5, 'en')),
      '2028-03-01',
      '2028-03-14',
    );
    const ended = nz.doActivity(visit(state, 'visa', 600), 'settle');
    expect(ended.ending).toBe('settled');
    const text = nz.narrative(ended).at(-1)!;
    expect(text).toEqual(nz.characterOf(id).settlement);
    expect(`${text.zhCN} ${text.en}`).not.toMatch(granted);
    expect(`${text.zhCN} ${text.en}`).toMatch(/递交|lodged/);
  },
);

test('a citizenship application ends on the citizenship text, read before the effects', () => {
  // The engine holds the citizenship test open (PD-224), so the counter never
  // offers the application in play. Open it here to follow the ending.
  const game = createGame({
    ...nz.nzGameContent,
    actionAvailable: (state, action, tools) =>
      action.id === 'naturalise' ||
      nz.nzGameContent.actionAvailable!(state, action, tools),
  });
  const office = visit(nz.newGame('nurse', 5, 'en'), 'dia', 600);
  const ended = game.doActivity(office, 'naturalise');
  expect(ended.ending).toBe('settled');
  expect(ended.timeline.filedOn).toBe(office.day.date);
  const text = game.narrative(ended).at(-1)!;
  expect(text).not.toEqual(nz.characterOf('nurse').settlement);
  expect(text.en).toContain('citizenship application');
  expect(`${text.zhCN} ${text.en}`).not.toMatch(granted);
  expect(ended.log.filter(({ kind }) => kind === 'ending')).toHaveLength(1);
});

test('the Internal Affairs counter reads the presence date from the engine', () => {
  const office = visit(nz.newGame('nurse', 5, 'en'), 'dia', 600);
  expect(nz.activities(office, 'dia').map(({ id }) => id)).toEqual([
    'citizenship-info',
  ]);
  const asked = nz.doActivity(office, 'citizenship-info');
  expect(asked.outcome?.text?.en).toContain('2030-04-15');
  expect(asked.outcome?.text?.en).toContain(
    nzResidentParameters.citizenshipTestReviewFrom.value.slice(0, 4),
  );
});

test('the diary casts a line off the harbour wharf, not at a pond', () => {
  const wharf = visit(nz.newGame('nurse', 5, 'en'), 'pond', 600);
  const cast = nz.fish(wharf, false);
  expect(cast.log.at(-1)).toMatchObject({
    id: 'fishing',
    text: { zhCN: '在海湾码头抛竿', en: 'Cast at the harbour wharf' },
  });
  const diary = nz.narrative(cast);
  expect(diary.map(({ zhCN }) => zhCN).join('\n')).toContain(
    '海湾码头抛竿 1 次。',
  );
  expect(diary.map(({ en }) => en).join('\n')).toContain(
    '1 cast at the harbour wharf',
  );
});

test('no call asks the player to turn up while they are away on a trip', () => {
  const abroad: string[] = [];
  let trips = 0;
  for (let seed = 1; seed <= 40 && trips < 4; seed++)
    for (const id of ['nurse', 'partner']) {
      const calls = nz
        .characterOf(id)
        .events.filter(({ channel }) => channel === 'phone')
        .map((event) => event.id);
      let state = settle(nz.newGame(id, seed, 'en'));
      for (let quarter = 0; quarter < 4; quarter++) {
        // On the quarter's workday, with a call still to come this quarter.
        const due = [
          ...state.eventQueue,
          ...state.day.deliveries.map(({ eventId }) => eventId),
        ].some((event) => calls.includes(event));
        if (due && state.day.index === 0) {
          trips++;
          let trip = nz.doActivity(visit(state, 'station', 600), 'travel-1');
          for (let i = 0; i < 20 && trip.trip; i++) {
            const event = nz.currentEvent(trip);
            if (!event) trip = nz.sleep(trip);
            else {
              if (event.channel === 'phone') abroad.push(`${seed} ${event.id}`);
              trip = nz.resolve(trip, event.choices[0].id);
            }
          }
          break;
        }
        const date = state.date;
        for (let i = 0; i < 12 && state.date === date; i++)
          state = settle(nz.sleep(settle(state)));
      }
    }
  expect(trips).toBeGreaterThan(0);
  expect(abroad).toEqual([]);
}, 120_000);

test('dated town events fire on days that match their text', () => {
  const ids = [
    'nz-anzac-day',
    'nz-beach-christmas',
    'nz-daylight-saving',
    'nz-tax-refund',
    'lk-oma-call',
  ];
  const seen = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (let seed = 1; seed <= 24; seed++)
    for (const id of ['nurse', 'partner']) {
      let state = nz.newGame(id, seed, 'en');
      for (let i = 0; i < 120 && state.date < '2027-12-01'; i++) {
        while (state.pendingEvent) {
          const event = nz.currentEvent(state)!;
          seen.get(event.id)?.push(state.day.date);
          state = nz.resolve(state, event.choices[0].id);
        }
        state = nz.sleep(state);
      }
    }
  const days = (id: string) => seen.get(id)!.map((date) => date.slice(5));
  for (const id of ids) expect(days(id).length, id).toBeGreaterThan(0);
  // The quarter's days are all in March, weeks before Anzac Day: the card is
  // the notice for the dawn service, not the service itself.
  expect(days('nz-anzac-day').every((day) => day < '04-25')).toBe(true);
  const anzac = nz.nzGameContent.events!.find(
    ({ id }) => id === 'nz-anzac-day',
  )!;
  expect(anzac.text.zhCN).toContain('4 月 25 日');
  expect(anzac.text.en).toContain('25 April');
  // Christmas by the sea: a December weekend before Christmas, not Waitangi
  // Day in February.
  expect(
    days('nz-beach-christmas').every((day) => day >= '12-01' && day < '12-25'),
  ).toBe(true);
  // Clocks go forward on the last Sunday of September (the 24th at the
  // earliest): the card is the reminder, on a September day before then.
  expect(
    days('nz-daylight-saving').every((day) => day >= '09-01' && day < '09-24'),
  ).toBe(true);
  // The year-end tax letter comes after the tax year has closed and the
  // automatic assessments have gone out: the winter quarter, not March.
  expect(
    days('nz-tax-refund').every((day) => day >= '06-01' && day < '09-01'),
  ).toBe(true);
  // Oma rings with a recording of the Christmas market: a December weekend.
  expect(
    days('lk-oma-call').every((day) => day >= '12-01' && day < '12-25'),
  ).toBe(true);
  // Whitebait nets are out only in season; the card no longer describes
  // fishing under way, which the spring quarter's November day would contradict.
  const whitebait = nz.nzGameContent.events!.find(
    ({ id }) => id === 'nz-whitebait',
  )!;
  expect(`${whitebait.title.zhCN}${whitebait.text.zhCN}`).not.toMatch(
    /银鱼季|拿网/,
  );
  expect(`${whitebait.title.en} ${whitebait.text.en}`).not.toMatch(
    /season|nets/i,
  );
}, 120_000);
