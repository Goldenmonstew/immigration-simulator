import { beforeAll, expect, test } from 'vitest';
import { evaluateCanadaFull } from '@uk-immigration/engine';
import { canadaFull2026_11 } from '@uk-immigration/policy-data';
import * as ca from '../src/packs/ca';

type State = ReturnType<typeof ca.newGame>;
const values = canadaFull2026_11.values;

beforeAll(async () => {
  for (const { id } of ca.characters) await ca.loadCharacter(id);
});

/** Take each event's first choice, and read any letters, until nothing is pending. */
function settle(state: State) {
  for (;;) {
    while (state.pendingEvent)
      state = ca.resolve(state, ca.currentEvent(state)!.choices[0].id);
    if (!ca.mailbox(state).length) return state;
    state = ca.readMail(state);
  }
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(ca.sleep(settle(state)));
  return state;
}
/** Sleep through to the first day of the next quarter. */
function nextQuarter(from: State) {
  let state = from;
  for (let i = 0; i < 12 && state.date === from.date; i++)
    state = settle(ca.sleep(settle(state)));
  return state;
}
/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(ca.tick(state, minute - state.day.minute));
  return settle(ca.enter(state, place));
}
/** Jump to a later quarter, its assessment and its playable workday. */
function jump(from: State, date: string, day: string) {
  const state = structuredClone(from);
  state.date = date;
  state.day = { ...state.day, date: day, minute: 540, done: [] };
  state.result = ca.caRules.evaluate(state);
  return state;
}
/**
 * The ending log. Each character files one kind of application (the citizen
 * only signs for citizenship, the graduate only files for the Atlantic
 * program), so the settled text is the character's own.
 */
const endings = (state: State) =>
  state.log
    .filter(({ kind }) => kind === 'ending')
    .map(({ id, text }) => [id, text]);
const ids = (state: State, place: string) =>
  ca.activities(state, place).map(({ id }) => id);
const unmet = (state: State, id: Parameters<typeof ca.pathwayOf>[1]) =>
  ca
    .pathwayOf(state.result, id)!
    .checks.filter((check) => !check.advisory && check.status !== 'MET')
    .map((check) => check.id);

test('each character opens on a Maple Harbour spring morning', () => {
  const citizen = ca.newGame('citizen', 5, 'en');
  expect(ca.currentEvent(citizen)?.id).toBe('opening-citizen');
  expect([citizen.date, citizen.quarter, citizen.day.date]).toEqual([
    '2026-03-01',
    2,
    '2026-03-10',
  ]);
  expect(citizen.stats).toEqual({
    money: 18_000,
    mood: 66,
    health: 72,
    english: 72,
    career: 35,
    civics: 20,
  });
  expect(ca.resolve(citizen, 'guide').stats.civics).toBe(23);
  // The PR card runs to July 2030; the work permit to June 2028.
  expect(ca.visaMonthsLeft(citizen)).toBe(52);

  const graduate = ca.newGame('graduate', 5, 'en');
  expect(ca.currentEvent(graduate)?.id).toBe('opening-graduate');
  expect(ca.visaMonthsLeft(graduate)).toBe(27);
  expect(ca.townsfolk(graduate).map((npc) => npc.id)).toContain('chloe');
  expect(ca.townsfolk(citizen).map((npc) => npc.id)).not.toContain('chloe');
  expect(ca.townsfolk(citizen)).toHaveLength(7);
});

test('the Canadian rules engine assesses each route and sets the progress bars', () => {
  const citizen = ca.newGame('citizen', 5, 'zh-CN');
  expect(citizen.result.columns[0].id).toBe(canadaFull2026_11.ruleSetId);
  expect(ca.pathwayOf(citizen.result, 'CA-RESIDENCY')?.status).toBe('MET');
  // 1,095 days with half credit for the pre-PR years, less the trip home
  // (SRC-074 s.5(1)(c)(i), s.5(1.001)). The bar fills with the days; its
  // label is the route's outcome, as on the result page.
  expect(ca.progress(citizen)).toEqual({
    pr: { outcome: 'MET', percent: 100 },
    cit: { outcome: 'UNKNOWN', percent: 73 },
  });
  expect(
    ca.presenceCheck(ca.pathwayOf(citizen.result, 'CA-CITIZENSHIP'))
      ?.earliestDate,
  ).toBe('2027-06-22');
  // The test comes after filing (SRC-262a), so it is not on the list of
  // what is still missing (recheck-84).
  expect(unmet(citizen, 'CA-CITIZENSHIP')).toEqual(['CA-R08', 'CA-R17']);
  expect(
    ca
      .pathwayOf(citizen.result, 'CA-CITIZENSHIP')
      ?.checks.find(({ id }) => id === 'CA-R11'),
  ).toMatchObject({ status: 'UNKNOWN', advisory: true });

  const graduate = ca.newGame('graduate', 5, 'zh-CN');
  expect(ca.progress(graduate)).toEqual({
    pr: { outcome: 'UNKNOWN', percent: 50 },
    cit: { outcome: 'NOT_MET', percent: 0 },
  });
  expect(unmet(graduate, 'CA-AIP')).toEqual([
    'CA-R20',
    'CA-R24',
    'CA-R26',
    'CA-R55',
    'CA-R56',
    'CA-R58',
  ]);
});

