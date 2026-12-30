import * as React from 'react';
import type { ReactElement, ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test, vi } from 'vitest';
import AustraliaSimulatePage from '../app/australia/simulate/page';
import { AustraliaQuestions } from '../app/australia/simulate/fields';
import CanadaSimulatePage from '../app/canada/simulate/page';
import GermanySimulatePage from '../app/germany/simulate/page';
import GreeceSimulatePage from '../app/greece/simulate/page';
import IrelandSimulatePage from '../app/ireland/simulate/page';
import JapanSimulatePage from '../app/japan/simulate/page';
import MalaysiaSimulatePage from '../app/malaysia/simulate/page';
import NewZealandSimulatePage from '../app/new-zealand/simulate/page';
import PortugalSimulatePage from '../app/portugal/simulate/page';
import SpainSimulatePage from '../app/spain/simulate/page';
import { EvidenceFields as SpainFields } from '../app/spain/simulate/evidence-fields';
import UkSimulatePage from '../app/uk/simulate/page';
import UnitedStatesSimulatePage from '../app/united-states/simulate/page';
import { UnitedStatesQuestions } from '../app/united-states/simulate/fields';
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
import { MAX_DATE } from '../lib/questionnaire';
import { t } from '../i18n';
import { readPageResult } from '../lib/page-result';
import { readStoredDraft } from '../lib/storage';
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

const render = (node: ReactNode, locale: 'en' | 'zh-CN' = 'en') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

type Errors = Record<string, never>;
// The UK questionnaire keeps its draft and errors in its own form state.
function ukSteps(draft: CountryDraft, errors: Errors, locale: 'en' | 'zh-CN') {
  return questionnaire
    .stepSequence(draft as questionnaire.Draft)
    .map((step) => {
      vi.spyOn(questionnaire, 'createDraft').mockReturnValue({
        ...(draft as questionnaire.Draft),
        step,
      });
      vi.spyOn(React, 'useState')
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([true, vi.fn()])
        .mockReturnValueOnce([errors, vi.fn()]);
      try {
        return render(<UkSimulatePage />, locale);
      } finally {
        vi.restoreAllMocks();
      }
    });
}

