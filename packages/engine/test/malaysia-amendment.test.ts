import { describe, expect, test } from 'vitest';
import {
  PARAMETERS_BY_COUNTRY,
  malaysiaA1752,
  malaysiaFull2026_11,
} from '@uk-immigration/policy-data';
import {
  MY_FULL_PATHWAYS,
  evaluateMalaysiaAmendment,
  evaluateMalaysiaFull,
} from '../src';
import type { MyFullRequest, MyPathwayId } from '../src';

const day = '2026-11-24';
const earlierFiling = '2026-11-23';

// A permanent resident since childhood, aged 19 on `day`: 18 or over under
// the amended Article 19(1), under 21 under the unamended text.
const young = {
  simulationDate: day,
  dateOfBirth: '2007-06-01',
  nationality: 'CN',
  passes: [],
  trips: [],
  family: { tie: 'child-of-citizen' },
  language: { malay: 'good' },
  criminalRecord: 'none',
  citizenship: {
    permanentResidentSince: '2014-01-01',
    intendsToResidePermanently: 'yes',
    qualifyingReferees: 2,
    renounceOtherNationality: 'yes',
    completeTravelRecords: true,
    taxReturnsFiveYears: true,
  },
} satisfies MyFullRequest;

// A citizen's wife resident throughout the last two years.
const wife = {
  simulationDate: day,
  dateOfBirth: '1990-05-01',
  nationality: 'CN',
  passes: [],
  trips: [],
  language: { malay: 'moderate' },
  criminalRecord: 'none',
  family: {
    tie: 'wife-of-citizen',
    marriedOn: '2020-01-10',
    marriageRegistration: 'malaysia',
    separated: false,
    divorced: false,
  },
  citizenship: {
    permanentResidentSince: '2022-01-01',
    intendsToResidePermanently: 'yes',
    renounceOtherNationality: 'yes',
  },
} satisfies MyFullRequest;

const current = (id: MyPathwayId, req: MyFullRequest) =>
  evaluateMalaysiaFull({ ...req, pathways: [id] }).columns[0].pathways[0];
const amended = (id: MyPathwayId, req: MyFullRequest) =>
  evaluateMalaysiaAmendment({ ...req, pathways: [id] }).pathways[0];
const cond = (
  p: ReturnType<typeof amended>,
  id: string,
): (typeof p.checks)[number] => {
  const c = p.checks.find((x) => x.id === id);
  expect(c, id).toBeDefined();
  return c!;
};
// An application on one route already made and still pending, filed on
// `filedOn`; 'none' answers "no" on every route.
const pending = (
  req: MyFullRequest,
  route: 'naturalisation' | 'wife' | 'child' | 'none',
  filedOn?: string,
): MyFullRequest => ({
  ...req,
  citizenship: {
    ...req.citizenship,
    pendingNaturalisation: route === 'naturalisation',
    pendingWife: route === 'wife',
    pendingChild: route === 'child',
    ...(route === 'naturalisation' && { pendingNaturalisationOn: filedOn }),
    ...(route === 'wife' && { pendingWifeOn: filedOn }),
    ...(route === 'child' && { pendingChildOn: filedOn }),
  },
});

