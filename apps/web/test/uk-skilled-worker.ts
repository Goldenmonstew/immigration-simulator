import type { CefrLevel } from '@uk-immigration/engine';
import { createDraft, type Draft } from '../lib/questionnaire';

/** Five years as a Skilled Worker on 2028-06-01, with this English. */
export function skilledWorkerWith(cefrLevel?: CefrLevel): Draft {
  const draft = createDraft();
  return {
    ...draft,
    completed: true,
    simulationDate: '2026-12-29',
    screening: { criminality: 'no', breach: 'no', debt: 'no' },
    timeline: {
      ...draft.timeline,
      dateOfBirth: '1990-01-01',
      nationality: 'CHN',
      english: cefrLevel && { cefrLevel },
      lifeInTheUk: { passed: true },
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2023-06-01',
          validTo: '2028-05-31',
          socCode: '2134',
          salary: 60_000,
        },
      ],
    },
  };
}

/** Their partner, who came with them and has the English themselves. */
export function partnerOfWorkerWith(cefrLevel?: CefrLevel): Draft {
  const worker = skilledWorkerWith(cefrLevel);
  const relationships = [
    { type: 'PARTNER', otherPartyStatus: 'OTHER' } as const,
  ];
  return {
    ...worker,
    timeline: {
      ...worker.timeline,
      english: { cefrLevel: 'B2' },
      relationships,
      episodes: worker.timeline.episodes.map(
        ({ route, validFrom, validTo }) => ({
          route,
          validFrom,
          validTo,
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
        }),
      ),
    },
    principal: { ...worker.timeline, relationships },
    principalScreening: worker.screening,
    principalCompleted: true,
  };
}
