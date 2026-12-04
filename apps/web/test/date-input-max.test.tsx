import * as React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test, vi } from 'vitest';
import AustraliaSimulatePage from '../app/australia/simulate/page';
import { EvidenceFields as AustraliaFields } from '../app/australia/simulate/evidence-fields';
import CanadaSimulatePage from '../app/canada/simulate/page';
import { CanadaFields } from '../app/canada/simulate/fields';
import GermanySimulatePage from '../app/germany/simulate/page';
import GreeceSimulatePage from '../app/greece/simulate/page';
import IrelandSimulatePage from '../app/ireland/simulate/page';
import { IrelandFieldsView } from '../app/ireland/simulate/fields';
import JapanSimulatePage from '../app/japan/simulate/page';
import MalaysiaSimulatePage from '../app/malaysia/simulate/page';
import NewZealandSimulatePage from '../app/new-zealand/simulate/page';
import PortugalSimulatePage from '../app/portugal/simulate/page';
import SpainSimulatePage from '../app/spain/simulate/page';
import { EvidenceFields as SpainFields } from '../app/spain/simulate/evidence-fields';
import UkSimulatePage from '../app/uk/simulate/page';
import UnitedStatesSimulatePage from '../app/united-states/simulate/page';
import { UsFields } from '../app/united-states/simulate/fields';
import * as au from '../app/australia/game/shell';
import * as ca from '../app/canada/game/shell';
import * as de from '../app/germany/game/shell';
import * as gr from '../app/greece/game/shell';
import * as ie from '../app/ireland/game/shell';
import * as jp from '../app/japan/game/shell';
import * as my from '../app/malaysia/game/shell';
import * as nz from '../app/new-zealand/game/shell';
import * as pt from '../app/portugal/game/shell';
import * as es from '../app/spain/game/shell';
import * as uk from '../app/uk/game/shell';
import * as us from '../app/united-states/game/shell';
import { LocaleContext } from '../i18n/locale';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import * as questionnaire from '../lib/questionnaire';
import { addsLongYear, MAX_DATE } from '../lib/questionnaire';
import { ukModule } from '../lib/uk-module';

vi.mock('react', { spy: true });
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/',
}));

type Module = CountryModule<CountryDraft, unknown>;
type Game = {
  characters: readonly { id: string }[];
  loadCharacter(id: string): Promise<unknown>;
  newGame(id: string, seed: number, locale: 'en'): unknown;
};
type Shell = {
  props: {
    country: Module;
    steps: (draft: CountryDraft) => { step: number }[];
    children: (props: {
      draft: CountryDraft;
      errors: Record<string, never>;
      update: () => void;
    }) => ReactNode;
  };
};
// Each country's questionnaire, and its game, whose characters give filled-in
// drafts that bring up dated questions a new draft hides.
const countries = (
  [
    [AustraliaSimulatePage, au.auCountry, au.gameDraft],
    [CanadaSimulatePage, ca.caCountry, ca.gameDraft],
    [GermanySimulatePage, de.deCountry, de.gameDraft],
    [GreeceSimulatePage, gr.grCountry, gr.gameDraft],
    [IrelandSimulatePage, ie.ieCountry, ie.gameDraft],
    [JapanSimulatePage, jp.jpCountry, jp.gameDraft],
    [MalaysiaSimulatePage, my.myCountry, my.gameDraft],
    [NewZealandSimulatePage, nz.nzCountry, nz.gameDraft],
    [PortugalSimulatePage, pt.ptCountry, pt.gameDraft],
    [SpainSimulatePage, es.esCountry, es.gameDraft],
    [UkSimulatePage, uk.ukCountry, uk.gameDraft],
    [UnitedStatesSimulatePage, us.usCountry, us.gameDraft],
  ] as unknown as [
    () => ReactElement,
    { game: Game },
    (state: unknown) => CountryDraft,
  ][]
).map(([Page, { game }, gameDraft]) => ({
  Page,
  module: (Page === UkSimulatePage
    ? ukModule
    : (Page() as unknown as Shell).props.country) as Module,
  // A filled-in draft for each game character.
  drafts: () =>
    game.characters.map(({ id }) => gameDraft(game.newGame(id, 4, 'en'))),
  game,
}));
const country = (id: string) => countries.find((c) => c.module.id === id)!;