describe('the Act A1752 rule set', () => {
  test('its own parameter file overrides only the ages and their sources', () => {
    const set = PARAMETERS_BY_COUNTRY.my['my.constitution-amendment-2025'];
    expect(set).toBe(malaysiaA1752);
    expect(set.basedOn).toBe(malaysiaFull2026_11.ruleSetId);
    const old = malaysiaFull2026_11.values;
    const changed = Object.keys(set.values).filter(
      (name) =>
        set.values[name as keyof typeof set.values] !==
        old[name as keyof typeof old],
    );
    expect(changed.sort()).toEqual([
      'childRegistration',
      'naturalisation',
      'wifeRegistration',
    ]);
    // SRC-501 s.6(a), s.2(b) and s.3: twenty-one becomes eighteen.
    expect(set.values.naturalisation.value).toEqual({
      ...old.naturalisation.value,
      minAge: 18,
    });
    expect(set.values.childRegistration.value).toEqual({ underAge: 18 });
    expect(set.values.naturalisation.sources[0]).toEqual({
      srcId: 'SRC-501',
      locator: 's.6(a) p5',
    });
    expect(set.values.wifeRegistration.sources.map((s) => s.locator)).toContain(
      's.8 p6',
    );
  });

  test('one column under its own id, with every pathway in both languages', () => {
    const [zh, en] = (['zh-CN', 'en'] as const).map((locale) =>
      evaluateMalaysiaAmendment({ ...wife, locale }),
    );
    expect(en.id).toBe('my.constitution-amendment-2025');
    expect(en.title).toContain('Act A1752');
    expect(zh.title).toContain('Act A1752');
    expect(en.pathways.map((p) => p.id)).toEqual(MY_FULL_PATHWAYS);
    const shape = (c: typeof en) =>
      c.pathways.map((p) => [p.id, p.status, p.checks.map((x) => x.id)]);
    expect(shape(zh)).toEqual(shape(en));
  });

  test('routes the Act does not change are assessed as under the current rules', () => {
    for (const req of [wife, young, { simulationDate: day }]) {
      const now = evaluateMalaysiaFull(req).columns[0].pathways;
      const after = evaluateMalaysiaAmendment(req).pathways;
      for (const [i, p] of now.entries())
        if (!p.id.startsWith('my.cit.')) expect(after[i]).toEqual(p);
    }
  });

  test('the current rules column keeps the unamended text', () => {
    expect(evaluateMalaysiaFull(young).columns).toHaveLength(1);
    const age = cond(current('my.cit.naturalisation', young), 'my.cit.age');
    expect(age.status).toBe('NOT_MET');
    expect(
      cond(current('my.cit.child-registration', young), 'my.cit.age').status,
    ).toBe('MET');
    expect(
      current('my.cit.wife-registration', wife).checks.map((c) => c.id),
    ).not.toContain('my.cit.malay-language');
    for (const id of [
      'my.cit.naturalisation',
      'my.cit.wife-registration',
      'my.cit.child-registration',
    ] as const)
      expect(
        cond(current(id, wife), 'my.cit.constitution-amendment').pendingDetails,
      ).toEqual(['PD-417']);
  });
});