test('Victoria Day is a kite fair on the waterfront green with lobster rolls', () => {
  const state = nextDay(nextDay(ca.newGame('citizen', 5, 'en')));
  expect([state.day.kind, state.day.date, state.day.festival]).toEqual([
    'special',
    '2026-05-18',
    'victoria-day',
  ]);
  const green = visit(state, 'green', 600);
  expect(ids(green, 'green')).toEqual(['festival', 'kite']);
  const kite = ca.doActivity(green, 'kite');
  expect(kite.inventory['lobster-roll']).toBe(1);
  expect(kite.flags).toContain('visited-festival:victoria-day');
  expect(ca.shop(kite, 'green').map(({ id }) => id)).toEqual(['lobster-roll']);
  const market = visit(state, 'market', 600);
  expect(ca.shop(market, 'market').map(({ id }) => id)).toEqual([
    'oatcakes',
    'blueberries',
    'maple-syrup',
    'flowers',
  ]);
});

test('a trip home delays citizenship, and a JSON save continues the same quarter', () => {
  const station = visit(ca.newGame('citizen', 21, 'en'), 'station', 600);
  const state = settle(ca.doActivity(station, 'travel-1'));
  expect(state.timeline.trips).toEqual([
    { departed: '2025-12-18', returned: '2026-01-08' },
    { departed: '2026-03-10', returned: '2026-04-10' },
  ]);
  expect([state.date, state.quarter]).toEqual(['2026-06-01', 3]);
  expect(
    ca.presenceCheck(ca.pathwayOf(state.result, 'CA-CITIZENSHIP'))
      ?.earliestDate,
  ).toBe('2027-07-22');
  const restored: State = JSON.parse(JSON.stringify(state));
  const played = nextQuarter(state);
  expect(played.date).toBe('2026-09-01');
  expect(nextQuarter(restored)).toEqual(played);
});

/** The graduate's Atlantic papers, all asked for on the first workday. */
function atlanticPapers() {
  let state = settle(ca.newGame('graduate', 5, 'en'));
  Object.assign(state.stats, { career: 45, english: 65, money: 9_000 });
  state = settle(ca.doActivity(visit(state, 'work', 600), 'permanent-post'));
  state = settle(
    ca.doActivity(visit(state, 'newcomer', 620), 'settlement-plan'),
  );
  state = settle(
    ca.doActivity(visit(state, 'work', 700), 'endorsement-request'),
  );
  state = settle(ca.doActivity(visit(state, 'library', 800), 'police-request'));
  return settle(ca.doActivity(visit(state, 'college', 900), 'exam'));
}

test('the Atlantic route: offer, settlement plan, endorsement, test, certificate, then filing', () => {
  const state = atlanticPapers();
  expect(state.timeline.atlantic?.offer).toMatchObject({ teer: 3 });
  expect(state.timeline.atlantic?.language?.levels).toEqual({
    listening: values.atlanticWork.value.higherLanguage,
    speaking: values.atlanticWork.value.higherLanguage,
    reading: values.atlanticWork.value.higherLanguage,
    writing: values.atlanticWork.value.higherLanguage,
  });
  expect(ca.readyToFile(state)).toBe(false);
  expect(ids(visit(state, 'visa', 960 - 120), 'visa')).toEqual([]);

  // The endorsement and police certificate arrive by post next quarter.
  const next = nextQuarter(state);
  expect(next.date).toBe('2026-06-01');
  expect(next.timeline.atlantic?.endorsement).toMatchObject({
    issued: '2026-06-01',
  });
  expect(next.timeline.federal?.principal?.foreignStays?.[0]).toMatchObject({
    certificateIssued: '2026-06-01',
  });
  expect(ca.readyToFile(next)).toBe(true);
  const office = visit(next, 'visa', 600);
  expect(ids(office, 'visa')).toEqual(['settle']);
  const fee =
    values.federalFees.value.economicAdult +
    values.federalFees.value.right +
    values.federalFees.value.biometric;
  expect(ca.aipFee).toBe(fee);
  const ended = ca.doActivity(office, 'settle');
  expect(ended.ending).toBe('settled');
  expect(ended.stats.money).toBe(office.stats.money - fee);
  // Filed on the workday; the story's last assessment is as of that day.
  expect(ended.timeline.filed).toMatchObject({ aip: '2026-06-09' });
  expect(ended.timeline.endedOn).toBe('2026-06-09');
  // IRCC instructs the medical exam (SRC-266) and the biometrics after
  // receipt.
  expect(unmet(ended, 'CA-AIP')).toEqual(['CA-R24', 'CA-R26']);
  expect(ca.narrative(ended).at(-1)).toEqual(
    ca.characterOf('graduate').settlement,
  );
  expect(endings(ended)).toEqual([
    ['settled', ca.characterOf('graduate').settlement],
  ]);
});

test('the Atlantic filing leaves the biometrics to do; police certificates are still checked at filing', () => {
  const next = nextQuarter(atlanticPapers());
  expect(ca.readyToFile(next)).toBe(true);
  // A police certificate that cannot be had still blocks the filing: CA-R26
  // checks it, with the biometrics IRCC asks for later left out.
  const noCertificate = structuredClone(next);
  const principal = noCertificate.timeline.federal!.principal!;
  principal.foreignStays = principal.foreignStays!.map((stay) => ({
    ...stay,
    certificateIssued: undefined,
    missing: true,
  }));
  expect(ca.readyToFile(noCertificate)).toBe(false);
  // IRCC asks for the biometrics after receipt: the ending leaves them open.
  const ended = ca.doActivity(visit(next, 'visa', 600), 'settle');
  expect(
    ca.caRequest(ended.timeline, '2026-06-09').federal?.principal?.biometrics,
  ).toBe('pending');
  expect(unmet(ended, 'CA-AIP')).toEqual(['CA-R24', 'CA-R26']);
});

