/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { GameContentPack, Text } from '../src';
import { createGame } from '../src/game';

// The UK pack has its own full contract in game.test.ts. The other country
// packs are read from the package exports, so a new pack needs no list here.
const { exports } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { exports: Record<string, string> };
const countries = Object.values(exports).flatMap(
  (file) => /^\.\/src\/packs\/(\w+)\/index\.ts$/.exec(file)?.[1] ?? [],
);
const blank = (text: Text) => !text.zhCN.trim() || !text.en.trim();

test('the country packs come from the package exports', () => {
  expect(countries).toContain('ie');
});

test.each(countries)(
  '%s events keep to the content contract on every choice',
  async (country) => {
    const pack: GameContentPack<unknown, unknown> = (
      await import(`../src/packs/${country}/index.ts`)
    )[`${country}GameContent`];
    const { newGame, resolve } = createGame(pack);
    const npcs = pack.npcs!.map((npc) => npc.id);
    const items = pack.items!.map((item) => item.id);
    // A misspelt heart NPC would drop the scene from every character's pool.
    const hearts = pack.heartEvents ?? [];
    for (const event of hearts)
      expect(npcs, event.id).toContain(event.heart!.npc);
    for (const { id } of pack.characters) await pack.loadCharacter(id);
    for (const { id } of pack.characters) {
      const character = pack.characterOf(id);
      // Household members live only in their own character's town.
      const residents = pack
        .npcs!.filter((npc) => !npc.characters || npc.characters.includes(id))
        .map((npc) => npc.id);
      const start = newGame(id, 1);
      const stats = Object.keys(start.stats);
      const events = [
        ...pack.events!,
        ...character.events,
        ...pack.systemEvents!,
        character.opening,
        ...hearts.filter((event) => residents.includes(event.heart!.npc)),
      ];
      for (const event of events) {
        const where = `${id} ${event.id}`;
        const labels = event.choices.map((choice) => choice.label);
        expect(
          [event.title, event.text, ...labels].filter(blank),
          where,
        ).toEqual([]);
        // The dialogue looks the speaker up among this character's townsfolk.
        if (event.speaker) expect(residents, where).toContain(event.speaker);
        if (event.channel?.startsWith('npc:'))
          expect(npcs, where).toContain(event.channel.slice(4));
        for (const condition of event.when ?? []) {
          if ('stat' in condition)
            expect(stats, where).toContain(condition.stat);
          if ('npc' in condition) expect(npcs, where).toContain(condition.npc);
          if ('item' in condition)
            expect(items, where).toContain(condition.item);
        }
        for (const choice of event.choices) {
          const at = `${where} ${choice.id}`;
          for (const effect of choice.effects) {
            if (effect.type === 'stat') expect(stats, at).toContain(effect.key);
            if (effect.type === 'friendship')
              expect(npcs, at).toContain(effect.npc);
            if (effect.type === 'item')
              expect(items, at).toContain(effect.item);
          }
          // Only choices with timeline effects run the engine again.
          const after = resolve(
            { ...start, pendingEvent: event.id },
            choice.id,
          );
          const outOfRange = Object.entries(after.stats).filter(
            ([key, value]) =>
              !Number.isFinite(value) ||
              (key !== 'money' && (value < 0 || value > 100)),
          );
          expect(outOfRange, at).toEqual([]);
          expect(JSON.parse(JSON.stringify(after)), at).toEqual(after);
        }
      }
    }
  },
);
