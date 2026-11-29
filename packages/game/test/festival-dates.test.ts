import { expect, test } from 'vitest';
import { addMonths, quarterDays } from '../src/calendar';
import type { GameContentPack } from '../src/content-pack';
import { auGameContent } from '../src/packs/au';
import { caGameContent } from '../src/packs/ca';
import { deGameContent } from '../src/packs/de';
import { esGameContent } from '../src/packs/es';
import { grGameContent } from '../src/packs/gr';
import { jpGameContent } from '../src/packs/jp';
import { myGameContent } from '../src/packs/my';
import { nzGameContent } from '../src/packs/nz';
import { ptGameContent } from '../src/packs/pt';
import { usGameContent } from '../src/packs/us';

type AnyPack = GameContentPack<unknown, unknown, never>;
const packs = {
  au: auGameContent,
  ca: caGameContent,
  de: deGameContent,
  es: esGameContent,
  gr: grGameContent,
  jp: jpGameContent,
  my: myGameContent,
  nz: nzGameContent,
  pt: ptGameContent,
  us: usGameContent,
} as unknown as Record<string, AnyPack>;

/** Festivals named for a fixed date are held on it, never moved a week on. */
const fixed: Record<string, string> = {
  'au:australia-day': '01-26',
  'au:anzac-day': '04-25',
  'ca:canada-day': '07-01',
  'de:maifest': '05-01',
  'de:fete-de-la-musique': '06-21',
  'de:st-martin': '11-11',
  'es:reis': '01-05',
  'es:falles': '03-19',
  'es:sant-joan': '06-23',
  'es:nou-octubre': '10-09',
  'gr:theophany': '01-06',
  'gr:panigyri': '08-15',
  'gr:ochi': '10-28',
  'jp:setsubun': '02-03',
  'my:new-year': '12-31',
  'my:labour-day': '05-01',
  'my:merdeka': '08-31',
  'nz:waitangi': '02-06',
  'pt:reis': '01-06',
  'pt:cravos': '04-25',
  'pt:magusto': '11-11',
  'us:polar-plunge': '01-01',
  'us:cinco-de-mayo': '05-05',
  'us:fourth-of-july': '07-04',
  'us:halloween': '10-31',
};

/** Each special day of forty quarters from the shared 2026-03-01 start. */
function specialDays(pack: AnyPack) {
  const days: { festival?: string; date: string }[] = [];
  let date = '2026-03-01';
  for (let i = 0; i < 40; i++) {
    const end = addMonths(date, 3);
    const middle = new Date((Date.parse(date) + Date.parse(end)) / 2);
    const quarter = Math.ceil((middle.getUTCMonth() + 1) / 3);
    const scheduled = pack.calendar!({ date, quarter } as never);
    const day = quarterDays(date, 3, scheduled.date);
    days.push({
      date: day.special,
      festival: day.onSchedule ? scheduled.festival : undefined,
    });
    date = end;
  }
  return days;
}

test.each(Object.keys(packs))(
  'the %s festivals keep their dates when the shared calendar plays them',
  (id) => {
    for (const { festival, date } of specialDays(packs[id])) {
      const day = fixed[`${id}:${festival}`];
      if (day) expect(date.slice(5), `${festival} ${date}`).toBe(day);
      // The Christmas market closes on Christmas Eve.
      if (festival === 'weihnachtsmarkt')
        expect(date.slice(5) <= '12-23', date).toBe(true);
    }
  },
);

test('Les Falles is not held after the cremà: in 2033 spring has no festival', () => {
  const days = specialDays(packs.es).filter(
    ({ date }) => date >= '2033-03-01' && date < '2033-06-01',
  );
  expect(days).toEqual([{ date: '2033-05-31', festival: undefined }]);
});

test('winter cards tied to December or 6 January skip the quarter’s other days', async () => {
  const cards = {
    es: ['es-nochebuena'],
    pt: ['pt-consoada'],
    gr: ['gr-fourteen-pay', 'sp-name-day'],
    jp: ['jp-hatsumode', 'jp-year-end-clean'],
  };
  for (const [id, ids] of Object.entries(cards)) {
    const pack = packs[id];
    for (const { id: character } of pack.characters)
      await pack.loadCharacter(character);
    const events = [
      ...(pack.events ?? []),
      ...pack.characters.flatMap(({ id }) => pack.characterOf(id).events),
    ];
    for (const card of ids) {
      const event = events.find((event) => event.id === card)!;
      expect(event.season, card).toBe(1);
      // The special day is the January (or February) festival, so these
      // cards keep to the December workday or weekend, or to Theophany.
      expect(event.when, card).toEqual([
        expect.objectContaining(
          card === 'sp-name-day'
            ? { festival: 'theophany' }
            : { dayKind: expect.stringMatching(/^(workday|weekend)$/) },
        ),
      ]);
    }
  }
  // Tax returns open in spring and close at the end of June: summer cards.
  for (const [id, card] of [
    ['es', 'es-renta'],
    ['pt', 'pt-tax-season'],
  ])
    expect(packs[id].events!.find((event) => event.id === card)!.season).toBe(
      3,
    );
});
