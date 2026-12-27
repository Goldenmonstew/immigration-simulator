import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import type { ImmigrationEpisode, PersonTimeline } from '../src/types';
import { timeline } from './helpers';

// Task 285: a dependent child abroad on the simulation date, with a parent
// settled by the day of the return, applies on that day (contracts §23). Hong
// Kong BN(O) is in uk-bno-285.test.ts; under paragraph 298 (the 5-year family
// route) being in the UK is not a requirement here.

const TODAY = '2027-09-24';
const RETURN = '2027-10-05';
const B2 = {
  english: { cefrLevel: 'B2' },
  lifeInTheUk: { passed: true },
} as const;

describe.each([
  ['SKILLED_WORKER', { socCode: '2136', salary: 90000 }, 'CL-SW-CHILD'],
  ['GLOBAL_TALENT', { globalTalentEndorsement: 'PRIZE' }, 'CL-GT-DEPENDANT'],
  [
    'FAMILY_PARTNER_OR_PARENT',
    { familyPermission: 'PARTNER_TEN_YEAR' },
    'CL-FAMILY-CHILD',
  ],
] as [ImmigrationEpisode['route'], Partial<ImmigrationEpisode>, string][])(
  '%s',
  (route, main, id) => {
    const on = (
      simulationDate: string,
      child: Partial<PersonTimeline> = {},
      settledOn: string | undefined = '2027-06-01',
    ) =>
      evaluate({
        timeline: timeline({
          dateOfBirth: '2012-03-26',
          english: undefined,
          lifeInTheUk: undefined,
          absences: [{ from: '2027-09-20', to: RETURN }],
          episodes: [
            {
              route,
              role: 'DEPENDANT',
              dependantOf: 'PARENT',
              validFrom: '2027-02-10',
              validTo: '2031-09-08',
            },
          ],
          ...child,
        }),
        // Their own route is complete years later.
        principal: timeline({
          ...B2,
          dateOfBirth: '1985-01-01',
          ...(settledOn !== 'never' && { settled: { date: settledOn, route } }),
          episodes: [
            {
              route,
              role: 'MAIN',
              validFrom: '2025-06-01',
              validTo: '2029-12-28',
              ...main,
            },
          ],
        }),
        simulationDate,
        locale: 'zh-CN',
      }).byRuleSet['current-law-2026-11']!;

    test('a child under 18 applies on the day of the return', () => {
      for (const settledOn of ['2027-06-01', '2027-09-30', RETURN]) {
        const law = on(TODAY, {}, settledOn);
        expect(law).toMatchObject({
          outcome: 'LIKELY_NOT_ELIGIBLE',
          earliestDate: RETURN,
        });
        expect(law.decidedBy).toContain(id);
        expect(on(RETURN, {}, settledOn)).toMatchObject({
          outcome: 'LIKELY_ELIGIBLE',
          earliestDate: RETURN,
        });
      }
    });

    test('a parent not settled by then: the earlier rule', () => {
      const [later, never] = ['2027-10-06', 'never'].map((settledOn) =>
        on(TODAY, {}, settledOn),
      );
      expect(later.earliestDate! > RETURN).toBe(true);
      expect(later).toEqual(never);
    });

    test('18 by then, English and Life in the UK are needed', () => {
      const adult = (answers: Partial<PersonTimeline>) =>
        on(TODAY, { dateOfBirth: '2009-10-05', ...answers });
      expect(adult(B2).earliestDate).toBe(RETURN);
      // Not filled in, or short of it: that day, with what is still needed.
      for (const [answers, text] of [
        [{}, '未填写英语水平'],
        [{ ...B2, english: { cefrLevel: 'B1' } }, '英语 B1，低于定居要求的 B2'],
      ] as [Partial<PersonTimeline>, string][]) {
        const law = adult(answers);
        expect(law.earliestDate).toBe(RETURN);
        expect(law.decidedBy).toContain(id);
        expect(law.assumptions.join()).toContain(
          `预计申请日 ${RETURN} 仍待满足或确认：${text}`,
        );
      }
      // Born a day later, they are still exempt on the return.
      const minor = on(TODAY, { dateOfBirth: '2009-10-06' });
      expect(minor.earliestDate).toBe(RETURN);
      expect(minor.assumptions.join()).not.toContain('仍待满足或确认');
    });
  },
);
