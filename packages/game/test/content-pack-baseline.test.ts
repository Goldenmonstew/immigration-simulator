import { expect, test } from 'vitest';
import { activities, doActivity, enter, newGame, progress } from '../src';
import { completeQuarter } from './helpers';

function play(characterId: string, seed: number) {
  let state = newGame(characterId, seed, 'en');
  const quarters: string[][] = [];
  const rules: string[] = [];
  let statuses: Record<string, string> = {};
  for (let i = 0; !state.ending && i < 40; i++) {
    if (!state.pendingEvent && i > 0) {
      const atVisa = enter(
        { ...state, day: { ...state.day, minute: 600 } },
        'visa',
      );
      const renewal = activities(atVisa, 'visa').find(
        (action) =>
          action.id ===
          (characterId === 'graduate' ? 'graduate-switch' : 'extend'),
      );
      if (renewal) state = doActivity(atVisa, renewal.id);
    }
    state = completeQuarter(state);
    quarters.push(
      Object.entries(progress(state)).map(
        ([ruleSet, { outcome, earliestDate, percent }]) =>
          [state.date, ruleSet, outcome, earliestDate, `${percent}%`]
            .filter(Boolean)
            .join(' '),
      ),
    );
    // A rule is listed when its status changes, and all in the first quarter.
    const previous = statuses;
    statuses = Object.fromEntries(
      Object.values(state.result.byRuleSet).flatMap((assessment) =>
        assessment.rules.map(({ id, status }) => [id, status]),
      ),
    );
    for (const [id, status] of Object.entries(statuses))
      if (status !== previous[id]) rules.push(`${state.date} ${id} ${status}`);
    state = JSON.parse(JSON.stringify(state));
  }
  const events = state.log
    .filter((entry) => entry.kind === 'event')
    .map(
      ({ year, quarter, id, choiceId }) =>
        `${year}/${quarter} ${id}: ${choiceId}`,
    );
  return {
    quarterCount: quarters.length,
    assessments: quarters.flat(),
    rules,
    eventCount: events.length,
    events,
    ending: state.ending,
    stats: state.stats,
  };
}

test.each([
  ['skilled-worker', 8101],
  ['hong-kong-bno', 8102],
  ['family-partner', 8103],
  ['graduate', 8104],
] as const)(
  '%s matches the pre-pack quarterly results, event sequence and ending',
  (id, seed) => {
    expect(
      play(id, seed),
      'UK quarterly game results, event sequence or ending baseline changed. Review the difference and run pnpm baselines:update.',
    ).toMatchSnapshot();
  },
);
