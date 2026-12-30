import { expect, test, vi } from 'vitest';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft } from '../lib/share';
import {
  draftStorage,
  loadScenario,
  readScenarios,
  saveScenario,
} from '../lib/storage';

type Stored = Record<string, unknown>;

const envelope = (
  country: CountryModule<CountryDraft, unknown>,
  draft: unknown,
) =>
  Buffer.from(
    JSON.stringify({ country: country.id, v: country.version, draft }),
    'utf8',
  ).toString('base64url');

/**
 * Local drafts, saved scenarios and share links pass the same country checks
 * before an assessment (task 129). `valid` is a finished questionnaire;
 * each `invalid` case edits its stored (share) form into malformed input.
 */
export function storedReadbackCases<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  valid: () => D,
  invalid: Record<string, (stored: Stored) => void>,
) {
  const module = country as unknown as CountryModule<CountryDraft, unknown>;
  const draftKey = `${country.id}-immigration-draft-v${country.version}`;
  const scenariosKey = `${country.id}-immigration-scenarios-v${country.version}`;
  const stub = () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    return storage;
  };
  const stored = (draft: D) =>
    JSON.parse(
      JSON.stringify(country.storedAnswers?.encode(draft) ?? draft),
    ) as Stored;

  test(`${country.id}: a valid local draft, saved scenario and share link give the same result`, () => {
    stub();
    const draft = valid();
    const expected = readPageResult(country, 'en', draft).result;
    expect(expected).toBeDefined();
    draftStorage(country, draft);
    expect(readPageResult(country, 'en').result).toEqual(expected);
    const shared = decodeDraft(country, encodeDraft(country, draft));
    expect(shared).toEqual(country.activeAnswers?.(draft) ?? draft);
    expect(
      readPageResult(country, 'en', encodeDraft(country, draft)).result,
    ).toEqual(expected);
    saveScenario(country, 'Valid', draft);
    const [scenario] = readScenarios(country).scenarios;
    expect(scenario.invalid).toBeUndefined();
    expect(
      readPageResult(country, 'en', scenario.draft, 'preview').result,
    ).toEqual(expected);
    expect(loadScenario(country, scenario)?.completed).toBe(true);
  });

  test(`${country.id}: an unfinished share link is not assessed`, () => {
    const storage = stub();
    const run = vi.spyOn(country, 'run');
    const draft = stored(valid());
    const page = readPageResult(
      country,
      'en',
      envelope(module, { ...draft, completed: false }),
    );
    // Nor does it ask to go back to a questionnaire that is not loaded.
    expect(page).toEqual({});
    expect(run).not.toHaveBeenCalled();
    expect(storage.has(draftKey)).toBe(false);
    run.mockRestore();
  });

  const cases: Record<string, (stored: Stored) => void> = {
    'completed is the string "false"': (draft) => {
      draft.completed = 'false';
    },
    'completed is missing': (draft) => {
      delete draft.completed;
    },
    ...invalid,
  };
  test.each(Object.entries(cases))(
    `${country.id}: a stored draft where %s is neither assessed nor discarded`,
    (_, edit) => {
      const storage = stub();
      const draft = stored(valid());
      edit(draft);
      const json = JSON.stringify(draft);
      const run = vi.spyOn(country, 'run');
      storage.set(draftKey, json);
      expect(draftStorage(country).draft).toBeUndefined();
      expect(readPageResult(country, 'en')).toEqual({});
      expect(storage.get(draftKey)).toBe(json);

      const saved = [{ id: 'bad', name: 'Bad', savedAt: '2026-11-29', draft }];
      storage.set(scenariosKey, JSON.stringify(saved));
      const { scenarios, available } = readScenarios(country);
      expect(available).toBe(true);
      expect(scenarios).toHaveLength(1);
      expect(scenarios[0].invalid).toBe(true);
      expect(loadScenario(country, scenarios[0])).toBeUndefined();
      expect(storage.get(draftKey)).toBe(json);
      expect(JSON.parse(storage.get(scenariosKey)!)).toEqual(saved);

      expect(readPageResult(country, 'en', envelope(module, draft))).toEqual(
        {},
      );
      expect(run).not.toHaveBeenCalled();
      run.mockRestore();
    },
  );
}