test('citizenship: sign when the days are in, pass the test, then take the oath', () => {
  const opening = settle(ca.newGame('citizen', 5, 'en'));
  expect(ca.readyToFile(jump(opening, '2027-06-01', '2027-06-15'))).toBe(false);
  const state = jump(opening, '2027-09-01', '2027-09-14');
  expect(ca.readyToFile(state)).toBe(true);
  const office = visit(state, 'visa', 600);
  expect(ids(office, 'visa')).toEqual(['apply-citizenship']);
  // The assessment the bar and its details both show lacks only the fees,
  // paid when applying: ready to apply, not citizenship (review133-3).
  const fees = ca.pathwayOf(ca.shownAssessment(state), 'CA-CITIZENSHIP')!;
  expect(fees.status).toBe('UNKNOWN');
  expect(
    fees.checks
      .filter((check) => !check.advisory && check.status !== 'MET')
      .map(({ id }) => id),
  ).toEqual(['CA-R17']);
  expect(ca.progress(state).cit).toEqual({ outcome: 'READY', percent: 100 });
  // A quarter earlier the days were not in yet: the bar shows the assessment.
  const early = jump(opening, '2027-06-01', '2027-06-15');
  expect(
    ca
      .pathwayOf(ca.shownAssessment(early), 'CA-CITIZENSHIP')!
      .checks.some(
        (check) =>
          !check.advisory && check.status !== 'MET' && check.id !== 'CA-R17',
      ),
  ).toBe(true);
  expect(ca.progress(early).cit.outcome).toBe(
    ca.pathwayOf(ca.shownAssessment(early), 'CA-CITIZENSHIP')!.status,
  );
  const signed = settle(ca.doActivity(office, 'apply-citizenship'));
  const fee = values.citAdultProcessingFee.value + values.citRightFee.value;
  expect(signed.stats.money).toBe(office.stats.money - fee);
  expect(signed.timeline.filed).toEqual({ citizenship: '2027-09-14' });

  const invited = nextQuarter(signed);
  expect(ca.caRequest(invited.timeline, invited.date).residence).toMatchObject({
    signingDate: '2027-09-14',
    citizenshipFeesPaid: true,
  });
  // Waiting for the test invitation leaves nothing missing (recheck-84);
  // the test is a step after filing, and the oath follows approval.
  expect(unmet(invited, 'CA-CITIZENSHIP')).toEqual([]);
  const waiting = ca.pathwayOf(invited.result, 'CA-CITIZENSHIP');
  expect(waiting?.status).toBe('MET');
  // The bar says the application is in, with steps to come, not citizenship.
  expect(ca.progress(invited).cit).toEqual({ outcome: 'FILED', percent: 100 });
  expect(
    waiting?.checks.find(({ id }) => id === 'CA-R11')?.explanation,
  ).toContain('test invitation after it receives the application');
  expect(ca.nextStep(signed)?.en).toBe(
    'Your application is in. Watch the post for the test invitation.',
  );
  invited.stats.civics = 40;
  const failed = settle(ca.doActivity(visit(invited, 'visa', 600), 'cit-test'));
  expect(failed.timeline.filed?.tests).toEqual([
    { on: '2027-12-14', passed: false },
  ]);
  expect(failed.firedEvents).toContain('system-test-failed');
  invited.stats.civics = 70;
  const passed = ca.doActivity(visit(invited, 'visa', 600), 'cit-test');
  // The pass joins the assessment next quarter, with the ceremony letter.
  const ceremonyQuarter = nextQuarter(passed);
  expect(ca.pathwayOf(ceremonyQuarter.result, 'CA-CITIZENSHIP')?.status).toBe(
    'MET',
  );

  const ceremony = visit(ceremonyQuarter, 'visa', 600);
  expect(ids(ceremony, 'visa')).toEqual(['oath']);
  const ended = ca.doActivity(ceremony, 'oath');
  expect(ended.ending).toBe('settled');
  expect(ca.progress(ceremony).cit.outcome).toBe('FILED');
  expect(ca.progress(ended).cit).toEqual({ outcome: 'CITIZEN', percent: 100 });
  // After the oath on 2028-03-14 she is a citizen, no longer a permanent
  // resident: the last assessment reviews the citizenship application as it
  // stood the day before, with no oath in the answers.
  expect(ended.timeline.endedOn).toBe('2028-03-13');
  const request = ca.caRequest(ended.timeline, '2028-03-13');
  expect(request.citizenshipStatus).toBe('not-citizen');
  expect(request.residence?.prStatus).toBe('valid');
  expect(request.residence?.oath).toBeUndefined();
  expect(request.residence?.grantDate).toBeUndefined();
  expect(ca.pathwayOf(ended.result, 'CA-CITIZENSHIP')?.status).toBe('MET');
  const engine = evaluateCanadaFull({ ...request, locale: 'en' });
  expect(ca.pathwayOf(engine, 'CA-CITIZENSHIP')?.status).toBe('MET');
  expect(ca.narrative(ended).at(-1)).toEqual(
    ca.characterOf('citizen').settlement,
  );
  expect(endings(ended)).toEqual([
    ['settled', ca.characterOf('citizen').settlement],
  ]);
});