describe('naturalisation, Article 19 as amended by s.6', () => {
  test('an age the two readings of s.12(1) decide differently is open', () => {
    const p = amended('my.cit.naturalisation', young);
    const age = cond(p, 'my.cit.age');
    expect([age.status, age.kind, age.pendingDetails]).toEqual([
      'UNKNOWN',
      'requirement',
      ['PD-510'],
    ]);
    expect(age.sources[0]).toEqual({ srcId: 'SRC-501', locator: 's.6(a) p5' });
    expect(age.explanation).toContain('18');
    expect(age.explanation).toContain('21');
    // Under the current rules the route is not met; here it stays open, and
    // so does its date (2028-06-01 against today).
    expect(current('my.cit.naturalisation', young).status).toBe('NOT_MET');
    expect(current('my.cit.naturalisation', young).timeEarliestDate).toBe(
      '2028-06-01',
    );
    expect([p.status, p.timeStatus, p.timeEarliestDate]).toEqual([
      'UNKNOWN',
      'UNKNOWN',
      undefined,
    ]);
    expect(p.pendingDetails).toContain('PD-510');
    expect(p.checks.map((c) => c.id)).not.toContain(
      'my.cit.constitution-amendment',
    );
  });

  // review153-1 #2: both readings fail the age today but date it apart.
  test('a minor’s earliest date under the two readings is open with PD-510', () => {
    const minor = { ...young, dateOfBirth: '2010-06-01' };
    const p = amended('my.cit.naturalisation', pending(minor, 'none'));
    const age = cond(p, 'my.cit.age');
    expect(age.status).toBe('NOT_MET');
    expect(age.explanation).not.toContain('结论相同');
    expect(age.explanation).toContain('21');
    expect(p.timeStatus).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-510');
    const saving = cond(p, 'my.cit.amendment-saving');
    expect(saving.pendingDetails).toContain('PD-510');
    expect(saving.explanation).toContain('2028-06-01');
    expect(saving.explanation).toContain('2031-06-01');
  });

  test('an age both readings meet keeps the result and date of the current rules', () => {
    const adult = { ...young, dateOfBirth: '1980-01-01' };
    const now = current('my.cit.naturalisation', adult);
    const p = amended('my.cit.naturalisation', pending(adult, 'none'));
    const age = cond(p, 'my.cit.age');
    expect(age.status).toBe('MET');
    expect(age.pendingDetails).toBeUndefined();
    expect([p.status, p.timeStatus, p.timeEarliestDate]).toEqual([
      now.status,
      now.timeStatus,
      now.timeEarliestDate,
    ]);
    expect(p.pendingDetails).not.toContain('PD-510');
  });

  test('a pending application is decided under the unamended text (s.12(2))', () => {
    const req = pending(young, 'naturalisation', earlierFiling);
    const now = current('my.cit.naturalisation', req);
    const p = amended('my.cit.naturalisation', req);
    expect([p.status, p.timeStatus, p.timeEarliestDate]).toEqual([
      now.status,
      'NOT_MET',
      undefined,
    ]);
    const ageAtFiling = cond(
      current('my.cit.naturalisation', {
        ...req,
        applicationDate: earlierFiling,
      }),
      'my.cit.age',
    );
    expect(cond(p, 'my.cit.age')).toEqual({
      ...ageAtFiling,
      explanation: `按原递交日 ${earlierFiling} 核对。${ageAtFiling.explanation}`,
    });
    const saving = cond(p, 'my.cit.amendment-saving');
    expect(saving.explanation).toContain('s.12(2)');
    expect(saving.pendingDetails).toEqual(['PD-417']);
    // A pending application on another route does not count here.
    expect(
      cond(
        amended('my.cit.naturalisation', pending(young, 'child', day)),
        'my.cit.age',
      ).status,
    ).toBe('UNKNOWN');
  });

  test('an unanswered pending question leaves application-date conditions and timing open', () => {
    const open = amended('my.cit.naturalisation', young);
    const none = amended('my.cit.naturalisation', pending(young, 'none'));
    expect(open.status).toBe(none.status);
    expect(cond(none, 'my.cit.residence').status).toBe('MET');
    expect(cond(open, 'my.cit.residence').status).toBe('UNKNOWN');
    expect(cond(open, 'my.cit.age').status).toBe('UNKNOWN');
    expect([open.timeStatus, open.timeEarliestDate]).toEqual([
      'UNKNOWN',
      undefined,
    ]);
    const text = (p: typeof open) =>
      cond(p, 'my.cit.amendment-saving').explanation;
    expect(text(open)).not.toBe(text(none));
    expect(text(open)).toContain('s.12(2)');
  });

  test('a minor below both naturalisation thresholds fails even without the pending answer or filing date', () => {
    const minor = { ...young, dateOfBirth: '2009-06-01' };
    for (const req of [minor, pending(minor, 'naturalisation')]) {
      const p = amended('my.cit.naturalisation', req);
      expect(cond(p, 'my.cit.age').status).toBe('NOT_MET');
      expect(p.status).toBe('NOT_MET');
    }
  });

  test('a pending naturalisation cannot meet age and residence on different dates', () => {
    const p = amended(
      'my.cit.naturalisation',
      pending(
        {
          ...young,
          dateOfBirth: '2000-01-01',
          citizenship: { ...young.citizenship, permanentResidentSince: null },
          passes: [
            { kind: 'employment', from: '2008-01-01', to: '2019-01-01' },
          ],
        },
        'naturalisation',
      ),
    );
    expect(cond(p, 'my.cit.age').status).toBe('UNKNOWN');
    expect(cond(p, 'my.cit.residence').status).toBe('UNKNOWN');
    expect([p.status, p.timeStatus, p.timeEarliestDate]).toEqual([
      'NOT_MET',
      'NOT_MET',
      undefined,
    ]);
  });
});