beforeAll(async () => {
  for (const { game } of countries)
    for (const { id } of game.characters) await game.loadCharacter(id);
});

const render = (node: ReactNode) =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

// The UK questionnaire keeps its draft in its own form state.
function ukSteps(draft: CountryDraft) {
  return questionnaire
    .stepSequence(draft as questionnaire.Draft)
    .map((step) => {
      vi.spyOn(questionnaire, 'createDraft').mockReturnValue({
        ...(draft as questionnaire.Draft),
        step,
      });
      vi.spyOn(React, 'useState').mockReturnValueOnce([true, vi.fn()]);
      try {
        return render(<UkSimulatePage />);
      } finally {
        vi.restoreAllMocks();
      }
    });
}

function questionnaireSteps(Page: () => ReactElement, draft: CountryDraft) {
  if (Page === UkSimulatePage) return ukSteps(draft);
  const { steps, children } = (Page() as unknown as Shell).props;
  return steps(draft).map(({ step }) =>
    render(children({ draft: { ...draft, step }, errors: {}, update() {} })),
  );
}

function comparison(module: Module, draft: CountryDraft, knobs?: object) {
  const { Controls, initial, apply, validate } = module.whatif;
  const shown = { ...(initial(draft) as object), ...knobs };
  const afterDraft = apply(draft, shown);
  return render(
    <Controls
      afterDraft={afterDraft}
      knobs={shown}
      errors={validate(afterDraft, shown)}
      update={() => {}}
    />,
  );
}

// The year of each kind of date input stops at four digits.
const maxFor: Record<string, string> = {
  date: MAX_DATE,
  month: MAX_DATE.slice(0, 7),
  'datetime-local': `${MAX_DATE}T23:59`,
};
const dateInputs = (html: string) =>
  [...html.matchAll(/<input\b[^>]*>/g)].flatMap(([tag]) => {
    const type = /\btype="([^"]+)"/.exec(tag)?.[1];
    return type && type in maxFor
      ? [
          {
            tag,
            type,
            id: /\bid="([^"]+)"/.exec(tag)?.[1],
            max: /\bmax="([^"]+)"/.exec(tag)?.[1],
          },
        ]
      : [];
  });
function expectFourDigitYears(html: string, label: string) {
  const inputs = dateInputs(html);
  expect(inputs.length, label).toBeGreaterThan(0);
  for (const { tag, type, max } of inputs)
    expect(max, `${label}: ${tag}`).toBe(maxFor[type]);
  return inputs.map(({ id }) => id);
}

test.each(countries.map((entry) => [entry.module.id, entry] as const))(
  'every date input of the %s questionnaire and comparison stops at a four-digit year (task 201)',
  (_, { Page, module, drafts }) => {
    const filled = drafts();
    expectFourDigitYears(
      [module.createDraft(), ...filled]
        .flatMap((draft) => questionnaireSteps(Page, draft))
        .join(''),
      'questionnaire',
    );
    expectFourDigitYears(
      filled.map((draft) => comparison(module, draft)).join(''),
      'comparison',
    );
  },
);

