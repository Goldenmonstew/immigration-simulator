import { japanRevocation2027_04 } from '@uk-immigration/policy-data/japan';
import { describe, expect, test } from 'vitest';
import { prEvidence } from './japan-pr-fixture';
import {
  evaluateJapan,
  evaluateJapanFull,
  japanTripConflicts,
  japanTripOccurrences,
} from '../src';
import type {
  JpFullNaturalisationRoute,
  JpFullPathway,
  JpFullPrRoute,
  JpFullReentryRequest,
  JpFullRequest,
  JpHspSnapshot,
  JpNaturalisationEvidence,
  JpPrCommonEvidence,
  JpPrRequest,
} from '../src';
import { expectSameFigures } from './helpers';

const base = {
  simulationDate: '2027-04-01',
  stayStart: '2017-04-01',
  dateOfBirth: '1990-05-01',
  trips: [],
  locale: 'en',
} satisfies JpFullRequest;

const general = { route: 'general', statusStart: '2022-04-01' } as const;

test.each([
  ['', '2026-11-25', false],
  ['2026-11-27', '2026-11-25', false],
  ['2026-11-24', '2026-11-25', true],
  ['2026-11-24', undefined, true],
] as const)(
  'without a departure date, only the original return %s can establish departure for a comparison with %s',
  (original, assumed, departed) => {
    const journeys = japanTripOccurrences({
      simulationDate: '2026-11-26',
      trips: [],
      reentry: [
        {
          route: 'ordinary',
          comparisonHistoryReturnOn: original,
          returnOn: assumed,
        },
      ],
    });
    expect(journeys.reentry[0].occurrence).toEqual({
      departed,
      returned: false,
    });
  },
);

const natEvidence = {
  japaneseCitizen: false,
  inJapan: true,
  lawfulDomicile: true,
  capacityUnderHomeLaw: true,
  goodConductConfirmed: true,
  criminalOrTrafficHistory: 'none',
  livelihoodConfirmed: true,
  nationality: 'all-nationalities-lost-on-naturalisation',
  constitutionalConditionConfirmed: true,
  integratedIntoJapanConfirmed: true,
  japaneseLanguage: { authorityConfirmed: true },
  requiredInterviewAndAssessmentComplete: true,
  tax: 'on-time',
  pension: 'lawful-exemption',
  publicHealthInsurance: 'on-time',
  residenceEvidenceReady: true,
  healthInsuranceEvidenceReady: true,
  motivationReady: true,
  oathReady: true,
  filer: 'self',
  filedAtJurisdictionalBureau: true,
  writtenDocumentsAndTranslationsReady: true,
} satisfies JpNaturalisationEvidence;

const pr = (
  route: JpFullPrRoute = general,
  evidence: JpPrCommonEvidence = prEvidence,
  request: Partial<JpFullRequest> = {},
) =>
  evaluateJapanFull({
    ...base,
    ...request,
    permanentResidence: { routes: [route], evidence },
  }).columns[0].pathways[0];

const nat = (
  route: JpFullNaturalisationRoute = { route: 'general' },
  evidence: JpNaturalisationEvidence = natEvidence,
  request: Partial<JpFullRequest> = {},
) =>
  evaluateJapanFull({
    ...base,
    ...request,
    naturalisation: { routes: [route], evidence },
  }).columns[0].pathways[0];

const reentry = (
  route: JpFullReentryRequest,
  request: Partial<JpFullRequest> = {},
) =>
  evaluateJapanFull({
    ...base,
    applicationDate: request.simulationDate ?? '2026-09-24',
    ...request,
    reentry: [route],
  }).columns[0].pathways[0];

const condition = (path: JpFullPathway, suffix: string) =>
  path.checks.find(
    ({ id }) => id === `${path.id.split('.').slice(0, 2).join('.')}.${suffix}`,
  )!;
const status = (path: JpFullPathway, suffix: string) =>
  condition(path, suffix).status;

test.each(['zh-CN', 'en'] as const)(
  'projects absences to the filing date using the original simulation date (%s)',
  (locale) => {
    const request = {
      simulationDate: '2027-04-01',
      applicationDate: '2027-04-08',
      trips: [{ departed: '2027-04-04', returned: '2027-04-07', departure: 'deemed' }],
      locale,
    } satisfies Partial<JpFullRequest>;
    const residence = pr(general, prEvidence, request);
    expect(condition(residence, 'total-absence').explanation).toContain(
      locale === 'en' ? 'Projected through 2027-04-08' : '按所填行程推算至 2027-04-08',
    );
    expect(condition(residence, 'total-absence').explanation).toContain(
      locale === 'en' ? '2 days abroad' : '合计 2 天',
    );
    expect(residence.summary).toContain(
      locale === 'en' ? 'would meet the time requirements' : '拟递交日（2027-04-08）预计满足',
    );
    expect(nat({ route: 'general' }, natEvidence, request).summary).toContain(
      locale === 'en' ? 'would have 1 trip abroad' : '按所填行程预计，',
    );
  },
);

describe('deemed re-entry on a trip in the shared history', () => {
  const departed = '2024-04-01';
  const evaluateTrip = (
    returned: string,
    historyStatus?: boolean,
    routeStatus?: boolean,
    routeDeparture = departed,
  ) =>
    evaluateJapanFull({
      ...base,
      trips: [
        {
          departed,
          returned,
          departure: 'deemed',
          specialPermanentResident: historyStatus,
        },
      ],
      naturalisation: { routes: [{ route: 'general' }], evidence: natEvidence },
      reentry: [
        {
          route: 'deemed',
          departureOn: routeDeparture,
          returnOn: returned,
          specialPermanentResident: routeStatus,
          stayIndefinite: true,
          lawfulStatus: true,
          passportValid: true,
          residentCardOrCertificate: true,
          formalPermitRequired: false,
          declaredIntentAtDeparture: true,
          permitVoided: false,
        },
      ],
    }).columns[0].pathways;

  test.each([
    ['2025-10-01', undefined, true, 'MET', 'UNKNOWN'],
    ['2025-10-01', true, undefined, 'MET', 'UNKNOWN'],
    ['2025-10-01', false, undefined, 'NOT_MET', 'NOT_MET'],
    ['2025-10-01', undefined, undefined, 'UNKNOWN', 'UNKNOWN'],
    ['2025-10-01', true, false, 'UNKNOWN', 'UNKNOWN'],
    ['2025-04-01', undefined, false, 'MET', 'UNKNOWN'],
    ['2026-04-01', undefined, true, 'MET', 'UNKNOWN'],
    ['2026-04-02', undefined, true, 'NOT_MET', 'NOT_MET'],
  ] as const)(
    'return on %s with special status in history %s and route %s',
    (returned, historyStatus, routeStatus, travel, domicile) => {
      const [nat, reentry] = evaluateTrip(returned, historyStatus, routeStatus);
      expect(status(reentry, 'return-continuity')).toBe(travel);
      const check = condition(nat, 'domicile-years');
      expect(check.status).toBe(domicile);
      // Even an unexpired permit leaves continuous domicile to individual review.
      expect(check.explanation).toContain(
        domicile === 'NOT_MET' ? returned : base.stayStart,
      );
      if (returned > '2025-04-01') {
        expect(check.sources).toContainEqual({
          srcId: 'SRC-442',
          locator: '第23条第2項',
        });
        if (travel === 'UNKNOWN')
          expect(nat.summary).toContain(
            historyStatus === true && routeStatus === false
              ? 'special permanent resident status at departure'
              : 'whether you were a special permanent resident',
          );
      }
    },
  );

  test('special status for another departure does not resolve the history', () => {
    const [nat] = evaluateTrip('2025-10-01', undefined, true, '2024-04-02');
    expect(nat.summary).toContain(
      'whether you were a special permanent resident',
    );
  });

  test('matches each return when several deemed itineraries are assessed', () => {
    const returned = '2025-10-01';
    const route = {
      route: 'deemed',
      departureOn: departed,
      stayIndefinite: true,
    } as const;
    const [nat, other, matched] = evaluateJapanFull({
      ...base,
      trips: [{ departed, returned, departure: 'deemed' }],
      naturalisation: { routes: [{ route: 'general' }], evidence: natEvidence },
      reentry: [
        { ...route, returnOn: '2025-10-02', specialPermanentResident: false },
        { ...route, returnOn: returned, specialPermanentResident: true },
      ],
    }).columns[0].pathways;
    expect(status(other, 'deemed-validity')).toBe('NOT_MET');
    expect(status(matched, 'deemed-validity')).toBe('MET');
    expect(condition(nat, 'domicile-years').explanation).toContain(
      base.stayStart,
    );
    expect(nat.summary).not.toContain(
      'whether you were a special permanent resident',
    );
  });
});