describe('registration of a citizen’s child, Articles 15(2) and 15A as amended', () => {
  test('aged 19: under 21 but not under 18, so the age is open', () => {
    const p = amended('my.cit.child-registration', young);
    expect(cond(p, 'my.cit.age').status).toBe('UNKNOWN');
    expect(cond(p, 'my.cit.age').pendingDetails).toEqual(['PD-510']);
    expect(current('my.cit.child-registration', young).timeStatus).toBe('MET');
    expect(p.timeStatus).toBe('UNKNOWN');
  });

  test.each([
    ['zh-CN', '按修正后的条文，无可申请日期（已超出年龄上限）'],
    [
      'en',
      'Under the amended text, there is no eligible application date (over the age limit)',
    ],
  ] as const)(
    'PD-510 distinguishes an age bar from a missing date (%s)',
    (locale, text) => {
      const p = amended(
        'my.cit.child-registration',
        pending({ ...young, locale }, 'none'),
      );
      expect([p.timeStatus, p.timeEarliestDate]).toEqual([
        'UNKNOWN',
        undefined,
      ]);
      const saving = cond(p, 'my.cit.amendment-saving');
      expect(saving.pendingDetails).toContain('PD-510');
      expect(saving.explanation).toContain(text);
      expect(saving.explanation).toContain(day);
    },
  );

  test('a young child meets both readings and is told about the new oath', () => {
    const child = { ...young, dateOfBirth: '2016-01-01' };
    const now = current('my.cit.child-registration', child);
    const p = amended('my.cit.child-registration', pending(child, 'none'));
    expect(cond(p, 'my.cit.age').status).toBe('MET');
    expect([p.status, p.timeStatus]).toEqual([now.status, now.timeStatus]);
    const after = cond(p, 'my.cit.after-grant');
    expect(after.kind).toBe('information');
    expect(after.sources).toEqual([{ srcId: 'SRC-501', locator: 's.5 p4' }]);
    expect(after.explanation).toContain('48');
    const special = cond(p, 'my.cit.special-circumstances');
    expect(special.sources[0]).toEqual({ srcId: 'SRC-501', locator: 's.3 p4' });
  });

  test('a pending registration keeps the under-21 limit', () => {
    const p = amended(
      'my.cit.child-registration',
      pending(young, 'child', earlierFiling),
    );
    expect(cond(p, 'my.cit.age').status).toBe('MET');
    expect(p.timeStatus).toBe('MET');
  });

  // SRC-501 s.12(2) p8 saves only applications pending before commencement.
  test('a child registration filed on the simulation date is assessed as a new application', () => {
    const id = 'my.cit.child-registration';
    const child = { ...young, locale: 'en' } satisfies MyFullRequest;
    const req = pending(child, 'child', day);
    const p = amended(id, req);
    expect(cond(p, 'my.cit.age').status).toBe('UNKNOWN');
    expect(p.timeStatus).toBe('UNKNOWN');
    const saving = cond(p, 'my.cit.amendment-saving');
    expect(saving.explanation).toContain('on or after the simulation date');
    expect(saving.sources).toContainEqual({
      srcId: 'SRC-501',
      locator: 's.12 p8',
    });
    expect(current(id, req)).toEqual(current(id, child));
  });

  // review153-1 #1: s.12(2) keeps the application as filed; a later
  // simulation (or comparison) date does not re-date it.
  test('a registration filed at 19 stays met when the simulation date moves to 21', () => {
    const later = {
      ...pending(young, 'child', day),
      simulationDate: '2028-07-01',
    };
    expect(
      cond(current('my.cit.child-registration', later), 'my.cit.age').status,
    ).toBe('NOT_MET');
    const p = amended('my.cit.child-registration', later);
    expect(cond(p, 'my.cit.age').status).toBe('MET');
    expect([p.timeStatus, p.timeEarliestDate]).toEqual(['MET', day]);
    expect(p.status).not.toBe('NOT_MET');
    expect(cond(p, 'my.cit.amendment-saving').explanation).toContain(day);
  });

  // SRC-500 Art. 18(1) p42: the age at registration determines the prior oath.
  // SRC-515 (PD-416) gives no latest registration date, even for a young child.
  test.each([
    ['new', 'well under the threshold', '2016-01-01', 'UNKNOWN'],
    ['new', 'one week short of the threshold', '2008-12-08', 'UNKNOWN'],
    ['new', 'at the threshold', '2008-12-01', 'NOT_MET'],
    ['pending', 'well under the threshold', '2016-01-01', 'UNKNOWN'],
    ['pending', 'one week short of the threshold', '2008-12-08', 'UNKNOWN'],
    ['pending', 'at the threshold', '2008-12-01', 'NOT_MET'],
    ['unanswered', 'well under the threshold', '2016-01-01', 'UNKNOWN'],
    ['unanswered', 'one week short of the threshold', '2008-12-08', 'UNKNOWN'],
    ['unanswered', 'at the threshold', '2008-12-01', 'NOT_MET'],
  ] as const)(
    'child registration (%s), %s on the simulation date, uses the age at registration for the prior oath',
    (scenario, _, dateOfBirth, status) => {
      const id = 'my.cit.child-registration';
      const child = {
        ...young,
        simulationDate: '2026-12-01',
        dateOfBirth,
        citizenship: { renounceOtherNationality: 'no' },
        locale: 'en',
      } satisfies MyFullRequest;
      const req =
        scenario === 'pending'
          ? pending(child, 'child', '2026-11-30')
          : scenario === 'new'
            ? pending(child, 'none')
            : child;
      const pathway = amended(id, req);
      const oath = cond(pathway, 'my.cit.renunciation-oath');
      expect(oath).toMatchObject({ status, kind: 'requirement' });
      expect(oath.sources).toContainEqual({
        srcId: 'SRC-500',
        locator: 'Art. 18(1) p42',
      });
      if (status === 'UNKNOWN') {
        expect(oath.explanation).toContain('18 or over at registration');
        expect(oath.explanation).toContain('if they are still under 18');
        expect(oath.pendingDetails).toEqual(['PD-416']);
        expect(cond(pathway, 'my.cit.age').status).toBe('MET');
      } else {
        expect(oath.explanation).toContain(
          'is registered only after taking the oath',
        );
      }
      expect(current(id, req)).toEqual(current(id, child));
      expect(cond(current(id, req), 'my.cit.renunciation-oath')).toMatchObject(
        status === 'UNKNOWN'
          ? { status: 'MET', kind: 'information', applicable: false }
          : { status: 'NOT_MET', kind: 'requirement' },
      );
    },
  );

  // Registration after the simulation date can already be over the threshold
  // even when the known original filing date was just before it.
  test.each(['my.cit.child-registration', 'my.cit.wife-registration'] as const)(
    'a pending %s requires the oath once the applicant reaches the registration age',
    (id) => {
      const isChild = id === 'my.cit.child-registration';
      const route = isChild ? 'child' : 'wife';
      const filedOn = '2026-05-31';
      const req = pending(
        {
          ...(isChild ? young : wife),
          dateOfBirth: '2008-06-01',
          citizenship: {
            renounceOtherNationality: 'no',
            permanentResidentSince: '2020-01-01',
          },
          locale: 'en',
        },
        route,
        filedOn,
      );
      const p = amended(id, req);
      const oath = (path: typeof p) => cond(path, 'my.cit.renunciation-oath');
      expect([oath(p).status, oath(p).kind]).toEqual([
        'NOT_MET',
        'requirement',
      ]);
      expect(oath(p).explanation).not.toContain('if they are still under 18');
      expect(oath(amended(id, pending(req, route))).status).toBe('NOT_MET');
      expect(
        oath(amended(id, { ...req, simulationDate: filedOn })),
      ).toMatchObject({ status: 'UNKNOWN', kind: 'requirement' });
      expect(oath(p).sources).toContainEqual({
        srcId: 'SRC-500',
        locator: 'Art. 18(1) p42',
      });
      expect(oath(current(id, req)).status).toBe('NOT_MET');
      const willing = amended(id, {
        ...req,
        citizenship: { ...req.citizenship, renounceOtherNationality: 'yes' },
      });
      expect(oath(willing).status).toBe('MET');
      expect(oath(amended(id, pending(req, route, '2026-06-01'))).status).toBe(
        'NOT_MET',
      );
      if (isChild) {
        expect(cond(p, 'my.cit.age').status).toBe('MET');
        expect(p.timeEarliestDate).toBe(filedOn);
        expect(p.checks.some((c) => c.id === 'my.cit.after-grant')).toBe(false);
      } else {
        const original = cond(
          current(id, { ...req, applicationDate: filedOn }),
          'my.cit.residence',
        );
        expect(cond(p, 'my.cit.residence')).toEqual({
          ...original,
          explanation: `Checked on the original filing date, ${filedOn}. ${original.explanation}`,
        });
        expect(cond(p, 'my.cit.after-grant').sources).not.toContainEqual({
          srcId: 'SRC-501',
          locator: 's.5 p4',
        });
      }
    },
  );

  test('without the filing date, definite age decisions still carry through to timing', () => {
    const p = amended('my.cit.child-registration', pending(young, 'child'));
    expect(cond(p, 'my.cit.age').status).toBe('MET');
    expect(cond(p, 'my.cit.age').explanation).toContain('未填');
    expect([p.timeStatus, p.timeEarliestDate]).toEqual(['MET', undefined]);
    const child = { ...young, dateOfBirth: '2016-01-01' };
    const unanswered = amended('my.cit.child-registration', child);
    expect(cond(unanswered, 'my.cit.age').status).toBe('MET');
    expect([unanswered.timeStatus, unanswered.timeEarliestDate]).toEqual([
      'MET',
      undefined,
    ]);
    const n = amended(
      'my.cit.naturalisation',
      pending(young, 'naturalisation'),
    );
    expect(cond(n, 'my.cit.age').status).toBe('NOT_MET');
    expect(cond(n, 'my.cit.residence').status).toBe('UNKNOWN');
  });

  // review153-1 #2: what follows the grant is not covered by s.12.
  test('what follows the grant is given under both texts with PD-510', () => {
    const child = { ...young, dateOfBirth: '2016-01-01' };
    for (const req of [child, pending(child, 'child', earlierFiling)]) {
      const after = cond(
        amended('my.cit.child-registration', req),
        'my.cit.after-grant',
      );
      expect([after.kind, after.status, after.pendingDetails]).toEqual([
        'information',
        'UNKNOWN',
        ['PD-510'],
      ]);
      expect(after.explanation).toContain('按修正后的条文');
      expect(after.explanation).toContain('48');
      expect(after.explanation).toContain('s.12');
    }
    const special = cond(
      amended('my.cit.child-registration', child),
      'my.cit.special-circumstances',
    );
    expect(special.pendingDetails).toEqual(['PD-510']);
    expect(special.explanation).toContain('按修正后的条文');
    expect(special.explanation).toContain('21');
  });
});

