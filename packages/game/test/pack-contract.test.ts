/// <reference types="node" />

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { GameContentPack, Text } from '../src';
import { createGame } from '../src/game';
import type { Condition, Effect } from '../src/model';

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
  '%s content keeps to the pack contract',
  async (country) => {
    const pack: GameContentPack<unknown, unknown> = (
      await import(`../src/packs/${country}/index.ts`)
    )[`${country}GameContent`];
    const { newGame, resolve } = createGame(pack);
    const characters = pack.characters.map((character) => character.id);
    const npcs = pack.npcs!.map((npc) => npc.id);
    const items = pack.items!.map((item) => item.id);
    const places = pack.places.map((place) => place.id);
    // Ids outside events. Each country's web game test checks NPC schedule
    // stops against its town map.
    for (const npc of pack.npcs!) {
      for (const owner of npc.characters ?? [])
        expect(characters, npc.id).toContain(owner);
      const { loved, liked, disliked } = npc.gifts;
      for (const gift of [...loved, ...liked, ...disliked])
        expect(items, npc.id).toContain(gift);
    }
    for (const recipe of pack.recipes!)
      for (const item of [...Object.keys(recipe.needs), recipe.makes])
        expect(items, recipe.id).toContain(item);
    for (const item of pack.items!)
      if (item.grows) expect(items, item.id).toContain(item.grows.crop);
    for (const action of pack.actions)
      expect(places, action.id).toContain(action.place);
    const info = pack.informationAction!;
    const atInfoPlace = pack.actions.filter((a) => a.place === info.place);
    expect(
      atInfoPlace.map((a) => a.id),
      'information action',
    ).toContain(info.id);
    // A misspelt heart NPC would drop the scene from every character's pool.
    const hearts = pack.heartEvents ?? [];
    for (const event of hearts)
      expect(npcs, event.id).toContain(event.heart!.npc);
    for (const id of characters) await pack.loadCharacter(id);
    for (const id of characters) {
      const character = pack.characterOf(id);
      // Household members live only in their own character's town.
      const townsfolk = pack.npcs!.filter(
        (npc) => !npc.characters || npc.characters.includes(id),
      );
      const residents = townsfolk.map((npc) => npc.id);
      const start = newGame(id, 1);
      const stats = Object.keys(start.stats);
      // Stat, NPC and item ids in conditions and effects.
      const check = (
        where: string,
        when: Condition[] = [],
        effects: Effect[] = [],
      ) => {
        for (const condition of when) {
          if ('stat' in condition)
            expect(stats, where).toContain(condition.stat);
          if ('npc' in condition) expect(npcs, where).toContain(condition.npc);
          if ('item' in condition)
            expect(items, where).toContain(condition.item);
        }
        for (const effect of effects) {
          if (effect.type === 'stat')
            expect(stats, where).toContain(effect.key);
          if (effect.type === 'friendship')
            expect(npcs, where).toContain(effect.npc);
          if (effect.type === 'item')
            expect(items, where).toContain(effect.item);
        }
      };
      for (const action of pack.actions)
        check(`${id} ${action.id}`, action.when, action.effects);
      for (const npc of townsfolk)
        for (const rule of [...npc.schedule, ...npc.lines])
          check(`${id} ${npc.id}`, rule.when);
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
        if (event.channel?.startsWith('place:'))
          expect(places, where).toContain(event.channel.slice(6));
        check(where, event.when);
        for (const choice of event.choices) {
          const at = `${where} ${choice.id}`;
          check(at, [], choice.effects);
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
