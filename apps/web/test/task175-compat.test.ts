import * as game from '@uk-immigration/game/us';
import { afterEach, expect, test, vi } from 'vitest';
import type {
  CountryCheck,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import { usShell } from '../app/united-states/game/shell';
import type { Draft } from '../lib/questionnaire';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import {
  decodeUnitedStatesDraft,
  unitedStatesRequest,
  type UsDraft,
} from '../lib/united-states-draft';
import { unitedStatesModule as us } from '../lib/united-states-module';
import { assessment, expectBaseline, mergeEqual } from './baseline';
import ukInputs from './fixtures/uk-task175-inputs.json';
import usInputs from './fixtures/us-task175-inputs.json';

afterEach(() => vi.unstubAllGlobals());

function loadStorage(key: string, value: unknown) {
  vi.stubGlobal('localStorage', {
    getItem: (item: string) => (item === key ? JSON.stringify(value) : null),
    setItem: vi.fn(),
  });
}

const hr1Check = (id: string) => id === 'US-C44-HR1';
const studentCheck = (id: string) => id.startsWith('UK-STUDENT-FUNDS-');
function findChecks(result: CountryResult, matches: (id: string) => boolean) {
  return result.columns.flatMap(({ pathways }) =>
    pathways.flatMap(({ checks }) => checks.filter(({ id }) => matches(id))),
  );
}

test.each(usInputs.usCases)(
  'baseline us / task 175 assessment and legacy parole / $name',
  ({ locale, raw, link }) => {
    loadStorage('us-immigration-draft-v1', raw);
    const isParole = raw.fees.hr1 === 'parole';
    const drafts = {
      raw: raw as UsDraft,
      stored: draftStorage(us).draft,
      shared: linkedResultDraft(us, '#s=' + link)?.draft,
      legacy: linkedResultDraft(us, '#draft=' + link)?.draft,
    };
    const assessedByEntry = Object.entries(drafts).map(([entry, draft]) => {
      expect(draft?.completed).toBe(true);
      const assessed = us.run(draft!, locale as Locale);
      expect(
        unitedStatesRequest(draft!, locale as Locale).fees
          ?.paroleAdjustmentReturn,
      ).toBeUndefined();
      if (isParole) {
        expect(findChecks(assessed, hr1Check)).toMatchObject([
          {
            status: 'UNKNOWN',
            explanation: expect.stringMatching(
              locale === 'en'
                ? /grant date being assessed.*lawful applicant/
                : /本次获准假释的日期重新确认.*合法提出调整身份申请/,
            ),
          },
        ]);
      }
      const reshared = decodeDraft(us, encodeDraft(us, draft!), true);
      expect(reshared?.fees).not.toHaveProperty('pendingI485AdvanceParole');
      return [entry, assessment(assessed)];
    });
    expectBaseline(mergeEqual(Object.fromEntries(assessedByEntry)));
  },
);

test.each([
  ['paroleAdjustmentReturn', 'yes'],
  ['paroleAdjustmentReturn', ''],
  ['paroleGrantedOn', '2026-04-31'],
  ['paroleAdjustmentReturnOn', '2026-13-01'],
])(
  'task 175 rejects malformed US parole input %s = %j at the draft boundary',
  (field, answer) => {
    const draft = usInputs.usCases.find(
      ({ raw }) => raw.fees.hr1 === 'parole',
    )!.raw;
    const malformed = {
      ...draft,
      fees: { ...draft.fees, [field]: answer },
    };
    expect(decodeUnitedStatesDraft(malformed, true)).toBeUndefined();
    expect(
      decodeUnitedStatesDraft({ ...malformed, completed: false }),
    ).toBeUndefined();
  },
);

test.each([true, false])(
  'task 175 requires a new confirmation for a pre-review parole answer of %s',
  (answer) => {
    const old = usInputs.usCases.find(
      ({ raw }) => raw.fees.hr1 === 'parole',
    )!.raw;
    const raw = {
      ...old,
      fees: {
        ...old.fees,
        paroleGrantedOn: '2026-10-15',
        returnedOnAdvanceParoleWithPendingI485: answer,
      },
    };
    loadStorage('us-immigration-draft-v1', raw);
    const local = draftStorage(us).draft!;
    const shared = decodeDraft(us, encodeDraft(us, local), true)!;
    const fragment = Buffer.from(
      JSON.stringify({ country: 'us', v: 1, draft: raw }),
    ).toString('base64url');
    const oldLink = linkedResultDraft(us, '#s=' + fragment)?.draft;
    expect(oldLink?.completed).toBe(true);
    for (const value of [local, shared, oldLink!]) {
      expect(findChecks(us.run(value, 'en'), hr1Check)[0].status).toBe(
        'UNKNOWN',
      );
      expect(
        unitedStatesRequest(value, 'en').fees?.paroleAdjustmentReturn,
      ).toBeUndefined();
    }
    expect(shared.fees).not.toHaveProperty(
      'returnedOnAdvanceParoleWithPendingI485',
    );
  },
);

test.each(ukInputs.ukCases)(
  'baseline uk / task 175 assessment and student funds / $name',
  ({ locale, raw, link }) => {
    loadStorage('uk-immigration-draft-v1', raw);
    const count = raw.timeline.episodes.filter(
      ({ route, role }) => route === 'STUDENT' && role === 'MAIN',
    ).length;
    const drafts = {
      raw: raw as Draft,
      stored: draftStorage(uk).draft,
      shared: linkedResultDraft(uk, '#s=' + link)?.draft,
      legacy: linkedResultDraft(uk, '#draft=' + link)?.draft,
    };
    const assessedByEntry = Object.entries(drafts).map(([entry, draft]) => {
      expect(draft?.completed).toBe(true);
      const assessed = uk.run(draft!, locale as Locale);
      const evidence = findChecks(assessed, studentCheck);
      expect(evidence).toHaveLength(count);
      for (const check of evidence)
        expect(check).toMatchObject<Partial<CountryCheck>>({
          kind: 'information',
          status: 'UNKNOWN',
          explanation: expect.stringMatching(
            locale === 'en' ? /filing date/ : /递交日/,
          ),
        });
      return [entry, assessment(assessed)];
    });
    expectBaseline(mergeEqual(Object.fromEntries(assessedByEntry)));
  },
);

test('baseline us / task 175 game save and ending link', async () => {
  const old = usInputs.game;
  await game.loadCharacter('spouse');
  loadStorage(old.saveKey, old.save);
  // Reading a save back recomputes only its assessment.
  const { result, ...state } = usShell.previewGameSave('spouse').state!;
  expect(old.save).toMatchObject(state);
  expect(state.ending).toBe('overstayed');
  const linked = linkedResultDraft(us, '#s=' + old.link)?.draft;
  expect(linked).toEqual(old.draft);
  expectBaseline(
    mergeEqual({
      save: assessment(result),
      result: assessment(us.run(linked!, 'en')),
    }),
  );
});