describe('permanent residence', () => {
  test('excludes Intra-company Transferee from qualifying stay only under the revised guideline', () => {
    const evidence = {
      ...prEvidence,
      status: { ...prEvidence.status, kind: 'transfer' },
    } satisfies JpPrCommonEvidence;
    const stayStart = '2012-04-01';
    const revised = pr(general, evidence, { stayStart });
    expect(status(revised, 'continuous-stay')).toBe('MET');
    expect(status(revised, 'qualifying-status-stay')).toBe('NOT_MET');
    expect(revised.status).toBe('NOT_MET');
    expect(revised.earliestDate).toBeUndefined();
    expect(
      status(
        pr({ ...general, statusStart: '2022-03-31' }, evidence, {
          stayStart,
          applicationDate: '2027-03-31',
        }),
        'qualifying-status-stay',
      ),
    ).toBe('MET');
  });

  test.each(['transfer2', 'ikuseiShuro'] as const)(
    '%s, created on 2027-04-01, does not count under the revised guideline',
    (kind) => {
      const evidence = {
        ...prEvidence,
        status: { ...prEvidence.status, kind },
      } satisfies JpPrCommonEvidence;
      const result = pr(general, evidence, { stayStart: '2012-04-01' });
      expect(status(result, 'continuous-stay')).toBe('MET');
      expect(status(result, 'qualifying-status-stay')).toBe('NOT_MET');
      expect(result.earliestDate).toBeUndefined();
    },
  );

  test.each([
    ['transfer', 60, '2027-04-01', 'MET'],
    ['transfer', 12, '2027-04-01', 'NOT_MET'],
    ['transfer2', 12, '2027-04-01', 'MET'],
    ['transfer2', 6, '2027-04-01', 'NOT_MET'],
    ['transfer2', 12, '2027-03-31', 'NOT_MET'],
    ['ikuseiShuro', 24, '2027-04-01', 'MET'],
    ['ikuseiShuro', 12, '2027-04-01', 'NOT_MET'],
    ['ikuseiShuro', 24, '2027-03-31', 'NOT_MET'],
  ] as const)(
    'longest period for %s with %i months on %s (SRC-556 別表第二)',
    (kind, grantedPeriodMonths, applicationDate, expected) => {
      const evidence = {
        ...prEvidence,
        status: { ...prEvidence.status, kind, grantedPeriodMonths },
      } satisfies JpPrCommonEvidence;
      const result = pr(general, evidence, { applicationDate });
      const check = condition(result, 'longest-period');
      expect(check.status).toBe(expected);
      expect(check.sources.map(({ srcId }) => srcId)).toContain('SRC-556');
      expect(check.explanation).toContain('category (i)');
    },
  );

  test.each(['transfer2', 'ikuseiShuro'] as const)(
    '%s cannot be held before 2027-04-01, whatever the self-report or confirmation says (review144-1)',
    (kind) => {
      const evidence = {
        ...prEvidence,
        status: {
          ...prEvidence.status,
          kind,
          valid: true,
          authorityConfirmedLongest: true,
          grantedPeriodMonths: kind === 'transfer2' ? 12 : 24,
        },
      } satisfies JpPrCommonEvidence;
      const before = pr(general, evidence, { applicationDate: '2027-03-31' });
      expect(status(before, 'longest-period')).toBe('NOT_MET');
      expect(status(before, 'lawful-filing-status')).toBe('NOT_MET');
      const after = pr(general, evidence, { applicationDate: '2027-04-01' });
      expect(status(after, 'longest-period')).toBe('MET');
      expect(status(after, 'lawful-filing-status')).toBe('MET');
      expect(condition(after, 'longest-period').explanation).toContain(
        'still held an Intra-company Transferee status when the amendment took effect',
      );
    },
  );

  test.each(['transfer2', 'ikuseiShuro'] as const)(
    'the three-year transition does not override the statutory maximum for %s (review144-1)',
    (kind) => {
      const evidence = {
        ...prEvidence,
        status: {
          ...prEvidence.status,
          kind,
          grantedPeriodMonths: 36,
          heldThreeYearPeriodOnTransitionDay: true,
          firstApplicationAfterTransition: true,
          transitionPermitExpiresOn: '2028-04-01',
          decisionOn: '2027-06-01',
        },
      } satisfies JpPrCommonEvidence;
      expect(
        status(
          pr(general, evidence, { applicationDate: '2027-04-01' }),
          'longest-period',
        ),
      ).toBe('NOT_MET');
    },
  );

  test.each([
    [undefined, undefined, 'UNKNOWN', 'UNKNOWN'],
    [false, undefined, 'NOT_MET', 'NOT_MET'],
    [true, undefined, 'UNKNOWN', 'UNKNOWN'],
    [true, '2026-11-11', 'MET', 'UNKNOWN'],
  ] as const)(
    'residence and naturalisation retain renewal evidence at departure: %s, decision %s',
    (renewalPending, renewalDecisionOn, expectedPr, expectedNat) => {
      const trip = {
        departure: 'deemed' as const,
        departed: '2026-10-01',
        stayExpiry: '2026-10-15',
        returned: '2026-11-10',
        renewalPending,
        renewalDecisionOn,
      };
      const request = { trips: [trip], stayStart: '2012-04-01' };
      const result = pr(general, prEvidence, request);
      expect(status(result, 'continuous-stay')).toBe(expectedPr);
      expect(result.status).toBe(expectedPr);
      if (expectedPr === 'UNKNOWN') {
        expect(result.timeStatus).toBe('UNKNOWN');
        expect(result.timeEarliestDate).toBeUndefined();
        expect(result.earliestDate).toBeUndefined();
        expect(condition(result, 'continuous-stay').sources).toContainEqual(
          expect.objectContaining({
            srcId: 'SRC-116',
            locator: expect.stringContaining('Q61'),
          }),
        );
      }
      const residence = nat(
        { route: 'article-6-long-residence' },
        natEvidence,
        request,
      );
      expect(status(residence, 'long-residence')).toBe(expectedNat);
    },
  );

  test.each([
    ['deemed', false, '2024-04-07', 'UNKNOWN', undefined],
    ['none', true, '2024-04-07', 'UNKNOWN', undefined],
    ['deemed', false, '2024-04-08', 'MET', '2027-04-01'],
    ['permit', false, '2024-04-07', 'MET', '2027-04-01'],
    ['none', undefined, '2024-04-07', 'NOT_MET', '2034-04-07'],
  ] as const)(
    'general PR reconciles %s in history with declaration %s for return on %s',
    (departure, declaredIntentAtDeparture, returnOn, expected, milestone) => {
      const departed = '2024-04-01';
      const result = pr(general, prEvidence, {
        trips: [
          {
            departed,
            returned: '2024-04-07',
            departure,
            reentryPermit: departure === 'permit',
          },
        ],
        reentry: [
          {
            route: 'deemed',
            departureOn: departed,
            returnOn,
            declaredIntentAtDeparture,
            stayIndefinite: true,
            lawfulStatus: true,
            passportValid: true,
            residentCardOrCertificate: true,
            formalPermitRequired: false,
            permitVoided: false,
          },
        ],
      });
      expect(status(result, 'continuous-stay')).toBe(expected);
      expect(result.timeEarliestDate).toBe(milestone);
    },
  );

  test('moves Saturday filing to the next open day and preserves the time result', () => {
    const saturday = { simulationDate: '2027-04-03' };
    const stale = pr(general, prEvidence, saturday);
    expect(status(stale, 'filing-in-japan')).toBe('UNKNOWN');
    expect(stale.earliestDate).toBeUndefined();
    const result = pr(general, prEvidence, {
      ...saturday,
      residenceEvidenceOn: '2027-04-05',
    });
    expect(result).toMatchObject({
      status: 'MET',
      earliestDate: '2027-04-05',
      timeStatus: 'MET',
      timeEarliestDate: '2027-04-03',
    });
  });

  test.each([
    [undefined, false, 'UNKNOWN', undefined, undefined],
    ['permit', undefined, 'UNKNOWN', undefined, undefined],
    ['deemed', false, 'MET', '2027-04-05', '2027-04-03'],
    ['permit', true, 'MET', '2027-04-05', '2027-04-03'],
    ['permit', false, 'NOT_MET', undefined, '2036-11-10'],
    ['none', false, 'NOT_MET', undefined, '2036-11-10'],
  ] as const)(
    'checks general PR for a %s departure with valid ordinary permit = %s',
    (departure, reentryPermit, expected, filing, time) => {
      const result = pr(general, prEvidence, {
        simulationDate: '2027-04-03',
        residenceEvidenceOn: '2027-04-05',
        trips: [
          {
            departure,
            reentryPermit,
            departed: '2026-10-01',
            returned: '2026-11-10',
          },
        ],
      });
      expect(result.status).toBe(expected);
      expect(result.earliestDate).toBe(filing);
      expect(result.timeEarliestDate).toBe(time);
      if (expected === 'UNKNOWN') {
        const stay = condition(result, 'continuous-stay');
        expect(stay.status).toBe('UNKNOWN');
        expect(stay.sources).toContainEqual(
          expect.objectContaining({ srcId: 'SRC-116' }),
        );
        expect(result.summary).toContain(
          departure ? 'still valid on return' : 'departure record',
        );
        expect(result.summary).toContain('2026-11-10');
        expect(result.summary).not.toContain('2027-04-05');
      }
    },
  );

  test('an unknown departure method cannot preserve a stay past its confirmed expiry', () => {
    const result = pr(general, prEvidence, {
      trips: [
        {
          departed: '2026-10-01',
          returned: '2026-11-10',
          stayExpiry: '2026-10-15',
          renewalPending: false,
        },
      ],
    });
    expect(status(result, 'continuous-stay')).toBe('NOT_MET');
    expect(result.timeEarliestDate).toBe('2036-11-10');
  });

  test('an unknown method on a trip before the current stay does not delay filing', () => {
    const result = pr(general, prEvidence, {
      trips: [{ departed: '2015-10-01', returned: '2015-11-10' }],
    });
    expect(result.status).toBe('MET');
    expect(result.earliestDate).toBe('2027-04-01');
  });

  test('an unconfirmed departure cannot preserve the stay beyond every permit term', () => {
    const result = pr(general, prEvidence, {
      trips: [{ departed: '2018-10-01', returned: '2026-11-10' }],
    });
    expect(status(result, 'continuous-stay')).toBe('NOT_MET');
    expect(result.timeEarliestDate).toBe('2036-11-10');
    expect(result.summary).toContain('2025-10-01');
  });

  test.each([undefined, true])(
    'rechecks lawful filing on the rescheduled day after expiry (original validity: %s)',
    (valid) => {
      const result = pr(
        general,
        {
          ...prEvidence,
          status: {
            ...prEvidence.status,
            valid,
            expiresOn: '2027-04-04',
            timelyRenewalPending: false,
          },
        },
        { simulationDate: '2027-04-03' },
      );
      expect(status(result, 'lawful-filing-status')).toBe('UNKNOWN');
      expect(result.status).toBe('UNKNOWN');
      const confirmed = pr(
        general,
        {
          ...prEvidence,
          status: {
            ...prEvidence.status,
            expiresOn: '2027-04-04',
            timelyRenewalPending: false,
          },
        },
        {
          simulationDate: '2027-04-03',
          residenceEvidenceOn: '2027-04-05',
        },
      );
      expect(status(confirmed, 'lawful-filing-status')).toBe('NOT_MET');
      expect(result.timeEarliestDate).toBe('2027-04-03');
      expect(result.earliestDate).toBeUndefined();
    },
  );

  test('rechecks presence in Japan on the rescheduled filing day', () => {
    const result = pr(
      general,
      prEvidence,
      {
        simulationDate: '2027-04-03',
        trips: [{ departed: '2027-04-04', returned: '2027-04-07' }],
      },
    );
    expect(status(result, 'filing-in-japan')).toBe('NOT_MET');
    expect(status(result, 'lawful-filing-status')).toBe('NOT_MET');
    expect(result.status).toBe('NOT_MET');
    expect(result.timeEarliestDate).toBe('2027-04-03');
    expect(result.earliestDate).toBeUndefined();
  });

  test('leaves the filing date open when the next weekday may be a holiday', () => {
    const result = pr(general, prEvidence, { simulationDate: '2028-03-18' });
    expect(result.timeEarliestDate).toBe('2028-03-18');
    expect(result.earliestDate).toBeUndefined();
    expect(result.summary).not.toContain('you can file from');
    expect(result.pendingDetails).toContain('PD-370');
  });

  test.each([
    [undefined, 'UNKNOWN', undefined],
    [false, 'NOT_MET', undefined],
    [true, 'MET', '2027-04-01'],
  ] as const)(
    'assesses a long absence with a valid re-entry permit using the authority’s finding (%s)',
    (absenceReasonsConfirmedReasonable, expected, earliestDate) => {
      const result = pr(
        general,
        {
          ...prEvidence,
          nationalInterestConfirmed:
            absenceReasonsConfirmedReasonable === true ? true : undefined,
          absenceReasonsConfirmedReasonable,
        },
        {
          stayStart: '2012-04-01',
          trips: [
            {
              departed: '2021-05-01',
              returned: '2021-12-01',
              departure: 'permit',
              reentryPermit: true,
            },
          ],
        },
      );
      expect(status(result, 'continuous-stay')).toBe('MET');
      expect(status(result, 'qualifying-status-stay')).toBe('MET');
      expect(status(result, 'single-absence')).toBe(expected);
      expect(status(result, 'total-absence')).toBe('MET');
      expect(result.timeStatus).toBe('UNKNOWN');
      expect(result.status).toBe(expected);
      expect(result.earliestDate).toBe(earliestDate);
      if (expected === 'UNKNOWN') {
        const absence = condition(result, 'single-absence');
        expect(absence.pendingDetails).toEqual(['PD-360']);
        expect(absence.sources.map(({ srcId }) => srcId)).toEqual([
          'SRC-114',
          'SRC-115',
        ]);
      }
    },
  );

  const cases = [
    ['lawful-filing-status', { inJapan: false }, 'NOT_MET'],
    ['filing-in-japan', { inJapan: false }, 'NOT_MET'],
    [
      'longest-period',
      { status: { ...prEvidence.status, grantedPeriodMonths: 12 } },
      'NOT_MET',
    ],
    ['good-conduct', { goodConductConfirmed: false }, 'NOT_MET'],
    ['criminal-record', { criminalHistory: 'fine' }, 'NOT_MET'],
    ['national-interest', { nationalInterestConfirmed: undefined }, 'UNKNOWN'],
    ['immigration-duties', { statusActivitiesCompliant: false }, 'NOT_MET'],
    ['tax', { tax: 'late-paid' }, 'NOT_MET'],
    ['pension-payments', { pension: 'unpaid' }, 'NOT_MET'],
    ['public-health-insurance', { publicHealthInsurance: 'unpaid' }, 'NOT_MET'],
    ['address-registration', { actualAddressAndRegister: false }, 'NOT_MET'],
    ['independent-livelihood', { livelihoodConfirmed: false }, 'NOT_MET'],
    ['household-income', { householdIncomeConfirmed: undefined }, 'UNKNOWN'],
    ['projected-pension', { pensionComparisonConfirmed: undefined }, 'UNKNOWN'],
    [
      'public-burden',
      {
        publicBurdenConfirmedAcceptable: undefined,
        publicAssistance: 'received',
      },
      'UNKNOWN',
    ],
    ['public-health', { publicHealthCleared: false }, 'NOT_MET'],
    ['landing-and-security', { otherLandingGroundsCleared: false }, 'NOT_MET'],
    [
      'status-criteria',
      { status: { ...prEvidence.status, fitsCurrentCriteria: false } },
      'NOT_MET',
    ],
    ['guarantor', { guarantor: 'none' }, 'NOT_MET'],
    ['japanese-language', { japaneseB1Confirmed: undefined }, 'UNKNOWN'],
    ['life-rules', { integrationKnowledgeConfirmed: undefined }, 'UNKNOWN'],
    [
      'school-attendance',
      {
        schoolChildren: [{ bornOn: '2015-04-02', attendance: 'not-attending' }],
      },
      'NOT_MET',
    ],
    ['filing-documents', { documentsReady: false }, 'NOT_MET'],
    ['integrated-card-fee', { integratedCard: { requested: true } }, 'UNKNOWN'],
  ] satisfies [string, Partial<JpPrCommonEvidence>, string][];
  test.each(cases)(
    '%s records a positive and an adverse or unconfirmed result',
    (id, evidence, expected) => {
      const good = condition(pr(), id);
      expect(good).toMatchObject({ status: 'MET' });
      expect(good.applicable).toBeUndefined();
      expect(
        condition(pr(general, { ...prEvidence, ...evidence }), id).status,
      ).toBe(expected);
    },
  );

  test.each([
    ['2027-03-18', false],
    ['2027-03-19', true],
    ['2027-04-01', true],
  ] as const)(
    'SRC-849: an application filed on %s must include income, tax and social insurance documents (%s)',
    (applicationDate, listed) => {
      // Long enough in Japan that no date is projected after the filing.
      for (const route of [
        { route: 'general', statusStart: '2020-04-01' },
        { route: 'spouse', marriedLifeFrom: '2018-01-01' },
        { route: 'child-birth', bornOn: '2027-03-10' },
      ] satisfies JpFullPrRoute[])
        for (const [documentsReady, expected] of [
          [true, 'MET'],
          [false, 'NOT_MET'],
        ] as const)
          for (const locale of ['zh-CN', 'en'] as const) {
            const documents = condition(
              pr(route, { ...prEvidence, documentsReady }, {
                applicationDate,
                stayStart: '2015-04-01',
                locale,
              }),
              'filing-documents',
            );
            // The note never decides the check.
            expect(documents.status).toBe(expected);
            expect(
              documents.explanation.includes(
                locale === 'en'
                  ? 'From 2026-06-14, children under 1 usually need no photo.'
                  : '自 2026-06-14 起一般免未满 1 岁者照片。',
              ),
            ).toBe(true);
            expect(
              documents.explanation.includes(
                locale === 'en'
                  ? 'filed from 2027-03-19, documents on annual income'
                  : '2027-03-19 起递交的，年间收入、课税与纳税、社保',
              ),
            ).toBe(listed);
            expect(
              documents.sources.some(({ srcId }) => srcId === 'SRC-849'),
            ).toBe(listed);
          }
    },
  );

  // Assessed before the ordinance starts, with the projected date after it.
  test.each([
    ['2017-03-18', '2027-03-18', false],
    ['2017-03-19', '2027-03-19', true],
  ] as const)(
    'SRC-849: in Japan from %s, projected for %s: the new documents are mentioned (%s)',
    (stayStart, projected, listed) => {
      for (const locale of ['zh-CN', 'en'] as const) {
        const result = pr(
          { route: 'general', statusStart: '2020-04-01' },
          prEvidence,
          { simulationDate: '2026-12-25', stayStart, locale },
        );
        expect(result.timeEarliestDate).toBe(projected);
        const documents = condition(result, 'filing-documents');
        expect(
          documents.explanation.includes(
            locale === 'en'
              ? 'filed from 2027-03-19, documents on annual income'
              : '2027-03-19 起递交的，年间收入、课税与纳税、社保',
          ),
        ).toBe(listed);
        expect(
          documents.sources.some(({ srcId }) => srcId === 'SRC-849'),
        ).toBe(listed);
      }
    },
  );

  test('formal requirements, adverse factors and unknowns produce distinct outcomes', () => {
    expect(pr().status).toBe('MET');
    expect(
      pr(general, { ...prEvidence, nationalInterestConfirmed: undefined })
        .status,
    ).toBe('UNKNOWN');
    expect(
      pr(general, {
        ...prEvidence,
        nationalInterestConfirmed: undefined,
        goodConductConfirmed: false,
      }).status,
    ).toBe('NOT_MET');
    expect(
      pr(general, { ...prEvidence, criminalHistory: 'fine' }),
    ).toMatchObject({
      status: 'MET',
      timeStatus: 'MET',
      timeEarliestDate: '2027-04-01',
    });
    expect(pr(general, { ...prEvidence, japaneseCitizen: true }).status).toBe(
      'NOT_APPLICABLE',
    );
    expect(pr(general, {}, { stayStart: '2025-01-01' })).toMatchObject({
      status: 'NOT_MET',
      timeStatus: 'FUTURE',
    });
  });

  test.each([
    ['2024-06-09', undefined],
    ['2024-06-10', 8_000],
    ['2025-03-31', 8_000],
    ['2025-04-01', 10_000],
    ['2026-09-30', 10_000],
    ['2026-10-01', 200_000],
    ['2027-04-01', 200_000],
  ])(
    'selects the fee by the actual reception date %s',
    (applicationDate, amount) => {
      const c = condition(
        pr(general, prEvidence, { applicationDate }),
        'approval-fee',
      );
      expect(c.fee?.amount).toBe(amount);
      expect(c.status).toBe(amount === undefined ? 'UNKNOWN' : 'MET');
    },
  );

  test('April filings are transitional only if still pending on the revision date', () => {
    const before = pr(general, prEvidence, { applicationDate: '2026-03-31' });
    expect(condition(before, 'household-income').applicable).toBe(false);
    expect(condition(before, 'public-burden').applicable).toBe(false);
    const transition = { applicationDate: '2026-04-01' };
    expect(
      status(pr(general, prEvidence, transition), 'household-income'),
    ).toBe('UNKNOWN');
    expect(
      condition(
        pr(
          general,
          { ...prEvidence, pendingOnIncomeReviewDate: false },
          transition,
        ),
        'household-income',
      ).applicable,
    ).toBe(false);
    const active = pr(
      general,
      { ...prEvidence, pendingOnIncomeReviewDate: true },
      transition,
    );
    expect(status(active, 'household-income')).toBe('MET');
    expect(status(active, 'public-burden')).toBe('MET');
    expect(condition(active, 'projected-pension').applicable).toBe(false);
    expect(condition(pr(), 'integrated-card-fee').fee).toEqual({
      currency: 'JPY',
      amount: 2_700,
    });
  });

  test('counts eligible household income, excludes ineligible pay and counts nonresident dependants', () => {
    const result = pr(general, {
      ...prEvidence,
      applicantAnnualIncomeYen: 4_000_000,
      householdIncomeConfirmed: undefined,
      household: [
        {
          relationship: 'shared-home-and-budget',
          incomeTreatment: 'eligible',
          annualIncomeYen: 2_000_000,
        },
        {
          relationship: 'shared-home-and-budget',
          incomeTreatment: 'nonqualifying-activity',
          annualIncomeYen: 900_000,
        },
        {
          relationship: 'shared-home-and-budget',
          incomeTreatment: 'parents-not-supporting-applicant',
          annualIncomeYen: 3_000_000,
        },
        { relationship: 'nonresident-dependant', annualIncomeYen: 700_000 },
      ],
    });
    expect(condition(result, 'household-income')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-361'],
      explanation: expect.stringContaining(
        'size 5; reported includable annual income JPY 6000000',
      ),
    });
    expect(condition(result, 'household-income').explanation).toContain(
      'living-cost adjustment',
    );
  });

  test('uses nominal grant length and all three conditions of the transition', () => {
    const current = { ...prEvidence.status, grantedPeriodMonths: 36 } as const;
    const route = (
      statusEvidence: JpPrCommonEvidence['status'],
      applicationDate?: string,
    ) =>
      status(
        pr(
          general,
          { ...prEvidence, status: statusEvidence },
          { applicationDate },
        ),
        'longest-period',
      );
    expect(route(current, '2027-03-31')).toBe('MET');
    const transition = {
      ...current,
      heldThreeYearPeriodOnTransitionDay: true,
      firstApplicationAfterTransition: true,
      decisionOn: '2028-04-01',
      transitionPermitExpiresOn: '2028-04-01',
    };
    expect(route(transition)).toBe('MET');
    expect(route({ ...transition, decisionOn: '2028-04-02' })).toBe('NOT_MET');
    expect(route({ ...transition, decisionOn: undefined })).toBe('UNKNOWN');
    expect(
      route({ ...transition, firstApplicationAfterTransition: false }),
    ).toBe('NOT_MET');
    expect(route({ kind: 'entertainer', grantedPeriodMonths: 36 })).toBe('MET');
    expect(route({ kind: 'hsp2', grantedPeriodMonths: 'indefinite' })).toBe(
      'MET',
    );
  });

  test.each([
    ['addressNotices', 'address-registration'],
    ['affiliationNotices', 'immigration-duties'],
  ] as const)(
    '%s distinguishes an omitted filing date from late or unfiled notices',
    (notices, id) => {
      const eventOn = '2027-03-01';
      const assess = (notifiedOn?: string | null, event = eventOn) =>
        condition(
          pr(general, {
            ...prEvidence,
            [notices]: [
              { eventOn: event, ...(notifiedOn !== undefined ? { notifiedOn } : {}) },
            ],
          }),
          id,
        );
      expect(assess()).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-366'],
      });
      expect(assess('2027-03-15').status).toBe('MET');
      expect(assess('2027-03-16').status).toBe('NOT_MET');
      expect(assess(null).status).toBe('NOT_MET');
      expect(assess(null, '2027-03-18').status).toBe('UNKNOWN');
    },
  );

  test('distinguishes first school cohorts born April 1 and 2', () => {
    const school = (
      bornOn: string,
      attendance: 'alternative' | 'not-attending',
    ) =>
      condition(
        pr(general, {
          ...prEvidence,
          schoolChildren: [{ bornOn, attendance }],
        }),
        'school-attendance',
      );
    expect(school('2021-04-01', 'not-attending').status).toBe('NOT_MET');
    expect(school('2021-04-02', 'not-attending').applicable).toBe(false);
    expect(school('2012-04-01', 'not-attending').applicable).toBe(false);
    expect(school('2012-04-02', 'alternative').status).toBe('UNKNOWN');
    const language = (qualifyingSchoolYears: number) =>
      condition(
        pr(general, {
          ...prEvidence,
          qualifyingSchoolYears,
          japaneseB1Confirmed: undefined,
        }),
        'japanese-language',
      );
    expect(language(6).applicable).toBe(false);
    expect(language(5).status).toBe('UNKNOWN');
  });

  test('checks the revised Business Manager thresholds and retains transitional uncertainty', () => {
    const revised = {
      subjectToRevisedCriteria: true,
      officeInJapan: true,
      eligibleEmployees: 1,
      assetsYen: 30_000_000,
      confirmedB2: true,
      relevantGraduateDegree: false,
      managementExperienceYears: 3,
      planProfessionallyConfirmed: true,
    };
    const checkManager = (businessManager: typeof revised) =>
      status(
        pr(general, {
          ...prEvidence,
          status: {
            ...prEvidence.status,
            kind: 'businessManager',
            fitsCurrentCriteria: undefined,
            businessManager,
          },
        }),
        'status-criteria',
      );
    expect(checkManager(revised)).toBe('MET');
    expect(checkManager({ ...revised, assetsYen: 29_999_999 })).toBe('NOT_MET');
    expect(checkManager({ ...revised, managementExperienceYears: 2 })).toBe(
      'NOT_MET',
    );
    expect(checkManager({ ...revised, subjectToRevisedCriteria: false })).toBe(
      'UNKNOWN',
    );
  });

  test('family exemption leaves criminal and public-burden evaluations and distinguishes plausible and approved reduction', () => {
    const evidence: JpPrCommonEvidence = {
      ...prEvidence,
      family: {
        relativeStatus: 'japanese',
        relation: 'spouse',
        genuineMarriage: true,
      },
      goodConductConfirmed: false,
      livelihoodConfirmed: false,
      criminalHistory: 'fine',
      publicBurdenConfirmedAcceptable: undefined,
      feeReduction: 'requested',
    };
    const route = { route: 'spouse', marriedLifeFrom: '2022-04-01' } as const;
    const result = pr(route, evidence);
    expect(status(result, 'qualifying-family')).toBe('MET');
    expect(condition(result, 'good-conduct').applicable).toBe(false);
    expect(condition(result, 'independent-livelihood').applicable).toBe(false);
    expect(status(result, 'criminal-record')).toBe('NOT_MET');
    expect(status(result, 'public-burden')).toBe('UNKNOWN');
    expect(status(result, 'fee-reduction')).toBe('UNKNOWN');
    expect(condition(result, 'approval-fee').fee).toEqual({
      currency: 'JPY',
      amount: 200_000,
      possibleReducedAmount: 20_000,
    });
    const approved = pr(route, { ...evidence, feeReduction: 'approved' });
    expect(status(approved, 'fee-reduction')).toBe('MET');
    expect(condition(approved, 'approval-fee').fee?.amount).toBe(20_000);
    expect(
      status(
        pr(route, {
          ...evidence,
          family: { ...evidence.family, genuineMarriage: false },
        }),
        'qualifying-family',
      ),
    ).toBe('NOT_MET');
  });

  test('child and birth routes distinguish eligible family, residence, filing and reporting', () => {
    const child: JpPrCommonEvidence = {
      ...prEvidence,
      family: { relativeStatus: 'permanent', relation: 'biological-child' },
    };
    expect(status(pr({ route: 'child' }, child), 'qualifying-family')).toBe(
      'MET',
    );
    expect(
      status(
        pr(
          { route: 'child' },
          {
            ...child,
            family: { relativeStatus: 'permanent', relation: 'other-adoption' },
          },
        ),
        'qualifying-family',
      ),
    ).toBe('UNKNOWN');
    const route = {
      route: 'child-birth',
      bornOn: '2026-11-02',
      bornInJapan: true,
      withoutLanding: true,
      heldAnotherStatus: false,
      birthRegisteredOn: '2026-11-16',
    } as const;
    const result = pr(
      route,
      { ...child, photoReady: false },
      { applicationDate: '2026-11-20' },
    );
    expect(status(result, 'birth-filing-window')).toBe('MET');
    expect(status(result, 'birth-acquisition')).toBe('MET');
    expect(status(result, 'birth-registration')).toBe('MET');
    expect(status(result, 'filing-documents')).toBe('MET');
    expect(condition(result, 'longest-period').applicable).toBe(false);
    expect(condition(result, 'approval-fee').fee?.amount).toBe(0);
    const late = pr(
      { ...route, birthRegisteredOn: '2026-11-17', bornInJapan: false },
      child,
      { applicationDate: '2026-12-03' },
    );
    expect(status(late, 'birth-filing-window')).toBe('NOT_MET');
    expect(status(late, 'birth-registration')).toBe('NOT_MET');
    expect(status(late, 'birth-acquisition')).toBe('NOT_MET');
  });

  test('omits the language factor for a Japan-born child changing from a PR family status', () => {
    const route = { route: 'child', bornInJapan: true } as const;
    const evidence = {
      ...prEvidence,
      status: { ...prEvidence.status, kind: 'prFamily' },
      family: { relativeStatus: 'permanent', relation: 'biological-child' },
      japaneseB1Confirmed: false,
      raisingParentB1Confirmed: true,
    } satisfies JpPrCommonEvidence;
    const result = pr(route, evidence);
    expect(status(result, 'qualifying-family')).toBe('MET');
    expect(result.status).toBe('MET');
    expect(condition(result, 'japanese-language').applicable).toBe(false);
    expect(
      status(
        pr({ ...route, bornInJapan: false }, evidence),
        'japanese-language',
      ),
    ).toBe('NOT_MET');
  });

  test('teijusha, refugee and international recognition are distinct', () => {
    const route = { route: 'teijusha', statusStart: '2022-04-01' } as const;
    expect(
      status(
        pr(route, {
          ...prEvidence,
          status: { ...prEvidence.status, kind: 'teijusha' },
        }),
        'long-term-resident',
      ),
    ).toBe('MET');
    expect(status(pr(route), 'long-term-resident')).toBe('NOT_MET');
    const refugee = { route: 'refugee', statusStart: '2022-04-01' } as const;
    const recognised = pr(refugee, {
      ...prEvidence,
      protectionRecognition: 'complementary-protection',
    });
    expect(status(recognised, 'recognised-protection')).toBe('MET');
    expect(condition(recognised, 'independent-livelihood').applicable).toBe(
      false,
    );
    expect(condition(recognised, 'good-conduct').applicable).toBeUndefined();
    expect(
      status(
        pr(refugee, { ...prEvidence, protectionRecognition: 'pending' }),
        'recognised-protection',
      ),
    ).toBe('NOT_MET');
    const resettled = {
      ...general,
      route: 'international-protection',
    } as const;
    expect(
      status(
        pr(resettled, {
          ...prEvidence,
          internationalProtectionConfirmed: true,
        }),
        'international-protection',
      ),
    ).toBe('MET');
    expect(status(pr(resettled), 'international-protection')).toBe('NOT_MET');
    expect(
      status(
        pr(
          resettled,
          { ...prEvidence, internationalProtectionConfirmed: true },
          { stayStart: '2022-04-01' },
        ),
        'continuous-stay',
      ),
    ).toBe('NOT_MET');
  });

  test('regional plans, special zones, contribution and special permission use their own controls', () => {
    const regional = {
      route: 'regional-regeneration',
      planRecognised: true,
      institutionInArea: true,
      designatedInstitutionAndContract: true,
      activityNotice: 37,
      activityQualified: true,
      comparableJapanesePay: true,
      qualifyingTechnologyEducation: false,
      designatedItQualification: false,
      technologyExperienceYears: 10,
      recognisedContribution: true,
    } as const;
    expect(status(pr(regional), 'regional-regeneration')).toBe('MET');
    expect(
      status(
        pr({ ...regional, technologyExperienceYears: 9 }),
        'regional-regeneration',
      ),
    ).toBe('NOT_MET');
    const zone = {
      route: 'structural-zone',
      recognisedZone: true,
      designatedBusiness: true,
      recognisedContribution: true,
    } as const;
    expect(status(pr(zone), 'structural-zone')).toBe('MET');
    expect(
      status(
        pr(zone, prEvidence, { applicationDate: '2027-03-31' }),
        'structural-zone',
      ),
    ).toBe('NOT_MET');
    const contribution = {
      route: 'japan-contribution',
      category: 'prime-director',
      roleYears: 5,
      designatedCategoryEvidence: true,
    } as const;
    expect(
      status(
        pr({ ...contribution, recognisedContribution: true }),
        'recognised-contribution',
      ),
    ).toBe('MET');
    expect(
      status(pr({ ...contribution, roleYears: 4 }), 'recognised-contribution'),
    ).toBe('NOT_MET');
    expect(status(pr(contribution), 'recognised-contribution')).toBe('UNKNOWN');
    const evidence = {
      ...prEvidence,
      specialPermission: { kind: 'stay', grantedOn: '2017-04-01' },
    } as const;
    expect(status(pr(zone, evidence), 'special-permission')).toBe('NOT_MET');
    expect(status(pr(general, evidence), 'special-permission')).toBe('MET');
    expect(
      status(
        pr(general, {
          ...evidence,
          specialPermission: {
            kind: 'landing-refusal',
            grantedOn: '2017-04-02',
          },
        }),
        'special-permission',
      ),
    ).toBe('NOT_MET');
  });
});