describe('registration as a citizen’s wife, Article 15(1) as amended by s.2', () => {
  test('the new Malay requirement is open, and the route with it', () => {
    const now = current('my.cit.wife-registration', wife);
    const p = amended('my.cit.wife-registration', pending(wife, 'none'));
    const malay = cond(p, 'my.cit.malay-language');
    expect([malay.status, malay.kind, malay.pendingDetails]).toEqual([
      'UNKNOWN',
      'requirement',
      ['PD-511', 'PD-510'],
    ]);
    expect(malay.sources).toEqual([
      { srcId: 'SRC-501', locator: 's.2(a)(iii) p4' },
    ]);
    expect(malay.explanation).toContain('一般');
    expect(p.status).toBe('UNKNOWN');
    // Residence is unchanged, so its date is as under the current rules.
    expect([p.timeStatus, p.timeEarliestDate]).toEqual([
      now.timeStatus,
      now.timeEarliestDate,
    ]);
    const after = cond(p, 'my.cit.after-grant');
    expect(after.sources[0]).toEqual({ srcId: 'SRC-501', locator: 's.8 p6' });
    expect(after.explanation).toContain('以登记取得公民身份之日');
    expect(after.explanation).toContain('自结婚日起');
    expect(after.pendingDetails).toEqual(['PD-510']);
    // review153-1 #3: entitlement now also turns on Malay.
    expect(cond(p, 'my.cit.entitlement').explanation).toContain('马来语');
    // An adult wife is not told about the registered minor's oath.
    expect(after.explanation).not.toContain('48');
  });

  test('a wife who may be under 18 is told about the new oath (review153-1 risk)', () => {
    const minor = { ...wife, dateOfBirth: '2010-01-01' };
    const after = cond(
      amended('my.cit.wife-registration', minor),
      'my.cit.after-grant',
    );
    expect(after.explanation).toContain('48');
    expect(after.sources.map((x) => x.locator)).toContain('s.5 p4');
  });

  test('a pending registration has no Malay requirement', () => {
    const req = pending(wife, 'wife', earlierFiling);
    const now = current('my.cit.wife-registration', req);
    const p = amended('my.cit.wife-registration', req);
    expect(p.checks.map((c) => c.id)).not.toContain('my.cit.malay-language');
    expect(p.status).toBe(now.status);
    const after = cond(p, 'my.cit.after-grant');
    expect(after.explanation).toContain('自结婚日起');
    expect(after.explanation).toContain('以登记取得公民身份之日');
    expect(after.pendingDetails).toEqual(['PD-510']);
  });

  test('a wife registration filed on the simulation date checks Malay as a new application', () => {
    const id = 'my.cit.wife-registration';
    const req = pending(wife, 'wife', day);
    const p = amended(id, req);
    expect(cond(p, 'my.cit.malay-language').status).toBe('UNKNOWN');
    const saving = cond(p, 'my.cit.amendment-saving');
    expect(saving.explanation).toContain('模拟日当天或之后');
    expect(saving.pendingDetails).toContain('PD-417');
    expect(current(id, req)).toEqual(current(id, wife));
  });

  test('a pending wife registration without a date excludes first meeting residence on the simulation date', () => {
    const id = 'my.cit.wife-registration';
    const req = pending(
      {
        ...wife,
        citizenship: {
          ...wife.citizenship,
          permanentResidentSince: '2024-11-24',
        },
      },
      'wife',
    );
    expect(cond(current(id, req), 'my.cit.residence').status).toBe('MET');
    expect(cond(amended(id, req), 'my.cit.residence').status).toBe('NOT_MET');
  });

  test('a pending wife registration keeps the residence shortfall on the filing date', () => {
    const req = pending(
      {
        ...wife,
        simulationDate: '2026-12-01',
        citizenship: {
          ...wife.citizenship,
          permanentResidentSince: '2024-01-01',
        },
      },
      'wife',
      '2025-03-01',
    );
    const now = current('my.cit.wife-registration', req);
    expect(cond(now, 'my.cit.residence').status).toBe('MET');
    const p = amended('my.cit.wife-registration', req);
    expect(cond(p, 'my.cit.residence').status).toBe('NOT_MET');
    expect([p.status, p.timeStatus, p.timeEarliestDate, p.assumptions]).toEqual(
      ['NOT_MET', 'NOT_MET', undefined, []],
    );
    expect(p.summary).not.toContain('2026-01-01');
  });

  test('without a filing date residence fails only if no earlier date could meet it', () => {
    const short = {
      ...wife,
      citizenship: {
        ...wife.citizenship,
        permanentResidentSince: '2026-01-01',
      },
    } satisfies MyFullRequest;
    for (const req of [short, pending(short, 'wife')]) {
      const p = amended('my.cit.wife-registration', req);
      expect(cond(p, 'my.cit.residence').status).toBe('NOT_MET');
      expect(p.status).toBe('NOT_MET');
    }
    const absence = {
      ...wife,
      trips: [
        { departed: '2025-01-01', returned: '2026-10-01', reason: 'other' },
      ],
    } satisfies MyFullRequest;
    const historical = amended(
      'my.cit.wife-registration',
      pending(absence, 'wife'),
    );
    expect(cond(historical, 'my.cit.residence').status).toBe('UNKNOWN');
    expect(historical.timeStatus).toBe('UNKNOWN');
    const missingPasses = amended(
      'my.cit.wife-registration',
      pending({ ...short, passes: undefined }, 'wife'),
    );
    expect(cond(missingPasses, 'my.cit.residence').status).toBe('UNKNOWN');
  });
});