// Inputs the drafts above do not bring up: lists of dates, dates with a
// stated alternative, a month, a date and time, and comparison controls
// shown only for some answers.
test('the date inputs only some answers bring up also stop at a four-digit year (task 201)', () => {
  const none = { errors: {}, change() {} };
  const cases: [string, string, string][] = [
    [
      render(
        <AustraliaFields
          {...none}
          fields={
            [
              { name: 'confirmed', label: 'firstArrival', type: 'null-date' },
              {
                name: 'status',
                label: 'firstArrival',
                type: 'status-date',
                literals: ['none'],
              },
            ] as never
          }
          values={{}}
          prefix="au"
        />,
      ),
      'date',
      'au-confirmed au-status',
    ],
    [
      render(
        <CanadaFields
          {...none}
          fields={
            [
              {
                name: 'extension',
                label: 'simulationDate',
                type: 'extension',
                options: ['until'],
                set: 'extension',
              },
              { name: 'rows', label: 'simulationDate', type: 'dates' },
            ] as never
          }
          values={{ extension: { until: '' }, rows: [''] }}
          id="ca"
          draft={country('ca').module.createDraft() as never}
          change={() => {}}
        />,
      ),
      'date',
      'ca-extension-until ca-rows-0',
    ],
    [
      render(
        <IrelandFieldsView
          {...none}
          fields={{
            issueDates: { type: 'dates' },
            relevantStart: { type: 'datetime', hint: 'relevantStart' },
          }}
          values={{ issueDates: [''] }}
          prefix="ie"
          draft={country('ie').module.createDraft() as never}
          ltrScopes={null}
        />,
      ),
      'date datetime-local',
      'ie-issueDates-0 ie-relevantStart',
    ],
    [
      render(
        <SpainFields
          {...none}
          fields={
            [
              { name: 'dates', label: 'simulationDate', type: 'date-list' },
            ] as never
          }
          values={{ dates: [''] }}
          prefix="es"
        />,
      ),
      'date',
      'es-dates-0',
    ],
    [
      render(
        <UsFields
          {...none}
          fields={
            [
              { name: 'dates', label: 'simulationDate', type: 'dates' },
              { name: 'month', label: 'simulationDate', type: 'month' },
            ] as never
          }
          values={{ dates: [''], month: '' }}
          prefix="us"
          draft={country('us').module.createDraft() as never}
        />,
      ),
      'date month',
      'us-dates-0 us-month',
    ],
    [
      comparison(ukModule as unknown as Module, country('uk').drafts()[0], {
        trip: { from: '', to: '' },
      }),
      'date',
      'whatif-date whatif-trip-from whatif-trip-to',
    ],
    [
      comparison(country('jp').module, {
        ...country('jp').drafts()[0],
        reentry: [{ route: 'ordinary' }],
      } as CountryDraft),
      'date',
      'jp-whatif-ordinary',
    ],
    [
      comparison(country('my').module, {
        ...country('my').drafts()[0],
        targets: ['cit-naturalisation'],
      } as CountryDraft),
      'date',
      'my-whatif-pr-since',
    ],
    [
      comparison(
        country('nz').module,
        (() => {
          const draft = country('nz').drafts()[0] as CountryDraft & {
            goals: string[];
            answers: object;
          };
          return {
            ...draft,
            goals: ['citizenship'],
            answers: {
              ...draft.answers,
              trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
            },
          };
        })(),
      ),
      'date',
      'nz-whatif-last-return',
    ],
  ];
  for (const [html, types, ids] of cases) {
    const shown = expectFourDigitYears(html, ids);
    expect(shown, html).toEqual(expect.arrayContaining(ids.split(' ')));
    expect(new Set(dateInputs(html).map(({ type }) => type)), ids).toEqual(
      new Set(types.split(' ')),
    );
  }
});

// review201-1 risk 2: a value some browsers write despite max.
test('a newly written date, month or date and time with a year of more than four digits is found anywhere in a draft (review201-1)', () => {
  const draft = {
    simulationDate: '2026-01-05',
    answers: { rows: ['2026-01-05', ''], month: '2026-01' },
  };
  for (const next of [
    { ...draft, simulationDate: '12026-01-05' },
    { ...draft, simulationDate: '275760-12-31' },
    {
      ...draft,
      answers: { ...draft.answers, rows: ['2026-01-05', '12026-01-05'] },
    },
    { ...draft, answers: { ...draft.answers, month: '12026-01' } },
    // Ireland keeps the first 16 characters of a date and time, then Z.
    { ...draft, answers: { ...draft.answers, start: '12026-01-05T10:0Z' } },
    { ...draft, answers: { ...draft.answers, added: [{ on: '12026-01-05' }] } },
  ])
    expect(addsLongYear(next, draft), JSON.stringify(next)).toBe(true);
  for (const next of [
    draft,
    { ...draft, simulationDate: '2027-02-28' },
    { ...draft, answers: { ...draft.answers, start: '2026-01-05T10:00Z' } },
    // Not a date: a five-digit code with a suffix.
    { ...draft, answers: { ...draft.answers, code: '12345-6789' } },
  ])
    expect(addsLongYear(next, draft), JSON.stringify(next)).toBe(false);
  // A value already in the draft does not stop other answers being written.
  const legacy = { ...draft, simulationDate: '12026-01-05' };
  expect(
    addsLongYear({ ...legacy, answers: { month: '2026-02' } }, legacy),
  ).toBe(false);
});