describe('highly skilled routes', () => {
  // A technical PhD (30), seven years of experience (15), salary 5m at
  // age 34 (15), and age under 35 (10) sum to exactly 70.
  const snapshot = {
    on: '2027-04-01',
    activity: 'technical',
    qualifyingActivity: true,
    complete: true,
    age: 34,
    remunerationYen: 5_000_000,
    education: 'doctorate',
    relevantExperienceYears: 7,
  } satisfies JpHspSnapshot;
  const hsp70 = {
    route: 'hsp70',
    statusStart: '2024-04-01',
    mode: 'recognised',
    recognisedOn: '2024-04-01',
    recognisedPoints: 70,
    maintained: true,
    current: snapshot,
  } as const;
  const saturday = '2027-04-03';
  const monday = '2027-04-05';
  const saturdayRoute = {
    route: 'hsp70',
    statusStart: '2024-04-01',
    maintained: true,
    mode: 'retrospective',
    current: { on: saturday, confirmedPoints: 80 },
    historical: { on: '2024-04-03', confirmedPoints: 80 },
  } as const;
  test.each(['en', 'zh-CN'] as const)(
    'a closed counter gives dates for both replacement points records and confirms the corrected filing in %s',
    (locale) => {
      const shifted = pr(saturdayRoute, prEvidence, {
        applicationDate: saturday,
        locale,
      });
      expect(shifted.status).toBe('UNKNOWN');
      expect(shifted.earliestDate).toBeUndefined();
      expect(shifted.summary).toContain(
        locale === 'en' ? 'in the questionnaire' : '在问卷中',
      );
      expect(shifted.summary).toContain(monday);
      expect(shifted.summary).toContain('2024-04-05');

      const corrected = pr(
        {
          ...saturdayRoute,
          current: { on: monday, confirmedPoints: 80 },
          historical: { on: '2024-04-05', confirmedPoints: 80 },
        },
        prEvidence,
        { applicationDate: monday, locale },
      );
      expect(corrected).toMatchObject({ status: 'MET', earliestDate: monday });
    },
  );
  test.each(['en', 'zh-CN'] as const)(
    'the next counter day requires fresh points evidence even with other requirements unknown in %s',
    (locale) => {
      const pointsOnly = {
        route: saturdayRoute.route,
        statusStart: saturdayRoute.statusStart,
        current: saturdayRoute.current,
        historical: saturdayRoute.historical,
      };
      const result = pr(pointsOnly, {}, {
        simulationDate: saturday,
        locale,
      });
      expect(result).toMatchObject({
        status: 'UNKNOWN',
        timeStatus: 'MET',
        timeEarliestDate: saturday,
      });
      expect(result.earliestDate).toBeUndefined();
      expect(status(result, 'hsp-current-points')).toBe('UNKNOWN');
      expect(status(result, 'hsp-history')).toBe('UNKNOWN');
      expect(result.summary).not.toContain(
        locale === 'en' ? 'you can file from' : '最早可在',
      );
      expect(result.summary).toContain(
        locale === 'en'
          ? `Set the proposed filing date in the questionnaire to ${monday}`
          : `请在问卷中把拟递交日改为 ${monday}`,
      );
      expect(result.summary).toContain(
        locale === 'en'
          ? 'enter historical evidence for 2024-04-05'
          : '补录 2024-04-05 的历史证据',
      );
    },
  );
  test('70 points, the birthday band, salary minimum and continuous history', () => {
    const result = pr(hsp70);
    expect(condition(result, 'hsp-current-points')).toMatchObject({
      status: 'MET',
      explanation: expect.stringContaining('Points checked: 70'),
    });
    expect(status(result, 'hsp-history')).toBe('MET');
    expect(condition(result, 'japanese-language').applicable).toBe(false);
    const older = pr({ ...hsp70, current: { ...snapshot, age: 35 } });
    expect(condition(older, 'hsp-current-points')).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('Points checked: 50'),
    });
    expect(
      status(
        pr({ ...hsp70, current: { ...snapshot, remunerationYen: 2_999_999 } }),
        'hsp-current-points',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        pr({
          ...hsp70,
          current: {
            ...snapshot,
            remunerationYen: 3_000_000,
            japanHigherEducation: true,
            japaneseEvidence: 'N1-equivalent',
          },
        }),
        'hsp-current-points',
      ),
    ).toBe('MET');
    expect(
      status(pr({ ...hsp70, recognisedOn: '2024-04-02' }), 'hsp-history'),
    ).toBe('NOT_MET');
    expect(status(pr({ ...hsp70, maintained: undefined }), 'hsp-history')).toBe(
      'UNKNOWN',
    );
  });

  test('80 points at filing and exactly one year back, with language exclusions', () => {
    const eighty = { ...snapshot, bjtScore: 400 };
    const route = {
      route: 'hsp80',
      mode: 'retrospective',
      statusStart: '2026-04-01',
      maintained: true,
      current: eighty,
      historical: { ...eighty, on: '2026-04-01' },
    } as const;
    expect(status(pr(route), 'hsp-current-points')).toBe('MET');
    expect(status(pr(route), 'hsp-history')).toBe('MET');
    expect(
      status(
        pr({ ...route, historical: { ...eighty, on: '2026-04-02' } }),
        'hsp-history',
      ),
    ).toBe('UNKNOWN');
    expect(
      status(
        pr({ ...route, historical: { ...route.historical, bjtScore: 399 } }),
        'hsp-history',
      ),
    ).toBe('NOT_MET');
    expect(
      condition(
        pr({
          ...route,
          current: { ...eighty, japanHigherEducation: true, bjtScore: 480 },
        }),
        'hsp-current-points',
      ).explanation,
    ).toContain('Points checked: 95');
    expect(
      condition(
        pr({
          ...route,
          current: { ...eighty, japanHigherEducation: true, bjtScore: 479 },
        }),
        'hsp-current-points',
      ).explanation,
    ).toContain('Points checked: 80');
  });

  test('research and management use distinct salaries, education and bonus tables', () => {
    const different = (current: JpHspSnapshot) =>
      condition(pr({ ...hsp70, current }), 'hsp-current-points');
    const research = {
      ...snapshot,
      activity: 'research',
      age: 29,
      remunerationYen: 2_000_000,
      education: 'doctorate',
      relevantExperienceYears: 7,
      patents: 1,
      qualifyingPublications: 3,
    } as const;
    // 30 + 15 + zero salary points + 15 + 25 research = 85.
    expect(different(research)).toMatchObject({
      status: 'MET',
      explanation: expect.stringContaining('Points checked: 85'),
    });
    // 25 MBA + 25 experience + 20 salary + 5 position + 5 investment = 80.
    const manager = {
      ...snapshot,
      activity: 'management',
      education: 'businessProfessional',
      age: undefined,
      relevantExperienceYears: 10,
      remunerationYen: 15_000_000,
      position: 'director',
      personalInvestmentYen: 100_000_000,
    } as const;
    expect(different(manager).explanation).toContain('Points checked: 80');
    expect(
      different({ ...manager, personalInvestmentYen: 99_999_999 }).explanation,
    ).toContain('Points checked: 75');
  });

  test('J-Skip checks both reference dates and distinct business tracks', () => {
    const skill = {
      activity: 'research',
      qualifyingActivity: true,
      education: 'graduate',
      remunerationYen: 20_000_000,
    } as const;
    const route = {
      route: 'j-skip',
      mode: 'retrospective',
      current: { ...skill, on: '2027-04-01' },
      historical: { ...skill, on: '2026-04-01' },
    } as const;
    expect(status(pr(route), 'j-skip-current')).toBe('MET');
    expect(status(pr(route), 'j-skip-history')).toBe('MET');
    expect(
      status(
        pr({
          ...route,
          historical: { ...route.historical, remunerationYen: 19_999_999 },
        }),
        'j-skip-history',
      ),
    ).toBe('NOT_MET');
    const manager = {
      ...route.current,
      activity: 'management',
      remunerationYen: 40_000_000,
      relevantExperienceYears: 5,
    } as const;
    expect(status(pr({ ...route, current: manager }), 'j-skip-current')).toBe(
      'MET',
    );
    expect(
      status(
        pr({ ...route, current: { ...manager, relevantExperienceYears: 4 } }),
        'j-skip-current',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        pr({ ...route, current: { ...manager, remunerationYen: 39_999_999 } }),
        'j-skip-current',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        pr({
          ...route,
          mode: 'recognised',
          recognisedOn: '2026-04-01',
          remainedRecognised: true,
        }),
        'j-skip-history',
      ),
    ).toBe('MET');
    expect(status(pr({ ...route, mode: 'recognised' }), 'j-skip-history')).toBe(
      'UNKNOWN',
    );
  });
});

