import { expect } from 'vitest';
import { addDays, addYears } from '../src/dates';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SimulationRequest,
} from '../src/types';
import { timeline } from './helpers';

// People and families under the current UK rules, shared by the tests of
// tasks 288 and 293.

export const LAW = 'current-law-2026-11';
export const engineer = { socCode: '2136', salary: 60000 };
export const prize = { globalTalentEndorsement: 'PRIZE' } as const;
export const tenYears = { familyPermission: 'PARTNER_TEN_YEAR' } as const;
export const partnerOf = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
export const childOf = { role: 'DEPENDANT', dependantOf: 'PARENT' } as const;

export const ep = (
  route: ImmigrationEpisode['route'],
  validFrom: string,
  validTo: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route,
  role: 'MAIN',
  validFrom,
  validTo,
  ...extra,
});

export const person = (
  episodes: ImmigrationEpisode[],
  extra: Partial<PersonTimeline> = {},
) => timeline({ episodes, ...extra });

export type Family = Pick<
  SimulationRequest,
  'timeline' | 'principal' | 'locale'
>;

export function assess(simulationDate: string, family: Family) {
  const result = evaluate({ ...family, simulationDate });
  const law = result.byRuleSet[LAW]!;
  return {
    ...law,
    principalSettles: result.principalSettles,
    rule: (id: string) => law.rules.find((r) => r.id === id),
  };
}

/**
 * The same people on a later day, as a comparison takes them (§24). `answers`:
 * whether a settlement application has been refused, unless left open.
 */
export function onDay(
  date: string,
  asked: string,
  { timeline, principal }: Family,
  answers: { refused?: boolean } = { refused: false },
) {
  const renewed = (person: PersonTimeline): PersonTimeline => {
    const last = person.episodes.at(-1)!;
    return {
      ...person,
      episodes: [
        ...person.episodes.slice(0, -1),
        last.validTo < date
          ? { ...last, validTo: addYears(date, 20), recordedTo: last.validTo }
          : last,
      ],
      skilledWorkerFiveYear: { date, ...answers },
    };
  };
  const settles = assess(asked, { timeline, principal }).principalSettles;
  return assess(date, {
    timeline: renewed(timeline),
    ...(principal && {
      principal: {
        ...renewed(principal),
        ...(settles && { takenAsSettledOn: settles }),
      },
    }),
  });
}

/** Open on the projected date and not on the day before. */
export function expectHolds(asked: string, family: Family) {
  const date = assess(asked, family).earliestDate!;
  expect(date > asked).toBe(true);
  expect(onDay(date, asked, family).outcome).toBe('LIKELY_ELIGIBLE');
  expect(onDay(addDays(date, -1), asked, family).outcome).not.toBe(
    'LIKELY_ELIGIBLE',
  );
}

export const b1 = { english: { cefrLevel: 'B1' } } as const;
export const a2 = { english: { cefrLevel: 'A2' } } as const;
// Before and after the level rises to B2 (applications from 2027-03-26).
export const [december, june] = ['2026-12-27', '2027-06-01'];