test('what the player does on a day carries that day and joins the next quarter', () => {
  // CELPIP on the first workday, 2026-03-10.
  const graduate = atlanticPapers();
  expect(graduate.timeline.atlantic?.language?.resultDate).toBe('2026-03-10');
  expect(
    ca.caRequest(graduate.timeline, graduate.date).atlantic?.language,
  ).toBeUndefined();
  expect(
    ca.caRequest(graduate.timeline, '2026-06-01').atlantic?.language
      ?.resultDate,
  ).toBe('2026-03-10');

  const citizen = jump(
    settle(ca.newGame('citizen', 5, 'en')),
    '2027-09-01',
    '2027-09-14',
  );
  const signed = settle(
    ca.doActivity(visit(citizen, 'visa', 600), 'apply-citizenship'),
  );
  // The quarter's assessment, as of 2027-09-01, is still before the signing.
  expect(
    ca.caRequest(signed.timeline, signed.date).residence?.signingDate,
  ).toBeUndefined();
  expect(unmet(signed, 'CA-CITIZENSHIP')).toEqual(['CA-R17']);
});

test('the offer, settlement plan, tax return and test sitting join the assessment from their day', () => {
  // Offer and settlement plan on the first workday, 2026-03-10.
  const papers = atlanticPapers();
  const graduate = (date: string) => ca.caRequest(papers.timeline, date);
  expect(papers.timeline.filed).toMatchObject({
    offer: '2026-03-10',
    settlementPlan: '2026-03-10',
  });
  expect(graduate('2026-03-01').atlantic?.offer).toBeUndefined();
  expect(
    graduate('2026-03-01').atlantic?.settlementPlanGivenToEmployer,
  ).toBeUndefined();
  expect(graduate('2026-06-01').atlantic).toMatchObject({
    offer: { teer: 3 },
    settlementPlanGivenToEmployer: true,
  });

  // The 2025 return at the spring tax clinic, the same day.
  const opening = settle(ca.newGame('citizen', 5, 'en'));
  const taxed = ca.doActivity(visit(opening, 'library', 600), 'tax-return');
  expect(taxed.timeline.filed?.taxReturns).toEqual({ 2025: '2026-03-10' });
  const citizen = (date: string) => ca.caRequest(taxed.timeline, date);
  expect(citizen('2026-03-01').residence?.taxYears?.[2025]).toBeUndefined();
  expect(citizen('2026-06-01').residence?.taxYears?.[2025]).toBe('filed');

  // The citizenship test, passed on 2027-12-14, counts from the next quarter.
  const signed = settle(
    ca.doActivity(
      visit(jump(opening, '2027-09-01', '2027-09-14'), 'visa', 600),
      'apply-citizenship',
    ),
  );
  const invited = nextQuarter(signed);
  invited.stats.civics = 70;
  const passed = ca.doActivity(visit(invited, 'visa', 600), 'cit-test');
  expect(passed.timeline.filed?.tests).toEqual([
    { on: '2027-12-14', passed: true },
  ]);
  expect(ca.caRequest(passed.timeline, '2027-12-01').residence?.test).toEqual({
    outcome: 'not-taken',
  });
  expect(unmet(passed, 'CA-CITIZENSHIP')).toEqual([]);
  expect(ca.caRequest(passed.timeline, '2028-03-01').residence?.test).toEqual({
    outcome: 'passed',
    attemptsUsed: 1,
  });
});

test('day-count limits are checked on the day itself', () => {
  // The 1,095 days are met from 2027-06-22 (SRC-074 s.5(1)(c)(i)).
  const citizen = settle(ca.newGame('citizen', 5, 'en'));
  expect(ca.readyToFile(jump(citizen, '2027-06-01', '2027-06-21'))).toBe(false);
  expect(ca.readyToFile(jump(citizen, '2027-06-01', '2027-06-22'))).toBe(true);

  // The CELPIP result of 2026-03-10 is too old to file with two years on
  // (SRC-270), so it can be retaken.
  const papers = atlanticPapers();
  const college = (date: string, day: string) =>
    ids(visit(jump(papers, date, day), 'college', 600), 'college');
  expect(college('2028-03-01', '2028-03-09')).not.toContain('exam');
  expect(college('2028-03-01', '2028-03-14')).toContain('exam');
  // The IRCC office says so too.
  const retake = 'retake CELPIP at the community college';
  expect(
    ca.nextStep(jump(papers, '2028-03-01', '2028-03-09'))?.en,
  ).not.toContain(retake);
  expect(ca.nextStep(jump(papers, '2028-03-01', '2028-03-14'))?.en).toContain(
    retake,
  );

  // The endorsement runs to 2026-12-01; HR can ask again once it lapses.
  const next = nextQuarter(papers);
  const work = (day: string) =>
    ids(visit(jump(next, '2026-12-01', day), 'work', 600), 'work');
  expect(work('2026-12-01')).not.toContain('endorsement-request');
  expect(work('2026-12-08')).toContain('endorsement-request');
});

test('a trip on a work permit is back for the last workday to file', () => {
  // The permit runs to 2028-06-30; the last workday inside it is 2028-06-13,
  // in the quarter that starts on 2028-06-01. A trip lasts until the first
  // quarter that starts after it ends.
  const graduate = settle(ca.newGame('graduate', 5, 'en'));
  const trips = (date: string, day: string) =>
    ids(visit(jump(graduate, date, day), 'station', 600), 'station').filter(
      (id) => id.startsWith('travel-'),
    );
  expect(trips('2028-03-01', '2028-03-14')).toEqual(['travel-1']);
  expect(trips('2027-12-01', '2027-12-14')).toEqual(['travel-1', 'travel-3']);
  // A PR card's end does not close any filing.
  const citizen = settle(ca.newGame('citizen', 5, 'en'));
  expect(
    ids(
      visit(jump(citizen, '2030-03-01', '2030-03-12'), 'station', 600),
      'station',
    ),
  ).toEqual(expect.arrayContaining(['travel-1', 'travel-3']));
});