describe('naturalisation', () => {
  test('moves ordinary naturalisation filing from Saturday to the next open day', () => {
    const old = nat({ route: 'general' }, natEvidence, {
      simulationDate: '2027-04-03',
    });
    expect(status(old, 'filing-in-japan')).toBe('UNKNOWN');
    expect(status(old, 'lawful-domicile')).toBe('UNKNOWN');
    expect(old.earliestDate).toBeUndefined();
    const result = nat({ route: 'general' }, natEvidence, {
      simulationDate: '2027-04-03',
      residenceEvidenceOn: '2027-04-05',
    });
    expect(status(result, 'domicile-years')).toBe('MET');
    expect(status(result, 'filing-in-japan')).toBe('MET');
    expect(result).toMatchObject({
      status: 'MET',
      earliestDate: '2027-04-05',
      timeStatus: 'MET',
      timeEarliestDate: '2027-04-03',
    });
    expect(result.summary).toContain('competent Legal Affairs Bureau');
  });

  const cases = [
    ['foreign-national', { japaneseCitizen: true }, 'NOT_MET'],
    ['lawful-domicile', { lawfulDomicile: false }, 'NOT_MET'],
    ['filing-in-japan', { inJapan: false }, 'NOT_MET'],
    ['age-and-capacity', { capacityUnderHomeLaw: false }, 'NOT_MET'],
    [
      'good-conduct',
      { goodConductConfirmed: undefined, criminalOrTrafficHistory: 'none' },
      'UNKNOWN',
    ],
    ['livelihood', { livelihoodConfirmed: false }, 'NOT_MET'],
    [
      'nationality-loss',
      {
        nationality: 'will-retain-nationality',
        cannotLoseNationalityByOwnChoice: false,
      },
      'NOT_MET',
    ],
    [
      'constitutional-condition',
      { constitutionalConditionConfirmed: false },
      'NOT_MET',
    ],
    ['integration', { integratedIntoJapanConfirmed: undefined }, 'UNKNOWN'],
    [
      'japanese-language',
      {
        japaneseLanguage: {
          speaking: 'independent',
          reading: 'independent',
          writing: 'independent',
        },
      },
      'UNKNOWN',
    ],
    [
      'interview-and-assessment',
      { requiredInterviewAndAssessmentComplete: false },
      'NOT_MET',
    ],
    ['tax', { tax: 'late-paid' }, 'NOT_MET'],
    ['pension-payments', { pension: 'unpaid' }, 'NOT_MET'],
    ['public-health-insurance', { publicHealthInsurance: 'unpaid' }, 'NOT_MET'],
    [
      'housing-and-health-evidence',
      { residenceEvidenceReady: false },
      'NOT_MET',
    ],
    ['motivation-and-oath', { oathReady: false }, 'NOT_MET'],
    ['filing-and-documents', { filer: 'legal-representative' }, 'NOT_MET'],
  ] satisfies [string, Partial<JpNaturalisationEvidence>, string][];
  test.each(cases)(
    '%s records a positive and an adverse or unconfirmed result',
    (id, evidence, expected) => {
      expect(status(nat(), id)).toBe('MET');
      expect(
        status(nat({ route: 'general' }, { ...natEvidence, ...evidence }), id),
      ).toBe(expected);
    },
  );

  test('keeps the five-year statutory date distinct from the ten-year review', () => {
    const afterFive = nat({ route: 'general' }, natEvidence, {
      stayStart: '2022-04-01',
    });
    expect(status(afterFive, 'domicile-years')).toBe('MET');
    expect(status(afterFive, 'residence-practice')).toBe('NOT_MET');
    const soon = nat({ route: 'general' }, natEvidence, {
      stayStart: '2022-04-02',
    });
    expect(status(soon, 'domicile-years')).toBe('NOT_MET');
    expect(nat().status).toBe('MET');
    expect(
      nat(
        { route: 'general' },
        { ...natEvidence, constitutionalConditionConfirmed: false },
      ).status,
    ).toBe('NOT_MET');
    expect(
      nat(
        { route: 'general' },
        { ...natEvidence, goodConductConfirmed: undefined },
      ).status,
    ).toBe('UNKNOWN');
  });

  test('separates the domestic age threshold, the 2022 transition and foreign-law capacity', () => {
    const onBirthday = nat({ route: 'general' }, natEvidence, {
      dateOfBirth: '2009-04-01',
    });
    expect(status(onBirthday, 'age-and-capacity')).toBe('MET');
    expect(
      status(
        nat({ route: 'general' }, natEvidence, { dateOfBirth: '2009-04-02' }),
        'age-and-capacity',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        nat({ route: 'general', homeMajorityAge: 20 }, natEvidence, {
          dateOfBirth: '2009-04-01',
        }),
        'age-and-capacity',
      ),
    ).toBe('NOT_MET');
    expect(
      condition(
        nat({ route: 'general' }, natEvidence, {
          applicationDate: '2022-03-31',
          dateOfBirth: '2004-03-31',
        }),
        'age-and-capacity',
      ),
    ).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-161', 'PD-377'],
    });
    expect(
      status(
        nat({ route: 'general' }, natEvidence, {
          applicationDate: '2022-04-01',
          dateOfBirth: '2004-03-31',
        }),
        'age-and-capacity',
      ),
    ).toBe('MET');
    expect(
      status(
        nat({ route: 'general' }, natEvidence, { dateOfBirth: undefined }),
        'age-and-capacity',
      ),
    ).toBe('UNKNOWN');
  });

  test('checks nationality loss exceptions and distinguishes fee and post-approval registration', () => {
    const retained = {
      ...natEvidence,
      nationality: 'will-retain-nationality',
      cannotLoseNationalityByOwnChoice: true,
    } as const;
    const undecided = nat({ route: 'general' }, retained);
    expect(status(undecided, 'nationality-loss-exception')).toBe('UNKNOWN');
    expect(status(undecided, 'nationality-loss')).toBe('UNKNOWN');
    const approved = nat(
      { route: 'general' },
      { ...retained, ministerialExceptionConfirmed: true },
    );
    expect(status(approved, 'nationality-loss-exception')).toBe('MET');
    expect(status(approved, 'nationality-loss')).toBe('MET');
    expect(
      status(
        nat(
          { route: 'general' },
          { ...retained, ministerialExceptionConfirmed: false },
        ),
        'nationality-loss',
      ),
    ).toBe('NOT_MET');
    expect(condition(approved, 'application-fee').fee).toEqual({
      currency: 'JPY',
      amount: 0,
    });
    const registration = (familyRegistrationOn?: string) =>
      status(
        nat(
          { route: 'general' },
          {
            ...natEvidence,
            officialGazetteOn: '2027-02-03',
            familyRegistrationOn,
          },
        ),
        'gazette-and-family-registration',
      );
    expect(registration('2027-03-03')).toBe('MET');
    expect(registration('2027-03-04')).toBe('NOT_MET');
    expect(status(nat(), 'gazette-and-family-registration')).toBe('UNKNOWN');
  });

  test('a current spouse can qualify through either Article 7 branch', () => {
    const route = {
      route: 'spouse',
      marriedOn: '2024-04-01',
      stillJapaneseSpouse: true,
    } as const;
    const first = nat({ ...route, marriedOn: '2027-03-30' }, natEvidence, {
      stayStart: '2024-04-01',
    });
    expect(status(first, 'spouse-article-7')).toBe('MET');
    const second = nat(route, natEvidence, { stayStart: '2026-04-01' });
    expect(status(second, 'spouse-article-7')).toBe('MET');
    expect(condition(second, 'age-and-capacity').applicable).toBe(false);
    expect(status(second, 'residence-practice')).toBe('UNKNOWN');
    expect(
      status(
        nat(route, natEvidence, { stayStart: '2026-04-02' }),
        'spouse-article-7',
      ),
    ).toBe('NOT_MET');
    expect(
      status(nat({ ...route, stillJapaneseSpouse: false }), 'spouse-article-7'),
    ).toBe('NOT_MET');
  });

  const routes = [
    [
      'former-national-child',
      {
        route: 'article-6-former-national-child',
        biologicalChildOfFormerNational: true,
      },
      {
        route: 'article-6-former-national-child',
        biologicalChildOfFormerNational: false,
      },
      '2024-04-01',
    ],
    [
      'japan-birth',
      {
        route: 'article-6-japan-birth',
        bornInJapan: true,
        biologicalParentBornInJapan: false,
      },
      {
        route: 'article-6-japan-birth',
        bornInJapan: false,
        biologicalParentBornInJapan: false,
      },
      '2024-04-01',
    ],
    [
      'long-residence',
      { route: 'article-6-long-residence' },
      { route: 'article-6-long-residence' },
      '2017-04-01',
    ],
    [
      'japanese-child',
      {
        route: 'article-8-japanese-child',
        biologicalChildOfJapaneseNational: true,
      },
      {
        route: 'article-8-japanese-child',
        biologicalChildOfJapaneseNational: false,
      },
      '2027-03-01',
    ],
    [
      'adopted-child',
      {
        route: 'article-8-adopted-child',
        adoptedByJapaneseNational: true,
        adoptedWhileMinorUnderHomeLaw: true,
      },
      {
        route: 'article-8-adopted-child',
        adoptedByJapaneseNational: true,
        adoptedWhileMinorUnderHomeLaw: false,
      },
      '2026-04-01',
    ],
    [
      'former-national',
      {
        route: 'article-8-former-national',
        lostJapaneseNationality: true,
        lostAfterNaturalising: false,
      },
      {
        route: 'article-8-former-national',
        lostJapaneseNationality: true,
        lostAfterNaturalising: true,
      },
      '2027-03-01',
    ],
    [
      'stateless-from-birth',
      {
        route: 'article-8-stateless-from-birth',
        bornInJapan: true,
        statelessSinceBirth: true,
        domiciledContinuouslySinceBirth: true,
      },
      {
        route: 'article-8-stateless-from-birth',
        bornInJapan: true,
        statelessSinceBirth: false,
        domiciledContinuouslySinceBirth: true,
      },
      '2024-04-01',
    ],
    [
      'special-merit',
      {
        route: 'article-9-special-merit',
        specialMeritConfirmed: true,
        dietApproval: true,
      },
      {
        route: 'article-9-special-merit',
        specialMeritConfirmed: true,
        dietApproval: false,
      },
      '2027-03-01',
    ],
  ] satisfies [
    string,
    JpFullNaturalisationRoute,
    JpFullNaturalisationRoute,
    string,
  ][];

  test.each(routes)(
    'assesses the statutory route %s',
    (id, eligible, ineligible, start) => {
      const birth = id === 'stateless-from-birth';
      const request = {
        stayStart: start,
        ...(birth ? { dateOfBirth: start } : {}),
      };
      const evidence = birth
        ? {
            ...natEvidence,
            filer: 'legal-representative' as const,
            nationality: 'confirmed-stateless' as const,
          }
        : natEvidence;
      const good = nat(eligible, evidence, request);
      const bad = nat(ineligible, evidence, {
        ...request,
        ...(id === 'long-residence' ? { stayStart: '2017-04-02' } : {}),
      });
      expect(status(good, id)).toBe('MET');
      expect(status(bad, id)).toBe('NOT_MET');
      if (eligible.route.startsWith('article-8-'))
        expect(condition(good, 'livelihood').applicable).toBe(false);
      if (eligible.route.startsWith('article-6-'))
        expect(condition(good, 'age-and-capacity').applicable).toBeUndefined();
      if (eligible.route.startsWith('article-9-')) {
        expect(good.status).toBe('MET');
        expect(condition(good, 'constitutional-condition').applicable).toBe(
          false,
        );
      }
    },
  );

  test('does not guess Article 6 birth interpretation or the filer for a minor', () => {
    const route = {
      route: 'article-6-japan-birth',
      bornInJapan: false,
      biologicalParentBornInJapan: true,
    } as const;
    const unknownParent = nat({
      route: 'article-6-japan-birth',
      bornInJapan: false,
    });
    expect(condition(unknownParent, 'japan-birth')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: expect.arrayContaining(['PD-373']),
    });
    expect(
      status(
        nat({ ...route, biologicalParentBornInJapan: false }),
        'japan-birth',
      ),
    ).toBe('NOT_MET');
    expect(status(nat(route), 'japan-birth')).toBe('UNKNOWN');
    expect(
      status(
        nat({ ...route, authorityConfirmsOverseasBirthBranch: true }),
        'japan-birth',
      ),
    ).toBe('MET');
    const child = {
      route: 'article-8-japanese-child',
      biologicalChildOfJapaneseNational: true,
    } as const;
    const fifteen = nat(child, natEvidence, { dateOfBirth: '2012-04-01' });
    expect(status(fifteen, 'filing-and-documents')).toBe('MET');
    const fourteen = { dateOfBirth: '2012-04-02' };
    expect(
      status(nat(child, natEvidence, fourteen), 'filing-and-documents'),
    ).toBe('NOT_MET');
    const represented = nat(
      child,
      { ...natEvidence, filer: 'legal-representative' },
      fourteen,
    );
    expect(status(represented, 'filing-and-documents')).toBe('MET');
    expect(condition(represented, 'motivation-and-oath').applicable).toBe(
      false,
    );
  });
});

