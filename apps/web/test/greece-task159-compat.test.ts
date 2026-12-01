import { evaluateGreeceFull } from '@uk-immigration/engine';
import { afterEach, expect, test, vi } from 'vitest';
import type { GreeceDraft } from '../lib/greece-draft';
import { greeceModule as gr } from '../lib/greece-module';
import { linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import baseline from './fixtures/greece-task159-main.json';

afterEach(() => vi.unstubAllGlobals());

function statuses(result: ReturnType<typeof evaluateGreeceFull>) {
  return Object.fromEntries(
    result.columns[0].pathways.map(({ id, checks }) => [
      id,
      Object.fromEntries(checks.map(({ id, status }) => [id, status])),
    ]),
  );
}

type ExpectedChanges = Partial<
  Record<'GV-10' | 'GV-11' | 'GV-12' | 'C-05' | 'GV-06', string>
>;

function expected(
  mainChecks: Partial<Record<string, string>>,
  changes?: ExpectedChanges,
) {
  return Object.fromEntries(
    Object.entries(mainChecks).map(([path, checks]) => [
      path,
      {
        ...Object.fromEntries(
          checks!.split(' ').map((check) => check.split('=')),
        ),
        ...(path === 'GR-GOLDEN-VISA' && changes),
      },
    ]),
  );
}

// The fixture holds results, stored drafts and encoded fragments produced by
// origin/main. Changes enumerate the intentional Β.5 exceptions per sample.
test.each(baseline.cases)(
  'task 159 keeps every old Greek check status for $name',
  ({ draft, link, checks, changes, engineChecks, engineChanges }) => {
    const { completed, step, version, ...input } = draft as GreeceDraft;
    expect({ completed, step, version }).toEqual({
      completed: true,
      step: 5,
      version: 1,
    });
    expect(statuses(evaluateGreeceFull({ ...input, locale: 'en' }))).toEqual(
      expected(engineChecks ?? checks, engineChanges ?? changes),
    );

    const webChecks = expected(checks, changes);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'gr-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(gr).draft;
    expect(saved).toEqual(draft);
    expect(statuses(gr.run(saved!, 'en'))).toEqual(webChecks);
    for (const fragment of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(gr, fragment + link)?.draft;
      expect(shared?.completed).toBe(true);
      expect(statuses(gr.run(shared!, 'en'))).toEqual(webChecks);
    }
  },
);