test('the citizenship test gives three chances, then the outcome is final', () => {
  const attempts = values.citTestFormat.value.attempts;
  const signed = settle(
    ca.doActivity(
      visit(
        jump(
          settle(ca.newGame('citizen', 5, 'en')),
          '2027-09-01',
          '2027-09-14',
        ),
        'visa',
        600,
      ),
      'apply-citizenship',
    ),
  );
  const invited = nextQuarter(signed);
  invited.stats.civics = 40;
  const failed = ca.doActivity(visit(invited, 'visa', 600), 'cit-test');
  expect(failed.timeline.filed?.tests).toEqual([
    { on: '2027-12-14', passed: false },
  ]);
  expect(ca.currentEvent(failed)?.id).toBe('system-test-failed');
  expect(ca.currentEvent(failed)?.text.en).toContain(
    `${attempts} chances in all (SRC-263), and ${attempts - 1} left`,
  );

  // The last chance: a failure is final (CA-R11 not met from the next
  // quarter's assessment), and no test is offered again.
  const lastChance = structuredClone(invited);
  lastChance.timeline.filed = {
    ...lastChance.timeline.filed,
    tests: Array.from({ length: attempts - 1 }, () => ({
      on: '2027-11-30',
      passed: false,
    })),
  };
  const final = ca.doActivity(visit(lastChance, 'visa', 600), 'cit-test');
  expect(ca.caRequest(final.timeline, '2028-03-01').residence?.test).toEqual({
    outcome: 'finally-failed',
    attemptsUsed: attempts,
  });
  expect(ca.currentEvent(final)?.id).toBe('system-test-final');
  const later = visit(nextQuarter(final), 'visa', 600);
  expect(
    ca
      .pathwayOf(later.result, 'CA-CITIZENSHIP')
      ?.checks.find(({ id }) => id === 'CA-R11')?.status,
  ).toBe('NOT_MET');
  expect(ids(later, 'visa')).not.toContain('cit-test');
  expect(ca.nextStep(later)?.en).toContain('final');
  expect(ids(visit(later, 'newcomer', 700), 'newcomer')).not.toContain(
    'citizenship-class',
  );
});

test('a save from before sittings were recorded keeps the chances it used', () => {
  const attempts = values.citTestFormat.value.attempts;
  const invited = nextQuarter(
    settle(
      ca.doActivity(
        visit(
          jump(
            settle(ca.newGame('citizen', 5, 'en')),
            '2027-09-01',
            '2027-09-14',
          ),
          'visa',
          600,
        ),
        'apply-citizenship',
      ),
    ),
  );
  // A first-preview save: one failed sitting, kept only as the last outcome
  // and in the diary log.
  const legacy = structuredClone(invited);
  legacy.timeline.residence = {
    ...legacy.timeline.residence,
    test: { outcome: 'retry' },
  };
  legacy.log.push({
    year: legacy.year,
    quarter: legacy.quarter,
    kind: 'action',
    id: 'cit-test',
    text: { zhCN: '参加入籍考试', en: 'Take the citizenship test' },
  });
  const office = visit(legacy, 'visa', 600);
  expect(
    ca.activities(office, 'visa').find(({ id }) => id === 'cit-test')?.note?.en,
  ).toContain(`${attempts - 1} left`);
  office.stats.civics = 40;
  const failed = ca.doActivity(office, 'cit-test');
  expect(failed.timeline.filed?.tests).toHaveLength(2);
  expect(ca.currentEvent(failed)?.text.en).toContain(`${attempts - 2} left`);
});

test('the time-limit ending tells how far the citizenship application got', () => {
  const citizen = settle(ca.newGame('citizen', 5, 'en'));
  const timeout = (
    flags: string[],
    test?: NonNullable<ca.CaTimeline['residence']>['test'],
  ) => {
    const state = structuredClone(citizen);
    state.flags.push(...flags);
    if (test) state.timeline.residence = { ...state.timeline.residence, test };
    return ca.caGameContent.endingText(state, 'timeout').en;
  };
  expect(timeout([])).toContain('still in the drawer');
  const applied = ['cit-applied', 'cit-test-invited'];
  expect(timeout(applied)).toContain('signed and in');
  expect(timeout(applied, { outcome: 'retry', attemptsUsed: 1 })).toContain(
    'signed and in',
  );
  expect(
    timeout(applied, { outcome: 'finally-failed', attemptsUsed: 3 }),
  ).toContain('all 3 chances');
  const passed = [...applied, 'cit-test-passed'];
  expect(timeout(passed)).toContain('passed the test');
  expect(timeout([...passed, 'cit-ceremony-invited'])).toContain(
    'ceremony invitation',
  );
  for (const flags of [applied, passed])
    expect(timeout(flags)).not.toContain('drawer');
});

test('the endorsement is sourced for the request only; approval, timing and expiry are game settings', () => {
  const papers = atlanticPapers();
  const office = visit(nextQuarter(papers), 'work', 600);
  const request = ca
    .activities(
      {
        ...office,
        timeline: {
          ...office.timeline,
          atlantic: { ...office.timeline.atlantic, endorsement: undefined },
        },
      },
      'work',
    )
    .find(({ id }) => id === 'endorsement-request')!;
  expect(request.note?.en).toBe(
    'With the offer and settlement plan in hand, the employer applies to Nova Scotia for the endorsement (SRC-270 aip-settlement). Game setting: the province approves it, the letter arrives next quarter, and the certificate expires 6 months after it is issued.',
  );
  // The letter prints the certificate's expiry date (asked for 2026-03-10,
  // issued 2026-06-01).
  const letter = structuredClone(papers);
  letter.pendingEvent = 'ca-endorsement-letter';
  expect(ca.currentEvent(letter)?.text.en).toContain('expires on 2026-12-01');
  expect(
    ca.resolve(letter, 'file').timeline.atlantic?.endorsement?.expires,
  ).toBe('2026-12-01');
});

