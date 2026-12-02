import { createHash } from 'node:crypto';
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
import ukMain from './fixtures/uk-task175-origin-main.json';
import usMain from './fixtures/us-task175-origin-main.json';

afterEach(() => vi.unstubAllGlobals());

function loadStorage(key: string, value: unknown) {
  vi.stubGlobal('localStorage', {
    getItem: (item: string) => (item === key ? JSON.stringify(value) : null),
    setItem: vi.fn(),
  });
}

const hash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('base64url');

function expectMain(
  { columns, ...rest }: CountryResult,
  main: (typeof usMain.usCases)[number]['result'],
  omitted: (id: string) => boolean = () => false,
) {
  expect(hash(rest)).toBe(main.result);
  expect(columns).toHaveLength(main.columns.length);
  columns.forEach(({ pathways, ...rest }, index) => {
    const column = main.columns[index];
    expect(hash(rest)).toBe(column.header);
    expect(pathways).toHaveLength(column.pathways.length);
    pathways.forEach(({ checks, ...rest }, index) => {
      const path = column.pathways[index];
      expect(rest.id).toBe(path.id);
      expect(hash(rest)).toBe(path.summary);
      const comparable = checks.filter(({ id }) => !omitted(id));
      const expected = path.checks.filter(([id]) => !omitted(id));
      expect(comparable.map(({ id }) => id)).toEqual(
        expected.map(([id]) => id),
      );
      comparable.forEach(({ id, ...content }, index) =>
        expect(hash(content), `${path.id}: ${id}`).toBe(expected[index][1]),
      );
    });
  });
}

const hr1Check = (id: string) => id === 'US-C44-HR1';
const studentCheck = (id: string) => id.startsWith('UK-STUDENT-FUNDS-');
function findChecks(result: CountryResult, matches: (id: string) => boolean) {
  return result.columns.flatMap(({ pathways }) =>
    pathways.flatMap(({ checks }) => checks.filter(({ id }) => matches(id))),
  );
}

test.each(usMain.usCases)(
  'task 175 preserves US origin/main checks and reconfirms legacy parole: $name',
  ({ locale, raw, link, result }) => {
    loadStorage('us-immigration-draft-v1', raw);
    const isParole = raw.fees.hr1 === 'parole';
    for (const draft of [
      raw as UsDraft,
      draftStorage(us).draft,
      linkedResultDraft(us, '#s=' + link)?.draft,
      linkedResultDraft(us, '#draft=' + link)?.draft,
    ]) {
      expect(draft?.completed).toBe(true);
      const assessed = us.run(draft!, locale as Locale);
      expectMain(assessed, result, isParole ? hr1Check : undefined);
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
    }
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
    const draft = usMain.usCases.find(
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
    const old = usMain.usCases.find(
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

test.each(ukMain.ukCases)(
  'task 175 preserves UK settlement checks from origin/main: $name',
  ({ locale, raw, link, result }) => {
    loadStorage('uk-immigration-draft-v1', raw);
    const count = raw.timeline.episodes.filter(
      ({ route, role }) => route === 'STUDENT' && role === 'MAIN',
    ).length;
    for (const draft of [
      raw as Draft,
      draftStorage(uk).draft,
      linkedResultDraft(uk, '#s=' + link)?.draft,
      linkedResultDraft(uk, '#draft=' + link)?.draft,
    ]) {
      expect(draft?.completed).toBe(true);
      const assessed = uk.run(draft!, locale as Locale);
      expectMain(assessed, result, studentCheck);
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
    }
  },
);

test('task 175 opens the US game save and ending link generated on origin/main', async () => {
  const old = usMain.game;
  await game.loadCharacter('spouse');
  loadStorage(old.saveKey, old.save);
  const state = usShell.previewGameSave('spouse').state;
  expect(state?.ending).toBe('overstayed');
  expect(state?.timeline).toEqual(old.save.timeline);
  const linked = linkedResultDraft(us, '#s=' + old.link)?.draft;
  expect(linked).toEqual(old.draft);
  expectMain(us.run(linked!, 'en'), old.result);
});