describe('re-entry and travel documents', () => {
  const ordinary = {
    route: 'ordinary',
    inJapanWhenApplying: true,
    lawfulStatus: true,
    excludedStatusOrDetention: false,
    intendsReturn: true,
    passportOrApprovedAlternative: true,
    residentCardOrCertificate: true,
    stayIndefinite: true,
    specialPermanentResident: false,
    visits: 'multiple',
    channel: 'online',
    onlineConcurrentEligibleApplication: true,
    permitVoided: false,
    departureOn: '2026-10-03',
    returnOn: '2032-10-02',
    permit: {
      effectiveOn: '2026-10-02',
      expiresOn: '2031-10-02',
      extendedUntil: '2032-10-02',
      extensionApproved: true,
    },
  } as const;
  const deemed = {
    route: 'deemed',
    specialPermanentResident: false,
    lawfulStatus: true,
    originalStayMonths: 6,
    temporaryVisitor: false,
    passportValid: true,
    residentCardOrCertificate: true,
    formalPermitRequired: false,
    declaredIntentAtDeparture: true,
    permitVoided: false,
    departureOn: '2026-10-02',
    returnOn: '2027-10-02',
    stayExpiresOn: '2028-10-02',
  } as const;

  test.each([
    ['planned', '2026-11-24'],
    ['abroad', '2026-11-28'],
    ['returned', '2026-12-01'],
  ])(
    'changing only the filing date keeps the issued permit valid for a %s trip',
    (_, simulationDate) => {
      const trip = {
        ...ordinary,
        departureOn: '2026-11-26',
        returnOn: '2026-11-30',
        permit: {
          effectiveOn: '2026-11-01',
          expiresOn: '2027-11-01',
          extensionApproved: false,
        },
      };
      const before = reentry(trip, {
        simulationDate,
        applicationDate: '2026-11-24',
      });
      const after = reentry(trip, {
        simulationDate,
        applicationDate: '2026-11-27',
      });
      for (const path of [before, after]) {
        expect(path.status).toBe('MET');
        expect(path.earliestDate).toBeUndefined();
        for (const id of [
          'ordinary-eligibility',
          'online-application',
          'travel-fee',
        ])
          expect(condition(path, id).applicable).toBe(false);
      }
      for (const id of ['ordinary-validity', 'return-continuity']) {
        expect(status(before, id)).toBe('MET');
        expect(condition(after, id)).toEqual(condition(before, id));
      }
    },
  );

  test('a new ordinary permit cannot take effect before it can be filed for', () => {
    const path = reentry(
      {
        ...ordinary,
        departureOn: '2026-11-26',
        returnOn: '2026-11-30',
        permit: {
          effectiveOn: '2026-11-24',
          expiresOn: '2027-11-24',
          extensionApproved: false,
        },
      },
      { simulationDate: '2026-11-23', applicationDate: '2026-11-25' },
    );
    expect(status(path, 'ordinary-eligibility')).toBe('NOT_MET');
    expect(path.status).toBe('NOT_MET');
    expect(path.earliestDate).toBeUndefined();
  });

  test('holding an ordinary permit does not establish that it was used for a recorded departure without permission', () => {
    const returned = '2026-10-07';
    const [pr, travel] = evaluateJapanFull({
      ...base,
      trips: [{ departed: ordinary.departureOn, returned, departure: 'none' }],
      permanentResidence: { routes: [general], evidence: prEvidence },
      reentry: [{ ...ordinary, returnOn: returned }],
    }).columns[0].pathways;
    expect(status(pr, 'continuous-stay')).toBe('NOT_MET');
    expect(status(travel, 'return-continuity')).toBe('NOT_MET');
    expect(condition(travel, 'return-continuity').explanation).toContain('this route was not used');
  });

  test('planned travel uses conditional departure and return notices even for a later filing date', () => {
    const trip = {
      departed: '2028-07-01',
      returned: '2028-12-02',
      departure: 'none',
    } as const;
    const request: JpFullRequest = {
      ...base,
      applicationDate: '2028-08-01',
      trips: [trip],
      permanentResidence: { routes: [general] },
      reentry: [
        {
          ...ordinary,
          departureOn: trip.departed,
          returnOn: trip.returned,
          permitVoided: true,
        },
        {
          route: 'refugee-travel-document',
          departureOn: trip.departed,
          returnOn: trip.returned,
          permit: {
            effectiveOn: '2027-10-01',
            expiresOn: '2029-10-01',
            entryDeadline: '2028-12-01',
          },
        },
      ],
    };
    for (const locale of ['zh-CN', 'en'] as const) {
      const [residence, permit, document] = evaluateJapanFull({
        ...request,
        locale,
      }).columns[0].pathways;
      expect(residence.summary).toContain(
        locale === 'en'
          ? 'You expect to be abroad on the proposed filing date'
          : '按行程计划，拟递交日',
      );
      const details = condition(permit, 'return-continuity').explanation;
      expect(details).toContain(
        locale === 'en'
          ? 'would not be met at departure'
          : '届时无法满足出境所需的再入国条件',
      );
      expect(details).toContain(
        locale === 'en'
          ? 'planned departure uses a different route'
          : '计划采用的出境方式与这条路径不同',
      );
      expect(condition(document, 'return-continuity').explanation).toContain(
        locale === 'en'
          ? 'planned return would be after the designated entry deadline'
          : '计划返日将晚于证件指定的入境期限',
      );
    }
  });

  test('a decision and a new landing each use their own date in the engine result', () => {
    const trip = {
      departed: '2027-03-28',
      returned: '2027-04-05',
      departure: 'deemed',
      stayExpiry: '2027-03-31',
      renewalPending: true,
      renewalDecisionOn: '2027-04-02',
    } as const;
    for (const locale of ['zh-CN', 'en'] as const) {
      const result = (simulationDate: string) =>
        pr(general, {}, { trips: [trip], locale, simulationDate }).summary;
      expect(result('2027-04-01')).toContain(
        locale === 'en'
          ? 'If the renewal decision is made on 2027-04-02'
          : '若于 2027-04-02 作出续期处分',
      );
      expect(result('2027-04-02')).toContain(
        locale === 'en'
          ? 'The renewal decision was on 2027-04-02'
          : '续期处分日为 2027-04-02',
      );
      const route = reentry(
        {
          ...ordinary,
          departureOn: trip.departed,
          newLandingOn: trip.returned,
          returnOn: trip.returned,
        },
        { locale, simulationDate: '2027-04-01' },
      );
      expect(condition(route, 'return-continuity').explanation).toContain(
        locale === 'en'
          ? 'Landing under a new status on 2027-04-05 would end'
          : '若于 2027-04-05 以新身份上陆，原在留将中断',
      );
    }
  });

  test('an ordinary permit cannot preserve the prior stay on a new landing', () => {
    const returned = '2026-10-07';
    const request: JpFullRequest = {
      ...base,
      trips: [
        {
          departed: ordinary.departureOn,
          returned,
          departure: 'permit',
          reentryPermit: true,
        },
      ],
      permanentResidence: { routes: [general], evidence: prEvidence },
      reentry: [{ ...ordinary, returnOn: undefined, newLandingOn: returned }],
    };
    const [pr, travel] = evaluateJapanFull(request).columns[0].pathways;
    expect(status(travel, 'return-continuity')).toBe('NOT_MET');
    expect(status(pr, 'continuous-stay')).toBe('NOT_MET');
    expect(pr.timeEarliestDate).toBe('2036-10-07');
    expect(pr.earliestDate).toBeUndefined();
  });

  test.each([
    {
      channel: 'counter',
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-12',
      permitEffectiveOn: '2027-04-05',
      expectedStatus: 'MET',
      earliestDate: '2027-04-05',
    },
    {
      channel: undefined,
      onlineConcurrentEligibleApplication: false,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-12',
      permitEffectiveOn: '2027-04-05',
      expectedStatus: 'MET',
      earliestDate: '2027-04-05',
    },
    {
      channel: undefined,
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-04',
      permitEffectiveOn: '2027-04-04',
      expectedStatus: 'MET',
      earliestDate: '2027-04-03',
    },
    {
      channel: undefined,
      onlineConcurrentEligibleApplication: undefined,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-12',
      permitEffectiveOn: '2027-04-05',
      expectedStatus: 'UNKNOWN',
      earliestDate: undefined,
    },
    {
      channel: undefined,
      onlineConcurrentEligibleApplication: undefined,
      simulationDate: '2027-04-05',
      departureOn: '2027-04-12',
      permitEffectiveOn: '2027-04-06',
      expectedStatus: 'MET',
      earliestDate: '2027-04-05',
    },
    {
      channel: 'counter',
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-05',
      permitEffectiveOn: '2027-04-05',
      expectedStatus: 'UNKNOWN',
      earliestDate: undefined,
    },
    {
      channel: 'counter',
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-04',
      permitEffectiveOn: '2027-04-04',
      expectedStatus: 'NOT_MET',
      earliestDate: undefined,
    },
    {
      channel: 'online',
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2027-04-03',
      departureOn: '2027-04-04',
      permitEffectiveOn: '2027-04-04',
      expectedStatus: 'MET',
      earliestDate: '2027-04-03',
    },
    {
      channel: 'counter',
      onlineConcurrentEligibleApplication: true,
      simulationDate: '2028-03-18',
      departureOn: '2028-03-24',
      permitEffectiveOn: '2028-03-22',
      expectedStatus: 'UNKNOWN',
      earliestDate: undefined,
    },
  ] as const)(
    'checks ordinary $channel filing (online eligible: $onlineConcurrentEligibleApplication) from $simulationDate for departure on $departureOn',
    ({
      channel,
      onlineConcurrentEligibleApplication,
      simulationDate,
      departureOn,
      permitEffectiveOn,
      expectedStatus,
      earliestDate,
    }) => {
      const result = reentry(
        {
          ...ordinary,
          lawfulStatusOn: earliestDate,
          filingEvidenceOn: earliestDate,
          channel,
          onlineConcurrentEligibleApplication,
          stayIndefinite: false,
          stayExpiresOn: '2030-04-01',
          departureOn,
          returnOn: '2028-05-01',
          permit: {
            effectiveOn: permitEffectiveOn,
            expiresOn: '2029-04-05',
            extensionApproved: false,
          },
        },
        { simulationDate },
      );
      expect(status(result, 'ordinary-eligibility')).toBe(expectedStatus);
      expect(status(result, 'ordinary-validity')).toBe('MET');
      expect(result.status).toBe(expectedStatus);
      expect(result.earliestDate).toBe(earliestDate);
      if (channel === 'online') {
        expect(status(result, 'online-application')).toBe('MET');
      }
      if (channel === undefined) {
        expect(condition(result, 'online-application')).toMatchObject({
          kind: 'information',
          status:
            onlineConcurrentEligibleApplication === undefined
              ? 'UNKNOWN'
              : onlineConcurrentEligibleApplication
                ? 'MET'
                : 'NOT_MET',
        });
      }
      if (expectedStatus === 'UNKNOWN') {
        expect(
          condition(result, 'ordinary-eligibility').pendingDetails,
        ).toContain('PD-370');
      }
    },
  );

  test('ordinary term, extension, fee timing and available channel', () => {
    const apply = (
      route: JpFullReentryRequest,
      simulationDate = '2026-10-01',
    ) => reentry(route, { simulationDate });
    const result = apply(ordinary);
    expect(result.status).toBe('MET');
    expect(status(result, 'ordinary-eligibility')).toBe('MET');
    expect(
      status(
        apply({ ...ordinary, excludedStatusOrDetention: true }),
        'ordinary-eligibility',
      ),
    ).toBe('NOT_MET');
    expect(status(result, 'ordinary-validity')).toBe('MET');
    expect(
      status(
        apply({
          ...ordinary,
          permit: { ...ordinary.permit, extendedUntil: '2032-10-03' },
        }),
        'ordinary-validity',
      ),
    ).toBe('NOT_MET');
    expect(status(result, 'online-application')).toBe('MET');
    const unavailable = apply({
      ...ordinary,
      onlineConcurrentEligibleApplication: false,
    });
    expect(status(unavailable, 'online-application')).toBe('NOT_MET');
    expect(unavailable.status).toBe('NOT_MET');
    expect(
      condition(apply(ordinary, '2025-03-31'), 'travel-fee').fee?.amount,
    ).toBe(6_000);
    expect(condition(result, 'travel-fee').fee).toEqual({
      currency: 'JPY',
      amount: 6_720,
    });
    expect(
      condition(apply(ordinary, '2026-09-30'), 'travel-fee').fee?.amount,
    ).toBe(6_500);
    expect(
      condition(
        apply(
          { ...ordinary, channel: 'counter', visits: 'single' },
          '2025-03-31',
        ),
        'travel-fee',
      ).fee?.amount,
    ).toBe(3_000);
    expect(
      condition(
        apply(
          { ...ordinary, channel: 'counter', visits: 'single' },
          '2025-04-01',
        ),
        'travel-fee',
      ).fee?.amount,
    ).toBe(4_000);
    expect(
      status(
        apply({
          ...ordinary,
          onlineConcurrentEligibleApplication: undefined,
        }),
        'travel-fee',
      ),
    ).toBe('UNKNOWN');
    expect(
      status(
        reentry({ ...ordinary, returnOn: '2032-10-03' }),
        'return-continuity',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        reentry({ ...ordinary, travelDocumentLost: true }),
        'return-continuity',
      ),
    ).toBe('UNKNOWN');
    expect(
      status(
        reentry({
          ...ordinary,
          travelDocumentLost: true,
          expiryCertificateObtained: true,
        }),
        'return-continuity',
      ),
    ).toBe('MET');
  });

  test.each([
    ['2031-10-02', undefined, 'MET'],
    ['2031-11-10', undefined, 'UNKNOWN'],
    ['2031-11-10', '2031-12-02', 'MET'],
    ['2031-11-10', '2031-11-01', 'NOT_MET'],
    ['2032-10-02', undefined, 'UNKNOWN'],
    ['2032-10-03', undefined, 'NOT_MET'],
  ] as const)(
    'ordinary return on %s with approved expiry %s gives %s',
    (returnOn, extendedUntil, expected) => {
      const result = reentry(
        {
          ...ordinary,
          returnOn,
          permit: { ...ordinary.permit, extendedUntil },
        },
        { applicationDate: '2026-10-01' },
      );
      expect(status(result, 'return-continuity')).toBe(expected);
      if (returnOn === '2031-11-10') expect(result.status).toBe(expected);
      const detail = condition(result, 'return-continuity').explanation;
      if (!extendedUntil) {
        expect(detail).not.toContain('verifiable deadline is 2031-10-02');
        if (expected === 'UNKNOWN') expect(detail).toContain('extended expiry');
        if (expected === 'NOT_MET') expect(detail).toContain('2032-10-02');
      }
    },
  );

  test.each([
    ['2031-10-02', undefined, 'MET'],
    ['2031-11-10', undefined, 'UNKNOWN'],
    ['2032-10-02', true, 'UNKNOWN'],
    ['2032-10-03', true, 'NOT_MET'],
  ] as const)(
    'an unanswered extension decision on return %s with consular answer %s gives %s for both documents',
    (returnOn, consularExtension, expected) => {
      const permit = { effectiveOn: '2026-10-02', expiresOn: '2031-10-02' };
      const trip = { departureOn: '2026-10-03', returnOn, consularExtension };
      const results = [
        reentry({ ...ordinary, ...trip, permit }),
        reentry({
          ...trip,
          route: 'refugee-travel-document',
          refugeeRecognition: true,
          hasJapaneseTravelDocument: true,
          permitVoided: false,
          permit: { ...permit, entryDeadlineNotSpecified: true },
        }),
      ];
      for (const result of results) {
        const continuity = condition(result, 'return-continuity');
        expect(continuity.status).toBe(expected);
        expect(continuity.explanation).not.toContain(permit.expiresOn);
        if (expected === 'NOT_MET')
          expect(continuity.explanation).toContain('2032-10-02');
        expect(result.travelDate?.date).toBeUndefined();
      }
    },
  );

  test.each([
    [false, '2032-10-03', 'NOT_MET'],
    [true, '2032-10-03', 'UNKNOWN'],
    [undefined, '2033-10-03', 'NOT_MET'],
  ] as const)(
    'the total ordinary extension limit applies with special resident status %s and return on %s',
    (specialPermanentResident, returnOn, expected) => {
      const result = reentry({
        ...ordinary,
        returnOn,
        specialPermanentResident,
        permit: { effectiveOn: '2026-10-02', extensionApproved: true },
      });
      expect(status(result, 'return-continuity')).toBe(expected);
    },
  );

  test('the ordinary extension also ends within a year of a shorter permit expiry', () => {
    const result = reentry({
      ...ordinary,
      returnOn: '2028-10-03',
      permit: {
        ...ordinary.permit,
        expiresOn: '2027-10-02',
        extendedUntil: undefined,
      },
    });
    expect(status(result, 'return-continuity')).toBe('NOT_MET');
    expect(condition(result, 'return-continuity').explanation).toContain(
      '2028-10-02',
    );
  });

  test('the stay can expire before an approved ordinary extension of unknown length', () => {
    const result = reentry({
      ...ordinary,
      returnOn: '2031-11-10',
      stayExpiresOn: '2031-11-09',
      stayIndefinite: false,
      timelyRenewalPending: false,
      permit: { ...ordinary.permit, extendedUntil: undefined },
    });
    expect(status(result, 'return-continuity')).toBe('NOT_MET');
  });

  test.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)(
    'a return during the special period with renewal %s gives %s',
    (renewal, expected) => {
      const trip = {
        departureOn: '2026-10-01',
        returnOn: '2026-11-10',
        stayExpiresOn: '2026-10-15',
        stayIndefinite: false,
        timelyRenewalPending: renewal,
        renewalDecisionOn: renewal ? '2026-11-20' : undefined,
      };
      const ordinaryResult = reentry({
        ...ordinary,
        ...trip,
        permit: {
          effectiveOn: '2026-09-25',
          expiresOn: '2026-11-15',
          extensionApproved: false,
        },
      });
      const deemedResult = reentry({ ...deemed, ...trip });
      expect(status(ordinaryResult, 'ordinary-validity')).toBe(expected);
      expect(status(deemedResult, 'deemed-validity')).toBe(expected);
      for (const result of [ordinaryResult, deemedResult])
        expect(status(result, 'return-continuity')).toBe(expected);
    },
  );

  test.each([true, undefined])(
    'a decision before expiry preserves the original stay limit with renewal %s',
    (timelyRenewalPending) => {
      const trip = {
        departureOn: '2026-10-01',
        returnOn: '2026-10-10',
        stayExpiresOn: '2026-10-15',
        renewalDecisionOn: '2026-10-08',
        timelyRenewalPending,
      };
      const permit = {
        effectiveOn: '2026-09-25',
        expiresOn: '2026-10-15',
        extensionApproved: false,
      };
      const ordinaryResult = reentry({ ...ordinary, ...trip, permit });
      expect(status(ordinaryResult, 'ordinary-validity')).toBe('MET');
      expect(status(ordinaryResult, 'return-continuity')).toBe('MET');
      const deemedResult = reentry({ ...deemed, ...trip });
      expect(status(deemedResult, 'deemed-validity')).toBe('MET');
      expect(condition(deemedResult, 'deemed-validity').explanation).toContain(
        '2026-10-15',
      );
      expect(status(deemedResult, 'return-continuity')).toBe('MET');
      const afterExpiry = reentry({
        ...deemed,
        ...trip,
        returnOn: '2026-10-16',
      });
      expect(status(afterExpiry, 'return-continuity')).toBe('NOT_MET');
    },
  );

  test('unknown renewal preserves definite permit and special-period limits', () => {
    const trip = {
      departureOn: '2026-10-01',
      returnOn: '2026-11-10',
      stayExpiresOn: '2026-10-15',
      stayIndefinite: false,
    };
    const permitExpired = reentry({
      ...ordinary,
      ...trip,
      permit: {
        effectiveOn: '2026-09-25',
        expiresOn: '2026-10-10',
        extensionApproved: false,
      },
    });
    expect(status(permitExpired, 'ordinary-validity')).toBe('MET');
    expect(status(permitExpired, 'return-continuity')).toBe('NOT_MET');
    for (const input of [
      { ...deemed, ...trip, returnOn: '2026-12-16' },
      { ...deemed, ...trip, departureOn: '2025-10-01' },
      { ...deemed, ...trip, renewalDecisionOn: '2026-11-09' },
    ]) {
      const result = reentry(input);
      expect(status(result, 'deemed-validity')).toBe('NOT_MET');
      expect(status(result, 'return-continuity')).toBe('NOT_MET');
    }
  });

  test.each([
    [false, '2024-04-01', '2024-04-07', 'NOT_MET'],
    [undefined, '2027-04-02', '2027-04-07', 'UNKNOWN'],
    [true, '2024-04-01', '2024-04-07', 'MET'],
  ] as const)(
    'deemed continuity depends on declaration %s for departure on %s',
    (declaredIntentAtDeparture, departureOn, returnOn, expected) => {
      const result = reentry({
        ...deemed,
        departureOn,
        returnOn,
        declaredIntentAtDeparture,
      });
      expect(status(result, 'deemed-eligibility')).toBe(expected);
      expect(status(result, 'return-continuity')).toBe(expected);
      expect(status(result, 'deemed-validity')).toBe('MET');
    },
  );

  test.each(['en', 'zh-CN'] as const)(
    'reports a deemed deadline only when the possible status limits agree (%s)',
    (locale) => {
      const trip = {
        ...deemed,
        departureOn: '2024-04-01',
        returnOn: '2025-10-01',
        specialPermanentResident: undefined,
        stayIndefinite: true,
        stayExpiresOn: undefined,
      };
      const pending = reentry(trip, { locale });
      for (const key of ['deemed-validity', 'return-continuity']) {
        const check = condition(pending, key);
        expect(check.status).toBe('UNKNOWN');
        expect(check.explanation).toContain(
          locale === 'en' ? 'deadline is unconfirmed' : '截止日待确认',
        );
        expect(check.explanation).toContain(
          locale === 'en'
            ? '1 year, or 2 years for special permanent residents'
            : '通常为 1 年，特別永住者为 2 年',
        );
        expect(check.explanation).not.toContain('2025-04-01');
      }
      for (const [specialPermanentResident, deadline, expected] of [
        [false, '2025-04-01', 'NOT_MET'],
        [true, '2026-04-01', 'MET'],
      ] as const) {
        const result = reentry(
          { ...trip, specialPermanentResident },
          { locale },
        );
        for (const key of ['deemed-validity', 'return-continuity']) {
          expect(status(result, key)).toBe(expected);
          expect(condition(result, key).explanation).toContain(deadline);
        }
      }
      const earlyExpiry = reentry(
        {
          ...trip,
          stayIndefinite: false,
          stayExpiresOn: '2024-09-01',
          timelyRenewalPending: false,
        },
        { locale },
      );
      for (const key of ['deemed-validity', 'return-continuity']) {
        expect(status(earlyExpiry, key)).toBe('NOT_MET');
        expect(condition(earlyExpiry, key).explanation).toContain('2024-09-01');
      }
    },
  );

  test('deemed term ends at the earlier date including a pending-renewal period', () => {
    expect(reentry(deemed).status).toBe('MET');
    expect(
      status(
        reentry({ ...deemed, originalStayMonths: 3 }),
        'deemed-eligibility',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        reentry({ ...deemed, formalPermitRequired: true }),
        'deemed-eligibility',
      ),
    ).toBe('NOT_MET');
    expect(
      status(reentry({ ...deemed, returnOn: '2027-10-03' }), 'deemed-validity'),
    ).toBe('NOT_MET');
    expect(
      status(
        reentry({
          ...deemed,
          stayExpiresOn: '2027-08-01',
          timelyRenewalPending: true,
          returnOn: '2027-10-01',
          renewalDecisionOn: '2027-10-01',
        }),
        'deemed-validity',
      ),
    ).toBe('MET');
    expect(
      status(
        reentry({
          ...deemed,
          stayExpiresOn: '2027-08-01',
          timelyRenewalPending: true,
          returnOn: '2027-10-02',
        }),
        'deemed-validity',
      ),
    ).toBe('NOT_MET');
    expect(
      status(
        reentry({
          ...deemed,
          specialPermanentResident: true,
          stayExpiresOn: undefined,
          returnOn: '2028-10-02',
        }),
        'deemed-validity',
      ),
    ).toBe('MET');
    expect(condition(reentry(deemed), 'travel-fee').fee).toEqual({
      currency: 'JPY',
      amount: 0,
    });
  });

  test('an ordinary permanent resident can use deemed re-entry without an original grant length', () => {
    const result = reentry({
      route: 'deemed',
      stayIndefinite: true,
      specialPermanentResident: false,
      lawfulStatus: true,
      passportValid: true,
      residentCardOrCertificate: true,
      formalPermitRequired: false,
      declaredIntentAtDeparture: true,
      permitVoided: false,
      departureOn: '2026-11-23',
      returnOn: '2027-01-04',
    });
    expect(status(result, 'deemed-eligibility')).toBe('MET');
    expect(status(result, 'return-continuity')).toBe('MET');
    expect(result.status).toBe('MET');
  });
  test('refugee travel has separate fee, endorsement and consular branches', () => {
    const refugee = {
      route: 'refugee-travel-document',
      refugeeRecognition: true,
      hasJapaneseTravelDocument: true,
      permitVoided: false,
      departureOn: '2026-07-04',
      returnOn: '2027-07-02',
      consularExtension: true,
      consularArea: 'china-mainland',
      extensionFeeOn: '2026-11-20',
      permit: {
        effectiveOn: '2026-07-02',
        expiresOn: '2027-07-02',
        entryDeadlineNotSpecified: true,
        extensionApproved: false,
      },
    } as const;
    const result = reentry(refugee, { applicationDate: '2026-07-01' });
    expect(result.status).toBe('MET');
    expect(status(result, 'refugee-document')).toBe('MET');
    expect(
      status(
        reentry({ ...refugee, refugeeRecognition: false }),
        'refugee-document',
      ),
    ).toBe('NOT_MET');
    expect(status(result, 'refugee-document-validity')).toBe('MET');
    expect(
      status(
        reentry({
          ...refugee,
          permit: { ...refugee.permit, expiresOn: '2027-07-01' },
        }),
        'refugee-document-validity',
      ),
    ).toBe('NOT_MET');
    expect(condition(result, 'travel-fee').fee?.amount).toBe(4_800);
    expect(
      condition(
        reentry(refugee, { applicationDate: '2024-06-10' }),
        'travel-fee',
      ).fee?.amount,
    ).toBe(5_000);
    expect(
      condition(
        reentry(refugee, { applicationDate: '2026-06-30' }),
        'travel-fee',
      ).fee?.amount,
    ).toBe(5_000);
    expect(condition(result, 'consular-extension-fee').fee).toEqual({
      currency: 'CNY',
      amount: 120,
    });
    expect(
      status(
        reentry({ ...refugee, consularArea: 'other' }),
        'consular-extension-fee',
      ),
    ).toBe('UNKNOWN');
  });

  test.each([
    ['2026-07-01', 145, 120],
    ['2027-03-31', 145, 120],
    // The next table applies from 1 April, whatever the date of the last check.
    ['2027-04-01', undefined, undefined],
  ] as const)(
    'SRC-462: an extension in mainland China on %s costs CNY %s, or %s for a refugee document',
    (extensionFeeOn, ordinaryFee, refugeeFee) => {
      const extension = {
        departureOn: '2026-06-01',
        returnOn: '2027-05-01',
        consularExtension: true,
        consularArea: 'china-mainland',
        extensionFeeOn,
      } as const;
      for (const [route, amount, range] of [
        ['ordinary', ordinaryFee, 'JPY 2900–3100'],
        ['refugee-travel-document', refugeeFee, 'JPY 2400–2600'],
      ] as const) {
        const fee = condition(
          reentry({ ...extension, route }, { simulationDate: '2027-04-10' }),
          'consular-extension-fee',
        );
        expect(fee.status).toBe(amount ? 'MET' : 'UNKNOWN');
        expect(fee.fee).toEqual(amount && { currency: 'CNY', amount });
        expect(fee.explanation.includes(range)).toBe(!amount);
      }
    },
  );

  test('a refugee document extension remains subject to a separate entry deadline', () => {
    const route = {
      route: 'refugee-travel-document',
      refugeeRecognition: true,
      hasJapaneseTravelDocument: true,
      permitVoided: false,
      departureOn: '2025-03-01',
      returnOn: '2025-04-02',
      permit: {
        effectiveOn: '2024-04-01',
        expiresOn: '2025-04-01',
        extensionApproved: true,
      },
    } as const;
    const missed = reentry({
      ...route,
      permit: { ...route.permit, entryDeadline: '2025-03-31' },
    });
    expect(status(missed, 'return-continuity')).toBe('NOT_MET');
    expect(condition(missed, 'return-continuity').explanation).toContain(
      '2025-03-31',
    );
    const confirmed = reentry({
      ...route,
      permit: {
        ...route.permit,
        extendedUntil: '2025-04-02',
        entryDeadlineNotSpecified: true,
      },
    });
    expect(confirmed.travelDate?.date).toBe('2025-04-02');
    expect(status(confirmed, 'return-continuity')).toBe('MET');
  });

  test.each([
    [undefined, 'UNKNOWN', 'UNKNOWN'],
    ['2026-10-08', 'MET', 'NOT_MET'],
    ['2026-10-12', 'MET', 'MET'],
  ] as const)(
    'a designated refugee entry deadline of %s gives document status %s and return status %s',
    (entryDeadline, documentStatus, returnStatus) => {
      const result = reentry({
        route: 'refugee-travel-document',
        refugeeRecognition: true,
        hasJapaneseTravelDocument: true,
        permitVoided: false,
        departureOn: '2026-10-01',
        returnOn: '2026-10-10',
        permit: {
          effectiveOn: '2025-10-15',
          expiresOn: '2026-10-15',
          extensionApproved: false,
          entryDeadlineNotSpecified: false,
          entryDeadline,
        },
      });
      expect(status(result, 'refugee-document-validity')).toBe(documentStatus);
      expect(status(result, 'return-continuity')).toBe(returnStatus);
      expect(result.travelDate?.date).toBe(entryDeadline);
      if (!entryDeadline) {
        for (const id of ['refugee-document-validity', 'return-continuity'])
          expect(condition(result, id).explanation).toContain('entry deadline');
      }
    },
  );

  test.each([
    ['2026-10-15', 'MET'],
    ['2027-10-15', 'UNKNOWN'],
    ['2027-10-16', 'NOT_MET'],
  ] as const)(
    'return on %s with unknown refugee document extended expiry gives %s',
    (returnOn, expected) => {
      const result = reentry({
        route: 'refugee-travel-document',
        refugeeRecognition: true,
        hasJapaneseTravelDocument: true,
        permitVoided: false,
        departureOn: '2026-10-01',
        returnOn,
        permit: {
          effectiveOn: '2025-10-15',
          expiresOn: '2026-10-15',
          entryDeadlineNotSpecified: true,
          extensionApproved: true,
        },
      });
      expect(status(result, 'return-continuity')).toBe(expected);
      expect(result.travelDate?.date).toBeUndefined();
      if (expected === 'NOT_MET')
        expect(condition(result, 'return-continuity').explanation).toContain(
          '2027-10-15',
        );
    },
  );
});