test('past the work permit’s end, the answers show the lapse on any day', () => {
  // The permit runs to 2028-06-30.
  const graduate = settle(ca.newGame('graduate', 5, 'en'));
  const on = (date: string) => ca.caRequest(graduate.timeline, date);
  expect(on('2028-06-30').atlantic).toMatchObject({
    workingInCanada: true,
    fundsExemptionAuthorization: true,
  });
  expect(on('2028-06-30').federal?.protectionAndCompliance).toBe('clear');
  expect(on('2028-07-01').atlantic).toMatchObject({
    workingInCanada: false,
    fundsExemptionAuthorization: false,
    workHistory: [{ from: '2025-07-07', to: '2028-06-30' }],
  });
  expect(on('2028-07-01').federal?.protectionAndCompliance).toBe(
    'under-review',
  );
  // Leaving on Canada Day, the day after the permit ends: the story's last
  // assessment is that day's, lapse included.
  const left = ca.doActivity(
    visit(jump(graduate, '2028-06-01', '2028-07-01'), 'station', 600),
    'leave',
  );
  expect([left.ending, left.timeline.endedOn]).toEqual(['left', '2028-07-01']);
  expect(unmet(left, 'CA-AIP')).toEqual(
    expect.arrayContaining(['CA-R25', 'CA-R59']),
  );
});

test('a requested endorsement and police certificate are issued the quarter after the request, even while abroad', () => {
  // Both asked for on 2026-03-10.
  const papers = atlanticPapers();
  expect(papers.timeline.atlantic?.endorsement).toEqual({
    province: 'NS',
    issued: '2026-06-01',
    expires: '2026-12-01',
    revoked: false,
  });
  const request = (state: State, date: string) =>
    ca.caRequest(state.timeline, date);
  expect(request(papers, '2026-03-01').atlantic?.endorsement).toBeUndefined();
  expect(
    request(papers, '2026-03-01').federal?.principal?.foreignStays?.[0]
      .certificateIssued,
  ).toBeUndefined();
  expect(
    request(papers, '2026-06-01').federal?.principal?.foreignStays?.[0]
      .certificateIssued,
  ).toBe('2026-06-01');
  // Away three months the same day, so the letters are read in the quarter
  // from 2026-09-01: the dates still follow the request.
  const away = settle(ca.doActivity(visit(papers, 'station', 960), 'travel-3'));
  expect(away.date).toBe('2026-09-01');
  expect(away.timeline.atlantic?.endorsement).toMatchObject({
    issued: '2026-06-01',
    expires: '2026-12-01',
  });
  expect(
    away.timeline.federal?.principal?.foreignStays?.[0].certificateIssued,
  ).toBe('2026-06-01');
  // A save from before the request was recorded gets the endorsement as
  // the letter is read.
  const legacy = structuredClone(papers);
  delete legacy.timeline.atlantic!.endorsement;
  legacy.date = '2026-06-01';
  legacy.pendingEvent = 'ca-endorsement-letter';
  expect(ca.currentEvent(legacy)?.text.en).toContain('expires on 2026-12-01');
  expect(
    ca.resolve(legacy, 'file').timeline.atlantic?.endorsement,
  ).toMatchObject({ issued: '2026-06-01', expires: '2026-12-01' });
});

test('a six-month stay home needs a police certificate for citizenship', () => {
  const citizen = settle(ca.newGame('citizen', 5, 'en'));
  // A month away is not a stay that needs one.
  const short = settle(
    ca.doActivity(visit(citizen, 'station', 600), 'travel-1'),
  );
  expect(short.timeline.residence?.policeStays).toEqual([]);
  // 2026-03-10 to 2026-09-10: in China from the day she left until the day
  // before she came back, 184 days (SRC-262 CIT 0002 Q16).
  const away = settle(
    ca.doActivity(visit(citizen, 'station', 600), 'travel-6'),
  );
  expect(away.timeline.residence?.policeStays).toEqual([
    { from: '2026-03-10', to: '2026-09-09' },
  ]);
  const ready = jump(away, '2028-03-01', '2028-03-14');
  ready.timeline.residence!.taxYears = {
    ...ready.timeline.residence!.taxYears,
    2025: 'filed',
    2026: 'filed',
  };
  ready.result = ca.caRules.evaluate(ready);
  expect(
    ca.filingToday(ready)?.checks.find(({ id }) => id === 'CA-R15')?.status,
  ).not.toBe('MET');
  expect(ca.readyToFile(ready)).toBe(false);
  expect(ca.nextStep(ready)?.en).toContain('police certificate');
  const library = visit(ready, 'library', 600);
  expect(ids(library, 'library')).toContain('cit-police-request');
  const requested = settle(ca.doActivity(library, 'cit-police-request'));
  expect(ids(visit(requested, 'library', 700), 'library')).not.toContain(
    'cit-police-request',
  );
  // Issued at the start of the next quarter (a game setting).
  const next = nextQuarter(requested);
  expect(ca.caRequest(next.timeline, next.date).residence?.policeStays).toEqual(
    [
      {
        from: '2026-03-10',
        to: '2026-09-09',
        certificateOrExceptionAccepted: true,
      },
    ],
  );
  expect(ca.readyToFile(next)).toBe(true);
});

