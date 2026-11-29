import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { esCountry, esShell } from '../app/spain/game/shell';
import { grCountry, grShell } from '../app/greece/game/shell';
import { ptCountry, ptShell } from '../app/portugal/game/shell';
import type { GameCountry, GameKinds, State } from '../app/game-shell/types';

type Shell = {
  gameStorage(id: string, state: never): unknown;
  previewGameSave(id: string): { state?: State<GameKinds> };
};
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const c of [esCountry, ptCountry, grCountry])
    for (const { id } of c.game.characters) await c.game.loadCharacter(id);
});

/**
 * Saves written before task 133 with a letter in the mailbox that the new
 * season or day limits would no longer send (review133-1 problem 1): the
 * spring tax letters (Spain, Portugal) and the Christmas bonus letter read on
 * a winter weekend (Greece). Built from main's event definitions.
 */
const saves = [
  {
    country: esCountry,
    shell: esShell,
    character: 'cook',
    seed: 20,
    day: { index: 1, kind: 'weekend', date: '2026-03-14' },
    date: '2026-03-01',
    quarter: 2,
    letter: 'es-renta',
  },
  {
    country: ptCountry,
    shell: ptShell,
    character: 'worker',
    seed: 16,
    day: { index: 2, kind: 'special', date: '2026-04-25', festival: 'cravos' },
    date: '2026-03-01',
    quarter: 2,
    letter: 'pt-tax-season',
  },
  {
    country: grCountry,
    shell: grShell,
    character: 'bluecard',
    seed: 14,
    day: { index: 1, kind: 'weekend', date: '2026-12-19' },
    date: '2026-12-01',
    quarter: 1,
    letter: 'gr-fourteen-pay',
  },
] as const;

test.each(saves.map((save) => [save.letter, save] as const))(
  'an old save’s %s letter in the mailbox still opens and resolves',
  (_, save) => {
    const c = save.country as unknown as GameCountry<GameKinds>;
    const shell = save.shell as unknown as Shell;
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const fresh = c.game.newGame(save.character, save.seed, 'zh-CN');
    const old: State<GameKinds> = {
      ...fresh,
      date: save.date,
      quarter: save.quarter as State<GameKinds>['quarter'],
      dayNumber: save.day.index,
      pendingEvent: undefined,
      eventQueue: [],
      firedEvents: [fresh.pendingEvent!],
      day: {
        ...fresh.day,
        ...save.day,
        minute: 480,
        deliveries: [{ eventId: save.letter, channel: 'letter' }],
      } as State<GameKinds>['day'],
    };
    shell.gameStorage(save.character, old as never);
    const loaded = shell.previewGameSave(save.character).state!;
    expect(loaded).toBeDefined();
    expect(c.game.mailbox(loaded)).toEqual([save.letter]);
    const opened = c.game.readMail(loaded);
    expect(opened.pendingEvent).toBe(save.letter);
    const event = c.game.currentEvent(opened)!;
    const done = c.game.resolve(opened, event.choices[0].id);
    expect(done.pendingEvent).not.toBe(save.letter);
    expect(c.game.mailbox(done)).toEqual([]);
    expect(done.log.some((entry) => entry.id === save.letter)).toBe(true);
  },
);