test('keeps all pilot time rows and output dates across the guideline switch', () => {
  const oldPaths: JpPrRequest[] = [
    general,
    { route: 'spouse', marriedLifeFrom: '2021-04-01' },
    { route: 'child' },
    { route: 'child-birth', bornOn: '2027-03-10' },
    { route: 'teijusha', statusStart: '2022-04-01' },
    { route: 'refugee', statusStart: '2022-04-01' },
    { route: 'hsp70', statusStart: '2024-04-01' },
    { route: 'hsp80', statusStart: '2026-04-01' },
  ];
  for (const simulationDate of ['2026-11-23', '2027-04-01']) {
    for (const route of oldPaths) {
      const time = evaluateJapan({
        ...base,
        simulationDate,
        pr: route,
        naturalisation: { route: 'general', dateOfBirth: base.dateOfBirth },
      }).pathways[0];
      const full = pr(route, prEvidence, { simulationDate });
      expect(full.timeStatus).toBe(time.status);
      expect(full.timeEarliestDate).toBe(time.earliestDate);
      expect(
        full.checks
          .slice(0, time.checks.length)
          .map((x) => [x.explanation, x.status]),
      ).toEqual(
        time.checks.map((x) => [
          x.text,
          x.met === undefined ? 'UNKNOWN' : x.met ? 'MET' : 'NOT_MET',
        ]),
      );
    }
  }
  const trips = [{ departed: '2026-08-01', returned: '2027-05-01' }];
  const pilot = evaluateJapan({
    ...base,
    pr: general,
    trips,
    naturalisation: { route: 'spouse', marriedOn: '2022-01-01' },
  }).pathways;
  const existing = pr(general, prEvidence, { trips });
  expect(existing.timeStatus).toBe(pilot[0].status);
  expect(existing.timeEarliestDate).toBe(pilot[0].earliestDate);
  expect(status(existing, 'filing-in-japan')).toBe('NOT_MET');
  const spouse = nat(
    { route: 'spouse', marriedOn: '2022-01-01' },
    natEvidence,
    { trips },
  );
  expect(spouse.timeStatus).toBe(pilot[1].status);
  expect(spouse.timeEarliestDate).toBe(pilot[1].earliestDate);
  expect(status(spouse, 'filing-in-japan')).toBe('NOT_MET');
});