/** CA-R26 if the Atlantic application were filed today. */
const policeCheck = (state: State) =>
  ca.filingToday(state)?.checks.find(({ id }) => id === 'CA-R26')?.status;

test('the Atlantic filing waits for the Indian police certificate', () => {
  // Every paper but the police certificate.
  let state = settle(ca.newGame('graduate', 5, 'en'));
  Object.assign(state.stats, { career: 45, english: 65, money: 9_000 });
  for (const [place, action] of [
    ['work', 'permanent-post'],
    ['newcomer', 'settlement-plan'],
    ['work', 'endorsement-request'],
    ['college', 'exam'],
  ])
    state = settle(ca.doActivity(visit(state, place, 600), action));
  const next = nextQuarter(state);
  expect(policeCheck(next)).not.toBe('MET');
  expect(ca.readyToFile(next)).toBe(false);
  expect(ca.nextStep(next)?.en).toContain('police certificate');
  // Asked for now, issued at the start of next quarter.
  const asked = settle(
    ca.doActivity(visit(next, 'library', 700), 'police-request'),
  );
  expect(ids(visit(asked, 'library', 800), 'library')).not.toContain(
    'police-request',
  );
  expect(policeCheck(nextQuarter(asked))).toBe('MET');
});

test('six months home in India after the certificate needs a new one', () => {
  const asked = settle(
    ca.doActivity(
      visit(settle(ca.newGame('graduate', 5, 'en')), 'library', 600),
      'police-request',
    ),
  );
  const issued = nextQuarter(asked);
  expect(policeCheck(issued)).toBe('MET');
  issued.stats.money = 20_000;
  // 2026-06-09 to 2026-12-09: six months in India, after the certificate of
  // 2026-06-01 (SRC-266).
  const away = settle(ca.doActivity(visit(issued, 'station', 600), 'travel-6'));
  expect(away.timeline.federal?.principal?.foreignStays?.at(-1)).toEqual({
    from: '2026-06-09',
    until: '2026-12-09',
    currentCountry: false,
  });
  expect(policeCheck(away)).not.toBe('MET');
  expect(ids(visit(away, 'library', 600), 'library')).toContain(
    'police-request',
  );
  expect(ca.nextStep(away)?.en).toContain('police certificate');
  const renewed = nextQuarter(
    settle(ca.doActivity(visit(away, 'library', 600), 'police-request')),
  );
  expect(policeCheck(renewed)).toBe('MET');
});

test('an old police letter read after a long stay home does not cover that stay', () => {
  // Asked for on 2026-03-10 (issued 2026-06-01), then six months in India
  // from the same day: the letter waits until she is back.
  let asked = settle(ca.newGame('graduate', 5, 'en'));
  asked.stats.money = 20_000;
  asked = settle(ca.doActivity(visit(asked, 'library', 600), 'police-request'));
  const answer = (state: State) => {
    while (state.pendingEvent)
      state = ca.resolve(state, ca.currentEvent(state)!.choices[0].id);
    return state;
  };
  const back = answer(ca.doActivity(visit(asked, 'station', 700), 'travel-6'));
  expect(back.date).toBe('2026-12-01');
  expect(ca.mailbox(back)).toContain('ca-police-letter');
  const library = (state: State) =>
    ids(
      answer(
        ca.enter({ ...state, day: { ...state.day, minute: 600 } }, 'library'),
      ),
      'library',
    );
  expect(policeCheck(back)).not.toBe('MET');
  expect(library(back)).toContain('police-request');
  // The letter is the certificate of 2026-06-01: reading it changes nothing.
  const read = answer(ca.readMail(back));
  expect(ca.mailbox(read)).not.toContain('ca-police-letter');
  expect(read.timeline.federal?.principal?.foreignStays?.at(-1)).toEqual({
    from: '2026-03-10',
    until: '2026-09-10',
    currentCountry: false,
  });
  expect(policeCheck(read)).not.toBe('MET');
  expect(library(read)).toContain('police-request');
});

test('a CELPIP retaken as the old result lapses keeps the old one for the quarter’s assessment', () => {
  // Passed on 2026-03-10; valid to 2028-03-10 (SRC-268), retaken 2028-03-14.
  const papers = atlanticPapers();
  const retaken = settle(
    ca.doActivity(
      visit(jump(papers, '2028-03-01', '2028-03-14'), 'college', 600),
      'exam',
    ),
  );
  const result = (date: string) =>
    ca.caRequest(retaken.timeline, date).atlantic?.language?.resultDate;
  expect(result('2028-03-01')).toBe('2026-03-10');
  expect(result('2028-03-14')).toBe('2028-03-14');
});

test('the diary counts the citizenship signing as paperwork', () => {
  const citizen = jump(
    settle(ca.newGame('citizen', 5, 'en')),
    '2027-09-01',
    '2027-09-14',
  );
  const folder =
    'The paperwork folder thickened as the next chapter took shape.';
  const diary = (state: State) => ca.narrative(state).map(({ en }) => en);
  expect(diary(citizen)).not.toContain(folder);
  const signed = settle(
    ca.doActivity(visit(citizen, 'visa', 600), 'apply-citizenship'),
  );
  expect(diary(signed)).toContain(folder);
});