function questionnaireSteps(
  Page: () => ReactElement,
  draft: CountryDraft,
  errors: Errors = {},
  locale: 'en' | 'zh-CN' = 'en',
) {
  if (Page === UkSimulatePage) return ukSteps(draft, errors, locale);
  const { steps, children } = (Page() as unknown as Shell).props;
  return steps(draft).map(({ step }) =>
    render(
      children({ draft: { ...draft, step }, errors, update() {} }),
      locale,
    ),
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
        <AustraliaQuestions
          errors={{}}
          dispatch={() => {}}
          questions={['au-confirmed', 'au-status'].map((id) => ({
            id,
            label: id,
            required: false,
            state: 'unanswered',
            type: 'date',
            max: MAX_DATE,
            alternatives: [{ value: 'none', label: 'none' }],
          }))}
        />,
      ),
      'date',
      'au-confirmed au-status',
    ],
    [
      // An extension until a date and a row of dates (convictions).
      questionnaireSteps(CanadaSimulatePage, {
        ...country('ca').module.createDraft(),
        goals: ['CA-CITIZENSHIP', 'CA-PNP'],
        answers: {
          federal: {
            principal: { exam: { instructionExtension: { until: '' } } },
          },
          residence: { history: { convictions: [''] } },
        },
      } as CountryDraft).join(''),
      'date',
      'ca-federal-principal-exam-instructionExtension-until ca-residence-history-convictions-0',
    ],
    [
      // A row of dates (police certificates) and a date and time (WA).
      questionnaireSteps(IrelandSimulatePage, {
        ...country('ie').module.createDraft(),
        pathways: ['IE-STAMP4-INDEPENDENT-FAMILY', 'IE-WA-PERMANENT'],
        familyStage: 'application',
        family: { application: { policeCertificates: { issueDates: [''] } } },
      } as CountryDraft).join(''),
      'date datetime-local',
      'ie-family-application-policeCertificates-issueDates-0 ie-wa-wa-relevantStart',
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
        <UnitedStatesQuestions
          errors={{}}
          dispatch={() => {}}
          questions={[
            {
              id: 'us-dates',
              label: 'dates',
              required: false,
              state: 'answered',
              type: 'list',
              canConfirmNone: true,
              rows: [
                {
                  id: 'us-dates-0',
                  label: 'dates 1',
                  required: false,
                  state: 'unanswered',
                  type: 'date',
                  max: MAX_DATE,
                },
              ],
            },
            {
              id: 'us-month',
              label: 'month',
              required: false,
              state: 'unanswered',
              type: 'month',
            },
          ]}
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

// review201-2: a year stopped for having more than four digits is explained
// beside its field, through the field errors each questionnaire already shows.
test.each(countries.map((entry) => [entry.module.id, entry] as const))(
  'the four-digit year message shows beside a %s date field in Chinese and English (review201-2)',
  (_, { Page, module }) => {
    const draft = module.createDraft();
    const step = questionnaireSteps(Page, draft).findIndex(
      (html) => dateInputs(html).length > 0,
    );
    const [{ id }] = dateInputs(questionnaireSteps(Page, draft)[step]);
    for (const locale of ['zh-CN', 'en'] as const) {
      const html = questionnaireSteps(
        Page,
        draft,
        { [id!]: 'form.yearDigits' as never },
        locale,
      )[step];
      expect(
        html.match(new RegExp(`id="${id}-error"[^>]*>([^<]*)<`))?.[1],
      ).toBe(t('form.yearDigits', locale));
    }
  },
);

// Task 296: a clearly mistyped year, such as 0019, stops at its date box.
test.each(countries.map((entry) => [entry.module.id, entry] as const))(
  'that a year looks wrong is said beside every date input of the %s questionnaire, and read out with it',
  (_, { Page, module, drafts }) => {
    for (const locale of ['zh-CN', 'en'] as const)
      for (const draft of [module.createDraft(), ...drafts()]) {
        const ids = questionnaireSteps(Page, draft)
          .flatMap(dateInputs)
          .map(({ id }) => id!);
        const errors = Object.fromEntries(
          ids.map((id) => [id, 'error.year' as never]),
        );
        const html = questionnaireSteps(Page, draft, errors, locale).join('');
        const shown = dateInputs(html);
        expect(shown.map(({ id }) => id)).toEqual(ids);
        for (const { tag, id } of shown) {
          expect(tag).toContain('aria-invalid="true"');
          expect(
            /aria-describedby="([^"]*)"/.exec(tag)?.[1].split(' '),
          ).toContain(`${id}-error`);
          expect(
            html.match(new RegExp(`id="${id}-error"[^>]*>([^<]*)<`))?.[1],
          ).toBe(t('error.year', locale));
        }
      }
  },
);

// Only going on from its page asks for it: the answers are read as before.
test.each(countries.map((entry) => [entry.module.id, entry] as const))(
  'saved %s answers with such a year still open as finished and give a result',
  (_, { module, drafts }) => {
    for (const draft of drafts()) {
      const finished = { ...draft, completed: true };
      const born = JSON.stringify(finished).replace(
        /("(?:dateOfBirth|birthDate)":")\d{4}/g,
        (_, field) => `${field}0019`,
      );
      const later = JSON.stringify({
        ...finished,
        simulationDate: '2205-01-05',
      });
      for (const saved of [born, later]) {
        const read = readStoredDraft(module, JSON.parse(saved))!;
        expect(read.completed).toBe(true);
        for (const year of ['"0019-', '"2205-'])
          expect(JSON.stringify(read).includes(year)).toBe(
            saved.includes(year),
          );
        expect(readPageResult(module, 'en', read).result).toBeDefined();
      }
    }
  },
);