test('multiple goals return stable bilingual pathway and condition IDs with sources', () => {
  const request: JpFullRequest = {
    ...base,
    permanentResidence: { routes: [general, { route: 'child' }] },
    naturalisation: {
      routes: [{ route: 'general' }, { route: 'article-9-special-merit' }],
    },
    reentry: [{ route: 'ordinary' }, { route: 'deemed' }],
  };
  const en = evaluateJapanFull(request);
  const zh = evaluateJapanFull({ ...request, locale: 'zh-CN' });
  expectSameFigures(zh, en);
  // With a permanent residence route the reform column's date applies.
  expect(zh.policyAsOf).toBe(japanRevocation2027_04.asOf);
  expect(zh.columns[0].pathways.map((p) => p.id)).toEqual(
    en.columns[0].pathways.map((p) => p.id),
  );
  for (const [i, path] of en.columns[0].pathways.entries()) {
    expect(path.status).toBe('UNKNOWN');
    const chinese = zh.columns[0].pathways[i];
    expect(chinese.title).not.toBe(path.title);
    expect(new Set(path.checks.map((c) => c.id)).size).toBe(path.checks.length);
    expect(chinese.checks.map((c) => c.id)).toEqual(
      path.checks.map((c) => c.id),
    );
    for (const [j, c] of path.checks.entries()) {
      expect(c.sources.length).toBeGreaterThan(0);
      expect(c.explanation).not.toBe(chinese.checks[j].explanation);
    }
  }
});

const covidTrip = {
  departed: '2022-04-30',
  returned: '2023-06-01',
  departure: 'permit',
  reentryPermit: false,
  newLandingOn: '2023-06-01',
  covidReentry: {
    forDepartureOn: '2022-04-30',
    forReturnOn: '2023-06-01',
    permitExpiredOn: '2023-04-30',
    visaAppliedOn: '2023-04-30',
    visaReturn: 'covid-valid-visa',
  },
} satisfies JpFullRequest['trips'][number];