test('a trip with an endorsement in hand is back for the last workday it is valid', () => {
  const graduate = settle(ca.newGame('graduate', 5, 'en'));
  const trips = (expires: string) => {
    const state = jump(graduate, '2027-12-01', '2027-12-14');
    state.timeline.atlantic!.endorsement = {
      province: 'NS',
      issued: '2027-06-01',
      expires,
      revoked: false,
    };
    return ids(visit(state, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    );
  };
  // Valid to 2028-06-01: the last workday inside it is 2028-03-14.
  expect(trips('2028-06-01')).toEqual(['travel-1']);
  // On that last workday itself, no trip at all; after it, the certificate
  // has nothing left to protect.
  const onDay = (day: string, expires: string) => {
    const state = jump(graduate, '2028-03-01', day);
    state.timeline.atlantic!.endorsement = {
      province: 'NS',
      issued: '2027-12-01',
      expires,
      revoked: false,
    };
    return ids(visit(state, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    );
  };
  expect(onDay('2028-03-14', '2028-06-01')).toEqual([]);
  expect(onDay('2028-03-18', '2028-06-01')).toEqual(['travel-1']);
  // The same holds for the work permit's last workday.
  const permit = jump(graduate, '2028-06-01', '2028-06-13');
  permit.timeline.document.expires = '2028-08-25';
  expect(
    ids(visit(permit, 'station', 600), 'station').filter((id) =>
      id.startsWith('travel-'),
    ),
  ).toEqual([]);
  // Lapsed already: only the permit limits the trip.
  expect(trips('2027-12-01')).toEqual(['travel-1', 'travel-3']);
  const note = ca.activities(
    visit(jump(graduate, '2027-12-01', '2027-12-14'), 'station', 600),
    'station',
  )[0].note;
  expect(note?.en).toContain('endorsement certificate');
  // Coming back before the PR card ends is the game's rule, not the law's.
  expect(note?.en).toContain('PRTD');
  expect(note?.en).not.toContain('Your work permit or PR card must');
});

test('the diary casts a line off the fishing wharf, not at a pond', () => {
  const wharf = visit(ca.newGame('citizen', 5, 'en'), 'pond', 600);
  const cast = ca.fish(wharf, false);
  expect(cast.log.at(-1)).toMatchObject({
    id: 'fishing',
    text: { zhCN: '在钓鱼码头抛竿', en: 'Cast at the fishing wharf' },
  });
  const diary = ca.narrative(cast);
  expect(diary.map(({ zhCN }) => zhCN).join('\n')).toContain(
    '钓鱼码头抛竿 1 次。',
  );
  expect(diary.map(({ en }) => en).join('\n')).toContain(
    '1 cast at the fishing wharf',
  );
  expect(JSON.stringify(diary)).not.toMatch(/池塘|pond/);
});

test('a lapsed work permit ends the story, and the assessment shows the lapse', () => {
  // Every paper in hand, but the permit ends before the filing.
  let state = nextQuarter(atlanticPapers());
  state.timeline.document.expires = '2026-07-30';
  expect(unmet(state, 'CA-AIP')).not.toContain('CA-R25');
  for (let i = 0; i < 6 && !ca.isOver(state); i++) state = nextDay(state);
  expect([state.ending, state.date]).toEqual(['overstayed', '2026-09-01']);
  // The work stops with the permit, the funds exemption goes with it, and
  // whether the overstay is noncompliance is for an officer to decide.
  const answers = ca.caRequest(state.timeline, state.date);
  expect(answers.atlantic).toMatchObject({
    workingInCanada: false,
    fundsExemptionAuthorization: false,
    workHistory: [{ from: '2025-07-07', to: '2026-07-30' }],
  });
  expect(answers.federal?.protectionAndCompliance).toBe('under-review');
  expect(unmet(state, 'CA-AIP')).toEqual(
    expect.arrayContaining(['CA-R25', 'CA-R59']),
  );
  expect(ca.pathwayOf(state.result, 'CA-AIP')?.status).not.toBe('MET');
});

test('three failed citizenship tests show the final result, not "applied", from that day (review133-1, review133-2)', () => {
  const opening = settle(ca.newGame('citizen', 5, 'en'));
  const state = jump(opening, '2027-09-01', '2027-09-14');
  let played = nextQuarter(
    settle(ca.doActivity(visit(state, 'visa', 600), 'apply-citizenship')),
  );
  expect(ca.progress(played).cit.outcome).toBe('FILED');
  for (let i = 0; i < values.citTestFormat.value.attempts; i++) {
    played.stats.civics = 40;
    const failed = settle(
      ca.doActivity(visit(played, 'visa', 600), 'cit-test'),
    );
    // With chances left, the application is still in and waiting. The last
    // failure shows on its own day, once its card is closed (review133-2).
    if (i < values.citTestFormat.value.attempts - 1)
      expect(ca.progress(failed).cit.outcome).toBe('FILED');
    else {
      expect(failed.pendingEvent).toBeUndefined();
      expect(ca.progress(failed).cit).toEqual({
        outcome: 'NOT_MET',
        percent: 0,
      });
      // The office speaks of this game's result, not the real process's
      // next steps (review133-3).
      const step = ca.nextStep(failed)!;
      expect(step.en).not.toContain('which is final');
      expect(step.en).toContain('final result in this game');
      expect(step.zhCN).toContain('本局的最终结果');
    }
    played = nextQuarter(failed);
    if (i < values.citTestFormat.value.attempts - 1)
      expect(ca.progress(played).cit.outcome).toBe('FILED');
  }
  expect(played.timeline.filed?.tests?.map(({ passed }) => passed)).toEqual(
    Array(values.citTestFormat.value.attempts).fill(false),
  );
  const pathway = ca.pathwayOf(played.result, 'CA-CITIZENSHIP')!;
  expect(pathway.status).toBe('NOT_MET');
  const cit = ca.progress(played).cit;
  expect(cit.outcome).toBe('NOT_MET');
  expect(cit.percent).toBeLessThan(100);
});