describe('Japan COVID-era re-entry (PD-136)', () => {
  test.each(['permit', 'deemed'] as const)(
    'shares the inferred %s visa landing with a matching re-entry route',
    (departure) => {
      const trip = {
        ...covidTrip,
        departure,
        reentryPermit: departure === 'permit' ? false : undefined,
        specialPermanentResident: false,
      };
      const travelRoute = {
        route: departure === 'permit' ? 'ordinary' : 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
      } satisfies JpFullReentryRequest;
      const request: JpFullRequest = {
        ...base,
        permanentResidence: { routes: [general] },
        naturalisation: { routes: [{ route: 'general' }] },
        reentry: [travelRoute],
        trips: [trip],
      };
      const explicit = evaluateJapanFull(request);
      const inferred = evaluateJapanFull({
        ...request,
        trips: [{ ...trip, newLandingOn: undefined }],
      });
      expect(inferred).toEqual(explicit);
      const [permanentResidence, naturalisation, reentry] = inferred.columns[0].pathways;
      expect(status(permanentResidence, 'continuous-stay')).toBe('MET');
      expect(status(naturalisation, 'domicile-years')).toBe('NOT_MET');
      expect(status(reentry, 'return-continuity')).toBe('NOT_MET');
    },
  );

  test.each(['permit', 'deemed'] as const)(
    'counts a qualifying %s break for PR only, with a timely visa used after the deadline',
    (departure) => {
      const trip = { ...covidTrip, departure, specialPermanentResident: false };
      const request = { trips: [trip] };
      const result = pr(general, prEvidence, request);
      expect(status(result, 'continuous-stay')).toBe('MET');
      expect(status(result, 'qualifying-status-stay')).toBe('UNKNOWN');
      expect(status(result, 'single-absence')).toBe('UNKNOWN');
      expect(condition(result, 'continuous-stay').sources).toContainEqual({
        srcId: 'SRC-805',
        locator: expect.stringContaining('p1'),
        url: 'https://www.moj.go.jp/isa/content/930006016.pdf',
      });
      expect(result.summary).toContain(
        'the break counts as continuous residence',
      );
      expect(result.summary).toContain('reference form 2');

      const ordinary = {
        ...request,
        trips: [{ ...trip, covidReentry: undefined }],
      };
      const naturalisation = nat(undefined, undefined, request);
      expect(naturalisation).toEqual(nat(undefined, undefined, ordinary));
      expect(status(naturalisation, 'domicile-years')).toBe('NOT_MET');

      const reentryRoute = {
        route: departure === 'permit' ? 'ordinary' : 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
        newLandingOn: trip.newLandingOn,
      } satisfies JpFullReentryRequest;
      const travel = reentry(reentryRoute, request);
      expect(travel).toEqual(reentry(reentryRoute, ordinary));
      expect(status(travel, 'return-continuity')).toBe('NOT_MET');
    },
  );

  test.each([
    ['valid on return', '2023-07-01', ['reentryPermit'], 'UNKNOWN'],
    ['expired before return', '2023-04-30', [], 'NOT_MET'],
  ] as const)(
    'checks an ordinary permit record %s against the trip before inferring a visa landing',
    (_, expiresOn, fields, returned) => {
      const trip = { ...covidTrip, newLandingOn: undefined };
      const request: JpFullRequest = {
        ...base,
        permanentResidence: { routes: [general] },
        reentry: [{
          route: 'ordinary',
          departureOn: trip.departed,
          returnOn: trip.returned,
          stayIndefinite: true,
          visits: 'multiple',
          permitVoided: false,
          permit: { effectiveOn: '2022-04-01', expiresOn, extensionApproved: false },
        }],
        trips: [trip],
      };
      // The trip says the permit lapsed; only the route's record can contradict it.
      const itineraries = japanTripOccurrences(request);
      const conflicts = japanTripConflicts(
        request,
        itineraries.trips[0],
        itineraries.reentry,
      );
      expect(conflicts.map(({ field }) => field)).toEqual(fields);
      const travel = evaluateJapanFull(request).columns[0].pathways[1];
      expect(status(travel, 'return-continuity')).toBe(returned);
      expect(condition(travel, 'return-continuity').explanation.includes(
        'Check both records',
      )).toBe(fields.length > 0);
    },
  );

  test.each([
    ['inferred by the concession', covidTrip.covidReentry, undefined, 'MET'],
    ['entered without the concession', undefined, covidTrip.returned, 'UNKNOWN'],
  ] as const)(
    'shares a landing %s with a compared return only when entered',
    (_, covidReentry, shared, returned) => {
      const trip = { ...covidTrip, covidReentry };
      // The comparison moved the return before the permit expired.
      const compared = {
        route: 'ordinary',
        departureOn: trip.departed,
        returnOn: '2023-04-01',
        comparisonHistoryReturnOn: trip.returned,
        stayIndefinite: true,
        lawfulStatus: true,
        passportOrApprovedAlternative: true,
        residentCardOrCertificate: true,
        visits: 'multiple',
        permitVoided: false,
        permit: { effectiveOn: '2022-04-01', expiresOn: '2023-04-30', extensionApproved: false },
      } satisfies JpFullReentryRequest;
      const request: JpFullRequest = {
        ...base,
        naturalisation: { routes: [{ route: 'general' }] },
        reentry: [compared],
        trips: [trip],
      };
      expect(japanTripOccurrences(request).reentry[0].newLandingOn).toBe(shared);
      const travel = evaluateJapanFull(request).columns[0].pathways[1];
      expect(travel.id).toBe('jp.reentry.ordinary');
      expect(status(travel, 'return-continuity')).toBe(returned);
    },
  );

  test('reads the trip with its routes’ answers before keeping a landing from a compared return', () => {
    // Only the compared route records the special status. Its two-year term
    // covers the return, so the older concession answer no longer applies.
    const trip = {
      ...covidTrip,
      departure: 'deemed',
      reentryPermit: undefined,
    } satisfies JpFullRequest['trips'][number];
    const request: JpFullRequest = {
      ...base,
      naturalisation: { routes: [{ route: 'general' }] },
      reentry: [{
        route: 'deemed',
        departureOn: trip.departed,
        returnOn: '2023-04-01',
        comparisonHistoryReturnOn: trip.returned,
        specialPermanentResident: true,
        stayIndefinite: true,
        lawfulStatus: true,
        passportValid: true,
        residentCardOrCertificate: true,
        formalPermitRequired: false,
        declaredIntentAtDeparture: true,
        permitVoided: false,
      }],
      trips: [trip],
    };
    // The entered landing is shared as with any trip outside the concession.
    expect(japanTripOccurrences(request).reentry[0].newLandingOn).toBe(trip.returned);
    const travel = evaluateJapanFull(request).columns[0].pathways[1];
    expect(travel.id).toBe('jp.reentry.deemed');
    expect(status(travel, 'return-continuity')).toBe('UNKNOWN');
  });

  test.each(['permit', 'deemed'] as const)(
    'keeps the inferred %s landing off a comparison changed back to the actual return',
    (departure) => {
      const trip = {
        ...covidTrip,
        departure,
        reentryPermit: departure === 'permit' ? false : undefined,
        specialPermanentResident: false,
        newLandingOn: undefined,
      } satisfies JpFullRequest['trips'][number];
      // The assumed return is the same date as the actual return.
      const compared = {
        route: departure === 'permit' ? 'ordinary' : 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
        comparisonHistoryReturnOn: trip.returned,
      } satisfies JpFullReentryRequest;
      // Permanent residence infers the landing; without it, the landing is
      // written to the trip.
      const inferred = evaluateJapanFull({
        ...base,
        permanentResidence: { routes: [general] },
        reentry: [compared],
        trips: [trip],
      }).columns[0].pathways[1];
      const written: JpFullRequest = {
        ...base,
        naturalisation: { routes: [{ route: 'general' }] },
        reentry: [compared],
        trips: [{ ...trip, newLandingOn: trip.returned }],
      };
      expect(japanTripOccurrences(written).reentry[0].newLandingOn).toBeUndefined();
      const travel = evaluateJapanFull(written).columns[0].pathways[1];
      expect(travel).toEqual(inferred);
      // The permit itself had lapsed before the assumed return.
      expect(status(travel, 'return-continuity')).toBe('NOT_MET');
      expect(condition(travel, 'return-continuity').explanation).not.toContain(
        trip.returned,
      );
    },
  );

  test.each(['permit', 'deemed'] as const)(
    'keeps the actual %s landing for the trip when a compared return does not take it',
    (departure) => {
      // The landing entered on the trip is the day the concession infers. The
      // late visa application rules the PR concession out.
      const trip = {
        ...covidTrip,
        departure,
        reentryPermit: departure === 'permit' ? false : undefined,
        specialPermanentResident: false,
        covidReentry: { ...covidTrip.covidReentry, visaAppliedOn: '2023-05-01' },
      } satisfies JpFullRequest['trips'][number];
      const actual = {
        route: departure === 'permit' ? 'ordinary' : 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
      } satisfies JpFullReentryRequest;
      const compared = {
        ...actual,
        returnOn: '2023-04-01',
        comparisonHistoryReturnOn: trip.returned,
      } satisfies JpFullReentryRequest;
      const [residence, permanent] = [actual, compared].map((route) => {
        const request = { trips: [trip], reentry: [route] };
        return [nat(undefined, undefined, request), pr(undefined, undefined, request)];
      });
      expect(permanent).toEqual(residence);
      expect(status(residence[0], 'domicile-years')).toBe('NOT_MET');
      expect(status(residence[1], 'continuous-stay')).toBe('NOT_MET');
    },
  );

  test.each(['permit', 'deemed'] as const)(
    'keeps the trip’s %s landing off a comparison changed back to the return when departure is unconfirmed',
    (departure) => {
      const trip = {
        ...covidTrip,
        departure,
        reentryPermit: departure === 'permit' ? false : undefined,
        specialPermanentResident: false,
      } satisfies JpFullRequest['trips'][number];
      // The comparison used for the trip moved the return away and back.
      const compared = {
        route: departure === 'permit' ? 'ordinary' : 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
        comparisonHistoryReturnOn: trip.returned,
      } satisfies JpFullReentryRequest;
      // Neither the trip nor the comparison has a confirmed return.
      const travel = (landing?: string) => {
        const request: JpFullRequest = {
          ...base,
          naturalisation: { routes: [{ route: 'general' }] },
          reentry: [compared],
          trips: [{ ...trip, newLandingOn: landing }],
        };
        const itineraries = japanTripOccurrences(request, {
          route: compared,
          departed: false,
        });
        expect(itineraries.trips[0].occurrence.returned).toBe(false);
        return evaluateJapanFull(request, itineraries).columns[0].pathways[1];
      };
      // The landing the concession infers stays with the trip.
      expect(travel(trip.returned)).toEqual(travel());
    },
  );

  test.each<[string, Partial<NonNullable<JpFullRequest['trips'][number]['covidReentry']>> | undefined, string]>([
    ['no answer', undefined, 'UNKNOWN'],
    ['explicit negative', { visaReturn: 'not-both' }, 'NOT_MET'],
    [
      'only a permit expiry',
      { visaAppliedOn: undefined, visaReturn: undefined },
      'UNKNOWN',
    ],
    ['first possible expiry', { permitExpiredOn: '2020-01-01' }, 'MET'],
    [
      'expiry before the covered period',
      { permitExpiredOn: '2019-12-31' },
      'NOT_MET',
    ],
    [
      'expiry after the covered period',
      { permitExpiredOn: '2023-05-01' },
      'NOT_MET',
    ],
    ['late visa application', { visaAppliedOn: '2023-05-01' }, 'NOT_MET'],
    ['different departure date', { forDepartureOn: '2019-12-02' }, 'UNKNOWN'],
    ['different return date', { forReturnOn: '2023-06-02' }, 'UNKNOWN'],
  ])('distinguishes %s for the PR residence check', (_, answers, expected) => {
    const departed = '2019-12-01';
    const result = pr(general, prEvidence, {
      trips: [
        {
          ...covidTrip,
          departed,
          covidReentry: answers && {
            ...covidTrip.covidReentry,
            forDepartureOn: departed,
            ...answers,
          },
        },
      ],
    });
    expect(status(result, 'continuous-stay')).toBe(expected);
    if (answers?.visaReturn === 'not-both') {
      expect(result.summary).toContain('Certificate of Eligibility');
      expect(result.summary).toContain('The unbroken stay restarted');
    }
  });

  const shortReturn = {
    departed: '2020-03-01',
    returned: '2020-06-01',
    departure: 'deemed',
    specialPermanentResident: false,
  } satisfies JpFullRequest['trips'][number];
  const shortAnswers = {
    forDepartureOn: shortReturn.departed,
    forReturnOn: shortReturn.returned,
    permitExpiredOn: '2020-04-01',
    visaAppliedOn: '2020-05-01',
  } as const;

  test.each<[string, JpFullRequest['trips'][number], string, boolean]>([
    ['a short return with the group unanswered', shortReturn, 'MET', false],
    [
      'a short return with dates alone',
      { ...shortReturn, covidReentry: shortAnswers },
      'MET',
      false,
    ],
    [
      'a confirmed visa landing',
      {
        ...shortReturn,
        covidReentry: { ...shortAnswers, visaReturn: 'covid-valid-visa' },
      },
      'MET',
      true,
    ],
    [
      'a lapsed permit with the group unanswered',
      { ...covidTrip, covidReentry: undefined },
      'UNKNOWN',
      true,
    ],
  ])('cites SRC-805 for continuous residence only where the concession counts: %s', (_, trip, expected, cited) => {
    const result = pr(general, prEvidence, { trips: [trip] });
    const continuity = condition(result, 'continuous-stay');
    expect(continuity.status).toBe(expected);
    expect(result.timeEarliestDate).toBe(
      expected === 'MET' ? base.simulationDate : undefined,
    );
    expect(continuity.sources.some(({ srcId }) => srcId === 'SRC-805')).toBe(cited);
    expect((result.summary ?? '').includes('SRC-805')).toBe(cited);
  });

  test('preserves regular continuation after an approved extension and lapses outside the concession', () => {
    const extended = pr(general, prEvidence, {
      trips: [{ ...covidTrip, reentryPermit: true, newLandingOn: undefined }],
    });
    expect(status(extended, 'continuous-stay')).toBe('MET');
    expect(extended.summary).not.toContain('COVID');

    const tooLate = pr(general, prEvidence, {
      trips: [
        {
          departed: '2022-05-01',
          returned: '2023-06-01',
          departure: 'deemed',
          specialPermanentResident: false,
          stayExpiry: '2023-05-01',
          renewalPending: false,
        },
      ],
    });
    expect(status(tooLate, 'continuous-stay')).toBe('NOT_MET');
    expect(tooLate.summary).toContain(
      'The unbroken stay restarted on return on 2023-06-01.',
    );
    expect(tooLate.summary).not.toContain('COVID');
  });

  test('uses the qualifying break when counting residence after special permission', () => {
    const evidence = {
      ...prEvidence,
      specialPermission: { kind: 'stay', grantedOn: base.stayStart },
    } satisfies JpPrCommonEvidence;
    const accepted = pr(general, evidence, { trips: [covidTrip] });
    expect(status(accepted, 'special-permission')).toBe('MET');
    expect(condition(accepted, 'special-permission').sources).toEqual(
      expect.arrayContaining([expect.objectContaining({ srcId: 'SRC-805' })]),
    );
    const pending = pr(general, evidence, {
      trips: [{ ...covidTrip, covidReentry: undefined }],
    });
    expect(status(pending, 'special-permission')).toBe('UNKNOWN');
  });

  test('keeps a deemed expiry that conflicts with the declared dates unconfirmed', () => {
    const result = pr(general, prEvidence, {
      trips: [{
        ...covidTrip,
        departure: 'deemed',
        specialPermanentResident: false,
        stayExpiry: '2023-04-30',
        renewalPending: false,
        covidReentry: { ...covidTrip.covidReentry, permitExpiredOn: '2023-04-29' },
      }],
    });
    expect(status(result, 'continuous-stay')).toBe('UNKNOWN');
    expect(result.summary).toContain('conflicting records require confirmation');
  });

  test.each([
    ['2022-04-30', 'MET'],
    ['2022-05-01', 'UNKNOWN'],
    ['2023-04-29', 'UNKNOWN'],
    ['2023-04-30', 'MET'],
    ['2023-05-01', 'UNKNOWN'],
  ])('checks the specific deemed expiry %s when special status is unreported',
    (permitExpiredOn, expected) => {
      const departed = '2021-04-30';
      const result = pr(general, prEvidence, {
        trips: [{
          ...covidTrip,
          departed,
          departure: 'deemed',
          stayExpiry: '2023-04-30',
          renewalPending: false,
          covidReentry: {
            ...covidTrip.covidReentry,
            forDepartureOn: departed,
            permitExpiredOn,
          },
        }],
      });
      expect(status(result, 'continuous-stay')).toBe(expected);
    },
  );

  test.each([
    ['2017-04-30', false, 'MET'],
    ['2017-04-29', false, 'UNKNOWN'],
    ['2016-04-30', true, 'MET'],
    ['2016-04-29', true, 'UNKNOWN'],
    ['2016-04-30', undefined, 'UNKNOWN'],
    ['2015-04-30', undefined, 'UNKNOWN'],
  ] as const)('checks an ordinary permit expiring on 2023-04-30 after %s departure (special status: %s)',
    (departed, specialPermanentResident, expected) => {
      const result = pr(general, prEvidence, {
        stayStart: '2010-01-01',
        trips: [{
          ...covidTrip,
          departed,
          specialPermanentResident,
          covidReentry: { ...covidTrip.covidReentry, forDepartureOn: departed },
        }],
      });
      expect(status(result, 'continuous-stay')).toBe(expected);
      if (expected === 'MET') {
        expect(result.summary).toContain('the break counts as continuous residence');
      } else if (departed === '2016-04-30') {
        expect(result.summary).toContain('Confirm whether you were a special permanent resident at departure');
      } else {
        expect(result.summary).toContain('Check your departure date and the expiry shown on the permit');
        expect(condition(result, 'continuous-stay').sources.map(({ srcId }) => srcId)).toEqual(
          expect.arrayContaining(['SRC-805', 'SRC-110', 'SRC-442']),
        );
      }
    },
  );

  test.each([
    ['at the original stay expiry', '2020-01-15', false, undefined, 'MET'],
    ['past the original stay expiry', '2019-12-31', false, undefined, 'UNKNOWN'],
    ['on the pending renewal decision date', '2019-12-31', true, '2020-01-15', 'MET'],
    ['after the pending renewal decision', '2019-12-31', true, '2020-01-14', 'UNKNOWN'],
    ['after the statutory special period', '2019-10-31', true, '2020-01-20', 'UNKNOWN'],
    ['without a known renewal decision', '2019-12-31', true, undefined, 'UNKNOWN'],
    ['without a renewal answer', '2019-12-31', undefined, undefined, 'UNKNOWN'],
  ] as const)('checks ordinary permit expiry %s', (_, stayExpiry, renewalPending, renewalDecisionOn, expected) => {
    const departed = '2019-10-29';
    const result = pr(general, prEvidence, {
      trips: [{
        ...covidTrip,
        departed,
        stayExpiry,
        renewalPending,
        renewalDecisionOn,
        covidReentry: {
          ...covidTrip.covidReentry,
          forDepartureOn: departed,
          permitExpiredOn: '2020-01-15',
        },
      }],
    });
    expect(status(result, 'continuous-stay')).toBe(expected);
    const check = condition(result, 'continuous-stay');
    if (expected === 'UNKNOWN') {
      expect(check.sources).toEqual(expect.arrayContaining(['Q58', 'Q60', 'Q61'].map((locator) =>
        expect.objectContaining({ srcId: 'SRC-116', locator }),
      )));
      expect(result.summary).not.toContain('the break counts as continuous residence');
      expect(result.summary).toContain(
        renewalPending === undefined || (renewalPending && !renewalDecisionOn)
          ? 'Check whether a timely renewal or change was pending'
          : 'Check your departure date and the expiry shown on the permit',
      );
    }
  });

  test.each(['refugee', 'complementary-protection'] as const)(
    'applies the COVID break to residence after %s recognition under both guidelines',
    (protectionRecognition) => {
      const selected = { route: 'refugee', statusStart: '2019-05-01' } as const;
      const evidence = { ...prEvidence, protectionRecognition };
      const request = { stayStart: '2017-06-01', trips: [covidTrip] };
      for (const simulationDate of ['2024-05-01', '2027-06-01']) {
        const accepted = pr(selected, evidence, { ...request, simulationDate });
        expect(status(accepted, 'recognised-protection')).toBe('MET');
        expect(status(accepted, 'continuous-stay')).toBe('MET');
        expect(condition(accepted, 'continuous-stay').explanation).toContain('since 2019-05-01');
        expect(accepted.pendingDetails).not.toContain('PD-636');

        const interrupted = pr(selected, evidence, {
          ...request,
          simulationDate,
          trips: [{
            ...covidTrip,
            covidReentry: { ...covidTrip.covidReentry, visaReturn: 'not-both' },
          }],
        });
        expect(status(interrupted, 'recognised-protection')).toBe('MET');
        expect(status(interrupted, 'continuous-stay')).toBe('NOT_MET');
      }
      const beforeAnniversary = pr(selected, evidence, { ...request, simulationDate: '2024-04-30' });
      expect(status(beforeAnniversary, 'continuous-stay')).toBe('NOT_MET');
      const laterStay = pr(selected, evidence, { ...request, stayStart: '2020-06-01', simulationDate: '2024-05-01' });
      expect(status(laterStay, 'continuous-stay')).toBe('NOT_MET');
      expect(condition(laterStay, 'continuous-stay').explanation).toContain('since 2020-06-01');
      for (const [simulationDate, expected] of [['2024-04-30', 'NOT_MET'], ['2024-05-01', 'UNKNOWN']]) {
        const returnStart = pr(selected, evidence, { ...request, stayStart: covidTrip.returned, simulationDate });
        expect(status(returnStart, 'recognised-protection')).toBe('MET');
        expect(status(returnStart, 'continuous-stay')).toBe(expected);
        const explanation = condition(returnStart, 'continuous-stay').explanation;
        const hint = 'Enter the start of your unbroken stay in Japan before this break';
        if (expected === 'UNKNOWN') expect(explanation).toContain(hint);
        else expect(explanation).not.toContain(hint);
      }
    },
  );

  test.each(['teijusha', 'hsp70', 'hsp80', 'j-skip', 'child'] as const)(
    'separates residence and qualification periods across a COVID break on %s',
    (route) => {
      const selected: JpFullPrRoute = route === 'child' || route === 'j-skip'
        ? { route }
        : { route, statusStart: base.stayStart };
      const request = { trips: [{ ...covidTrip, reentryPermit: undefined }] };
      const early = pr(selected, prEvidence, { ...request, simulationDate: '2024-03-01' });
      expect(status(early, 'continuous-stay')).toBe(route === 'child' ? 'MET' : 'UNKNOWN');
      if (route !== 'child' && route !== 'j-skip')
        expect(condition(early, 'continuous-stay').explanation).toContain('PD-636');
      const late = pr(selected, prEvidence, { ...request, simulationDate: '2029-07-02' });
      expect(status(late, 'continuous-stay')).toBe('MET');
    },
  );

  test('leaves the earlier notice terms unconfirmed for historical filings', () => {
    const trip = {
      ...covidTrip,
      returned: '2022-09-01',
      newLandingOn: '2022-09-01',
      covidReentry: {
        ...covidTrip.covidReentry,
        forReturnOn: '2022-09-01',
        permitExpiredOn: '2022-05-30',
        visaAppliedOn: '2022-08-01',
      },
    };
    const request = { stayStart: '2010-01-01', trips: [trip] };
    expect(
      status(
        pr(general, prEvidence, { ...request, simulationDate: '2022-10-06' }),
        'continuous-stay',
      ),
    ).toBe('UNKNOWN');
    expect(
      status(
        pr(general, prEvidence, { ...request, simulationDate: '2022-10-07' }),
        'continuous-stay',
      ),
    ).toBe('MET');
  });
});
