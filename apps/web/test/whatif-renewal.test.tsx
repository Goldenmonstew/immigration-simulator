import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  AU_FULL_PATHWAYS,
  projectAustraliaPathway,
  type CountryResult,
  type ImmigrationEpisode,
  type IncomeYear,
  type Locale,
  type PersonTimeline,
} from '@uk-immigration/engine';
import { useFormKit, type FormKit } from '../app/uk/simulate/form-kit';
import { BasicStep } from '../app/uk/simulate/steps/basic';
import { DatedFields, DateStep } from '../app/uk/simulate/steps/date';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import { IncomeStep } from '../app/uk/simulate/steps/income';
import { ShareLink } from '../components/share-link';
import { WhatIfView } from '../components/whatif-lab';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import type { AustraliaDraft } from '../lib/australia-draft';
import { australiaMachine } from '../lib/australia-machine';
import { australiaModule as au } from '../lib/australia-module';
import type { CanadaDraft } from '../lib/canada-draft';
import { canadaModule as ca } from '../lib/canada-module';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import type { GermanyDraft } from '../lib/germany-draft';
import { germanyMachine } from '../lib/germany-machine';
import { germanyModule as de } from '../lib/germany-module';
import type { GreeceDraft } from '../lib/greece-draft';
import { greeceModule as gr } from '../lib/greece-module';
import type { IrelandDraft } from '../lib/ireland-draft';
import { irelandMachine } from '../lib/ireland-machine';
import { irelandModule as ie } from '../lib/ireland-module';
import type { JapanDraft } from '../lib/japan-draft';
import { japanMachine } from '../lib/japan-machine';
import { japanModule as jp } from '../lib/japan-module';
import type { MalaysiaDraft } from '../lib/malaysia-draft';
import { malaysiaModule as my } from '../lib/malaysia-module';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { readPageResult } from '../lib/page-result';
import type { PortugalDraft } from '../lib/portugal-draft';
import { portugalMachine } from '../lib/portugal-machine';
import { portugalModule as pt } from '../lib/portugal-module';
import {
  draftReducer,
  neededAssumptions,
  principalSettledFirst,
  skilledWorkerFiveYearQuestions,
  taxYearsBefore,
  type Draft,
} from '../lib/questionnaire';
import { decodeDraft, encodeDraft } from '../lib/share';
import type { SpainDraft } from '../lib/spain-draft';
import { spainModule as es } from '../lib/spain-module';
import { ukModule as uk } from '../lib/uk-module';
import type { UsDraft } from '../lib/united-states-draft';
import { unitedStatesModule as us } from '../lib/united-states-module';
import type { WhatIfTarget } from '../lib/whatif';
import { within10s } from './within';

vi.mock('react', { spy: true });
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: () => {} }) }));

afterEach(() => {
  vi.restoreAllMocks();
});

// Task 283: result dates take the last card as renewed on time after the date
// on it (task 273). Moved to such a date, the comparison does the same while
// its checkbox is ticked.
const simulationDate = '2026-12-24';
const from = '2024-03-01';
const to = '2028-01-31';
const done = { completed: true, simulationDate };

const portugal: PortugalDraft = {
  ...pt.createDraft(),
  ...done,
  targets: ['permanent', 'long-term'],
  route: 'other',
  permits: [{ kind: 'temporary', from, to }],
  trips: [],
};
const spain: SpainDraft = {
  ...es.createDraft(),
  ...done,
  targets: ['L', 'E'],
  timeRecordsComplete: true,
  permits: [{ from, to, study: false }],
  trips: [],
  residence: {
    periods: [{ from, to, territory: 'spain', kind: 'residence' }],
  },
};
const greece: GreeceDraft = {
  ...gr.createDraft(),
  ...done,
  birthDate: '1985-04-07',
  citizenship: 'third-country',
  pathways: ['GR-LONG-TERM'],
  permits: [{ kind: 'regular', from, to }],
  trips: [],
  entry: 'permit',
  passport: {
    kind: 'recognised',
    issuedOn: '2023-08-13',
    expiresOn: '2033-08-12',
    blankPages: 2,
    expectedDeparture: '2033-05-12',
  },
  publicOrder: 'clear',
  filingDocuments: { formReady: true, feeReceiptReady: true },
  biometrics: 'awaiting-appointment',
  changes: [],
  insurance: { kind: 'public', coversFamily: true },
  longTerm: {
    stage: 'initial',
    category: 'ordinary',
    passportHistory: 'complete',
  },
  integration: { basis: 'language', greekLevel: 'B1' },
  residenceIncome: {
    netEur: 12880,
    dependants: 0,
    regularAndDocumented: true,
  },
};
// 24 months on a Blue Card entered of the 27 it takes without German at B1.
const germany: GermanyDraft = {
  ...de.createDraft(),
  ...done,
  routes: ['R03'],
  firstEntry: '2024-12-24',
  permits: [{ kind: 'blue-card', from: '2024-12-24', to: '2027-01-31' }],
  trips: [],
  blueCardEmploymentMonths: 24,
  germanB1: false,
  mobility: {
    titles: [
      {
        kind: 'blue-card',
        from: '2024-12-24',
        validTo: '2027-01-31',
        noOtherLossEvent: true,
        trips: [],
      },
    ],
  },
};
const ireland: IrelandDraft = {
  ...ie.createDraft(),
  ...done,
  pathways: ['IE-NATURALISATION', 'IE-LTR-PRINCIPAL'],
  permissions: [{ kind: 'stamp4', from, to }],
  trips: [],
  ltr: {
    registeredPeriods: [
      { from: '2024-03-02', to, basis: 'gep', evidence: true },
    ],
  },
};
const malaysia: MalaysiaDraft = {
  ...my.createDraft(),
  ...done,
  targets: ['pr-was'],
  family: { tie: 'none' },
  passes: [{ kind: 'employment', from, to }],
};
const australia: AustraliaDraft = {
  ...au.createDraft(),
  ...done,
  pathway: 'AU-186-TRT',
  dateOfBirth: '1990-01-01',
  firstArrival: '2025-06-01',
  visas: [{ subclass: '482', from: '2025-06-01', to: '2027-05-31' }],
  trips: [],
  sponsoredFullTime: true,
};

const japan: JapanDraft = {
  ...jp.createDraft(),
  ...done,
  stayStart: from,
  dateOfBirth: '1990-01-01',
  trips: [],
  permanentResidence: {
    routes: [{ route: 'teijusha', statusStart: from }],
    evidence: {
      japaneseCitizen: false,
      inJapan: true,
      status: { kind: 'teijusha', valid: true, expiresOn: to },
    },
  },
};

/** What the comparison shows on `date`, ticked unless `renewed` is false. */
function compare<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  draft: D,
  date: string,
  renewed = true,
) {
  const { renewedCards, principalSettles } = country.run(draft, 'en');
  const after = country.whatif.apply(
    draft,
    // Japan compares the filing date instead.
    {
      ...country.whatif.initial(draft),
      simulationDate: date,
      applicationDate: date,
    },
    renewed ? renewedCards : undefined,
    renewed ? principalSettles : undefined,
  );
  return { after, result: country.run(after, 'en') };
}

const checks = (result: CountryResult) =>
  result.columns[0].pathways.flatMap((pathway) => pathway.checks);
// The conditions on time and on the title held.
const held = (result: CountryResult) =>
  checks(result)
    .filter(({ id, kind }) => kind === 'time' || /^DE-C(63|19)/.test(id))
    .map(({ id, status, title, explanation }) => [
      id,
      status,
      title,
      explanation,
    ]);
const statuses = (result: CountryResult) => [
  ...new Set(held(result).map(([, status]) => status)),
];

/** One row a country: the draft, a date from its result, the same draft with no end date on the card. */
const row = <D extends CountryDraft, K>(
  name: string,
  country: CountryModule<D, K>,
  draft: D,
  date: string,
  blank: D,
) => ({
  name,
  dates: () =>
    country
      .run(draft, 'en')
      .columns[0].pathways.map(
        (p) => p.timeEarliestDate ?? p.earliestDate ?? p.pathwayCompletionDate,
      ),
  cards: () => country.run(draft, 'en').renewedCards,
  ticked: () => compare(country, draft, date).result,
  unticked: () => compare(country, draft, date, false).result,
  blank: () => compare(country, blank, date).result,
  asEntered: () => country.run({ ...draft, simulationDate: date }, 'en'),
  shared: () => {
    const { after, result } = compare(country, draft, date);
    return {
      result,
      opened: readPageResult(
        country,
        'en',
        encodeDraft(country, { ...after, completed: true }),
      ).result,
    };
  },
  date,
});

const countries = [
  row('Portugal', pt, portugal, '2029-03-02', {
    ...portugal,
    permits: [{ kind: 'temporary', from }],
  }),
  row('Spain', es, spain, '2029-03-01', {
    ...spain,
    permits: [{ from, study: false }],
    residence: { periods: [{ from, territory: 'spain', kind: 'residence' }] },
  }),
  row('Greece', gr, greece, '2029-03-01', {
    ...greece,
    permits: [{ kind: 'regular', from }],
  }),
  // In a review a blank date is unanswered: it is a date that covers the day.
  row('Germany', de, germany, '2027-03-24', {
    ...germany,
    permits: [{ kind: 'blue-card', from: '2024-12-24' }],
    mobility: {
      titles: [{ ...germany.mobility!.titles![0], validTo: '2030-12-31' }],
    },
  }),
  row('Ireland', ie, ireland, '2029-03-02', {
    ...ireland,
    permissions: [{ kind: 'stamp4', from }],
    ltr: {
      registeredPeriods: [{ from: '2024-03-02', basis: 'gep', evidence: true }],
    },
  }),
  // A pass always has its last day.
  row('Malaysia', my, malaysia, '2029-03-01', {
    ...malaysia,
    passes: [{ kind: 'employment', from, to: '2031-12-31' }],
  }),
  row('Australia', au, australia, '2027-06-01', {
    ...australia,
    visas: [{ subclass: '482', from: '2025-06-01' }],
  }),
];

describe.each(countries)(
  '$name: a result date after the date on the last card',
  ({ dates, cards, ticked, unticked, blank, asEntered, shared, date }) => {
    test('is met there while the card is taken as renewed, as with no date on it', () => {
      expect(dates()).toContain(date);
      expect(cards()?.every((card) => card.to < date)).toBe(true);
      expect(statuses(ticked())).toEqual(['MET']);
      expect(held(ticked())).toEqual(held(blank()));
    });

    test('is not met there on the date entered, as before', () => {
      expect(statuses(unticked())).toContain('NOT_MET');
      // Germany also counts the months on, so its wording differs.
      const status = (result: CountryResult) =>
        checks(result).map((check) => [check.id, check.status]);
      expect(status(unticked())).toEqual(status(asEntered()));
    });

    test('is the same on the result page the comparison links to', () => {
      const { result, opened } = shared();
      expect(opened).toEqual(result);
    });
  },
);

interface Props {
  id?: string;
  htmlFor?: string;
  label?: string;
  hint?: string;
  error?: string;
  value?: string;
  checked?: boolean;
  children?: React.ReactNode;
  draft?: CountryDraft;
  type?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  onChange?: (event: {
    target: {
      value?: string;
      valueAsNumber?: number;
      validity?: Partial<ValidityState>;
      checked?: boolean;
    };
  }) => void;
  onClick?: () => void;
}

const words = (node: React.ReactNode): string =>
  React.Children.toArray(node)
    .map((child) =>
      React.isValidElement<Props>(child)
        ? words(child.props.children)
        : String(child),
    )
    .join('');

/** The comparison page, its state kept from one render to the next. */
function open<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  draft: D,
  locale: Locale = 'zh-CN',
) {
  const states: unknown[] = [];
  let next = 0;
  vi.spyOn(React, 'useState').mockImplementation(((initial: unknown) => {
    const at = next++;
    if (!(at in states))
      states[at] = typeof initial === 'function' ? initial() : initial;
    const set = (value: unknown) => {
      states[at] = typeof value === 'function' ? value(states[at]) : value;
    };
    return [states[at], set];
  }) as typeof React.useState);
  // The elements the page and its controls draw.
  const elements = () => {
    const found: React.ReactElement<Props>[] = [];
    const walk = (node: React.ReactNode) =>
      React.Children.forEach(node, (child) => {
        if (!React.isValidElement<Props>(child)) return;
        found.push(child);
        const { type, props } = child;
        walk(
          typeof type === 'function' &&
            /^WhatIf|Controls$|Fields$|Questions?$|^Choice$/.test(type.name)
            ? (type as (props: Props) => React.ReactNode)(props)
            : props.children,
        );
      });
    function Probe() {
      next = 0;
      walk(<WhatIfView country={country} draft={draft} />);
      return null;
    }
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <Probe />
      </LocaleContext>,
    );
    return found;
  };
  const byId = (id: string) => elements().find(({ props }) => props.id === id);
  const press = (label: string) =>
    elements().find(
      ({ type, props }) => type === 'button' && words(props.children) === label,
    )!.props.onClick!();
  const linked = () =>
    elements().find(({ type }) => type === ShareLink)!.props.draft as D;
  return {
    move: (date: string) =>
      byId(country.whatif.focusControls.date)!.props.onChange!({
        target: { value: date },
      }),
    box: () => byId('whatif-renewed')?.props,
    text: () => words(byId('whatif-renewed-date')?.props.children),
    hint: () => words(byId('whatif-renewed-hint')?.props.children),
    // The box on the principal settling first, apart from the one on renewal.
    first: () => {
      const box = byId('whatif-settled')?.props;
      return (
        box && {
          checked: box.checked,
          hint: words(byId('whatif-settled-hint')!.props.children),
        }
      );
    },
    settle: (checked: boolean) =>
      byId('whatif-settled')!.props.onChange!({ target: { checked } }),
    // The question about a refusal: its words, the answer and the note.
    refusal: () => {
      const select = byId('whatif-refused');
      const note = byId('whatif-refused-hint');
      return (
        select && [
          words(
            elements().find(({ props }) => props.htmlFor === 'whatif-refused')!
              .props.children,
          ),
          select.props.value,
          note && words(note.props.children),
        ]
      );
    },
    refuse: (value: 'no' | 'yes' | 'unknown') =>
      byId('whatif-refused')!.props.onChange!({ target: { value } }),
    tick: (checked: boolean) =>
      byId('whatif-renewed')!.props.onChange!({ target: { checked } }),
    noTrips: () =>
      byId(country.whatif.focusControls.trips)!.props.onChange!({
        target: { checked: true },
      }),
    // A question of the questionnaire, asked here under the date.
    asked: (id: string) => {
      const found = elements().filter(({ props }) => props.id === id);
      const field = found.filter(({ props }) => props.label).at(-1)?.props;
      return (
        field && {
          label: field.label,
          hint: field.hint,
          value: found.find(({ props }) => props.onChange)!.props.value,
          error: field.error,
        }
      );
    },
    answer: (id: string, value: string) =>
      elements().find(({ props }) => props.id === id && props.onChange)!.props
        .onChange!({
        target: { value, valueAsNumber: Number(value), validity: {} },
      }),
    legends: () =>
      elements()
        .filter(({ type }) => type === 'legend')
        .map(({ props }) => words(props.children)),
    // A box of the country's own and the words beside it.
    option: (id: string) => {
      const box = byId(id)?.props;
      return (
        box && {
          checked: box.checked,
          label: words(
            elements().find(
              ({ type, props }) =>
                type === 'label' &&
                React.Children.toArray(props.children).some(
                  (child) =>
                    React.isValidElement<Props>(child) && child.props.id === id,
                ),
            )!.props.children,
          ),
        }
      );
    },
    choose: (id: string, checked: boolean) =>
      byId(id)!.props.onChange!({ target: { checked } }),
    // A box by the words beside it.
    check: (label: string) =>
      elements()
        .filter(
          ({ type, props }) =>
            type === 'label' && words(props.children) === label,
        )
        .flatMap(({ props }) => React.Children.toArray(props.children))
        .find(
          (child): child is React.ReactElement<Props> =>
            React.isValidElement<Props>(child) && !!child.props.onChange,
        )!.props.onChange!({ target: { checked: true } }),
    // Every date box, with what a screen reader is told is wrong with it.
    dates: () => {
      const all = elements();
      return all
        .filter(({ type, props }) => type === 'input' && props.type === 'date')
        .map(({ props }) => ({
          id: props.id!,
          value: props.value ?? '',
          wrong:
            props['aria-invalid'] &&
            props['aria-describedby']
              ?.split(' ')
              .filter((id) => id.endsWith('-error'))
              .map((id) =>
                words(all.find((one) => one.props.id === id)?.props.children),
              )
              .join(''),
        }));
    },
    // Whether there is a comparison, whose link the page offers.
    compares: () => elements().some(({ type }) => type === ShareLink),
    paragraphs: () =>
      elements()
        .filter(({ type }) => type === 'p')
        .map(({ props }) => words(props.children)),
    // The box on the earnings of the tax years not asked about.
    income: () => {
      const box = byId('whatif-same-income')?.props;
      return (
        box && {
          checked: box.checked,
          text:
            words(byId('whatif-later-income')!.props.children) +
            words(byId('whatif-same-income-hint')!.props.children),
        }
      );
    },
    keepIncome: (checked: boolean) =>
      byId('whatif-same-income')!.props.onChange!({ target: { checked } }),
    press,
    reset: () => press(t('whatif.reset', locale)),
    // The changed answers, as the link beside the comparison carries them.
    draft: linked,
    compared: () => country.run(linked(), 'en'),
  };
}

// Task 293: a link to the date control of the comparison takes the date the
// result page gives there along, in every country.
describe('the date a result page gives is filled in from its link', () => {
  const newZealand: NzDraft = {
    ...nz.createDraft(),
    ...done,
    goals: ['citizenship'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2019-01-01',
      residentVisa: { granted: '2020-01-01', category: 'general' },
      permanentResidentVisa: '2022-02-01',
      trips: [{ departed: '2026-05-01', returned: '2026-10-15' }],
      resident: {
        travel: { currentlyInNz: true },
        citizenship: {
          fullCapacity: true,
          character: 'clear',
          foreignPoliceEvidence: 'not-requested',
          understandsResponsibilities: true,
          english: 'evidenced',
          residenceIntent: 'nz-or-realm',
          identityDocumentsAndWitness: true,
          oath: 'willing',
          presenceException: 'none',
          feeCategory: 'standard',
        },
      },
      common: { requiredFeePaid: true },
    },
  };
  const unitedStates: UsDraft = {
    ...us.createDraft(),
    ...done,
    pathway: 'US-SPOUSE',
    scope: ['US-SPOUSE'],
    dateOfBirth: '1990-05-01',
    permanentResident: '2024-09-01',
    marriage: { married: '2023-06-01', spouseCitizenSince: '2015-01-01' },
    stateResidenceFrom: '2024-10-01',
    trips: [],
  };
  const canada: CanadaDraft = {
    ...ca.createDraft(),
    ...done,
    goals: ['CA-CITIZENSHIP'],
    answers: {
      dateOfBirth: '1990-01-01',
      permanentResident: '2024-06-01',
      trips: [],
      temporaryPeriods: [],
      residence: {
        prStatus: 'valid',
        citizenshipDays: { credits: [], exclusions: [] },
      },
    },
  };
  const naturalising: GermanyDraft = {
    ...de.createDraft(),
    ...done,
    routes: ['R07'],
    firstEntry: '2023-01-02',
    permits: [{ kind: 'skilled', from: '2023-01-02' }],
    trips: [],
  };
  const family: IrelandDraft = {
    ...ireland,
    pathways: ['IE-STAMP4-INDEPENDENT-FAMILY', 'IE-STAMP5'],
  };
  const unionCitizen: SpainDraft = {
    ...es.createDraft(),
    ...done,
    targets: ['U'],
    timeRecordsComplete: true,
    trips: [],
    freeMovement: {
      person: 'eu-eea-swiss',
      residenceFrom: '2023-01-01',
      history: [{ from: '2023-01-01', basis: 'employment', documented: true }],
      trips: [],
      noExecutedExpulsion: true,
      noOfficialRestriction: true,
    },
  };
  function filled<D extends CountryDraft, K>(
    country: CountryModule<D, K>,
    draft: D,
  ) {
    const pathways = country
      .run(draft, 'en')
      .columns.flatMap((column) => column.pathways);
    const assessment = pathways.find(
      ({ id, status, checks, earliestDate, timeEarliestDate }) =>
        (earliestDate ?? timeEarliestDate ?? '') > simulationDate &&
        (status === 'FUTURE' ||
          checks.some(
            (check) =>
              check.status !== 'MET' &&
              country.whatif.focusForRule(check.id, id) === 'date',
          )),
    )!;
    const control = (target?: WhatIfTarget) =>
      renderToStaticMarkup(
        <WhatIfView country={country} draft={draft} target={target} />,
      ).match(
        new RegExp(
          `id="${country.whatif.focusControls.date}"[^>]* value="(.*?)"`,
        ),
      )?.[1];
    return [
      assessment.earliestDate ?? assessment.timeEarliestDate,
      control({ focus: 'date', assessment }),
      // Opened in a new tab, it does not know what was clicked.
      control({ focus: 'date' }),
      control({ focus: 'trips', assessment }),
      control(),
    ];
  }
  test.each<[string, () => (string | undefined)[], string]>([
    ['Australia', () => filled(au, australia), '2027-06-01'],
    ['Canada', () => filled(ca, canada), '2027-06-01'],
    ['Germany', () => filled(de, naturalising), '2028-01-02'],
    ['Greece', () => filled(gr, greece), '2029-03-01'],
    ['Ireland', () => filled(ie, ireland), '2029-03-02'],
    // The first pathway, with a gap on the date too, gives none to go to.
    [
      'Ireland, after a family with no date of its own',
      () => filled(ie, family),
      '2032-03-01',
    ],
    ['Japan', () => filled(jp, japan), '2029-03-01'],
    ['Malaysia', () => filled(my, malaysia), '2029-03-01'],
    ['New Zealand', () => filled(nz, newZealand), '2027-06-12'],
    ['Portugal', () => filled(pt, portugal), '2029-03-02'],
    ['Spain', () => filled(es, unionCitizen), '2028-01-01'],
    ['the United States', () => filled(us, unitedStates), '2027-06-03'],
  ])('%s', (_, dates, date) => {
    expect(dates()).toEqual([date, date, date, simulationDate, simulationDate]);
  });
});

test('the checkbox shows after the date on the card, ticked, and a reset brings that back', () => {
  const page = open(pt, portugal);
  expect(page.box()).toBeUndefined();
  page.move(to);
  expect(page.box()).toBeUndefined();
  page.move('2029-03-02');
  expect(page.box()?.checked).toBe(true);
  expect(page.text()).toBe(
    '所选日期晚于问卷里最后一份许可或签证的到期日（2028-01-31）。',
  );
  expect(statuses(page.compared())).toEqual(['MET']);

  page.tick(false);
  expect(page.box()?.checked).toBe(false);
  expect(statuses(page.compared())).toContain('NOT_MET');
  // The answer stays while another date is tried.
  page.move(simulationDate);
  expect(page.box()).toBeUndefined();
  page.move('2029-03-02');
  expect(page.box()?.checked).toBe(false);

  page.reset();
  expect(page.box()).toBeUndefined();
  page.move('2029-03-02');
  expect(page.box()?.checked).toBe(true);
});

const after = '2028-06-01';
const golden = {
  kind: 'golden-visa' as const,
  from: '2025-01-10',
  to: '2027-01-09',
};
const investor = (patch: Partial<PortugalDraft>): PortugalDraft => ({
  ...portugal,
  targets: ['permanent', 'investment'],
  permits: [{ ...golden, from: '2023-01-10', to: '2025-01-09' }, golden],
  investment: { operation: 'renew' },
  ...patch,
});

test.each([
  [
    'Portugal, expired before the original date',
    () =>
      open(pt, {
        ...portugal,
        permits: [{ kind: 'temporary', from, to: '2026-12-23' }],
      }),
  ],
  [
    'Portugal, a residence visa',
    () => open(pt, { ...portugal, permits: [{ kind: 'visa', from, to }] }),
  ],
  [
    'Portugal, a golden visa whose days are past making up',
    () =>
      open(
        pt,
        investor({
          trips: [{ departed: '2024-01-12', returned: '2026-02-01' }],
        }),
      ),
  ],
  [
    'Portugal, a golden visa whose investment is given up',
    () =>
      open(
        pt,
        investor({ investment: { operation: 'renew', maintenance: 'ended' } }),
      ),
  ],
  [
    'Spain, a study stay',
    () =>
      open(es, {
        ...spain,
        permits: [{ from, to, study: true }],
        residence: {},
      }),
  ],
  [
    'Greece, a national visa',
    () => open(gr, { ...greece, permits: [{ kind: 'temporary', from, to }] }),
  ],
  [
    'Germany, a job-seeking permit',
    () =>
      open(de, {
        ...germany,
        routes: ['R01'],
        permits: [{ kind: 'job-seeking', from: '2026-10-01', to }],
        mobility: {},
      }),
  ],
  [
    'Ireland, a student permission',
    () =>
      open(ie, {
        ...ireland,
        pathways: ['IE-NATURALISATION'],
        permissions: [{ kind: 'student', from, to }],
      }),
  ],
  [
    'Australia, a graduate visa',
    () => open(au, { ...australia, visas: [{ subclass: '485', from, to }] }),
  ],
  [
    'Australia, a Hong Kong stream',
    () => open(au, { ...australia, pathway: 'AU-191-HK' }),
  ],
])('no checkbox for %s', (_, start) => {
  const page = start();
  page.move(after);
  expect(page.box()).toBeUndefined();
});

test.each([
  [
    'Spain',
    () =>
      open(es, {
        ...spain,
        residence: {
          periods: [
            { from, to: '2028-03-31', territory: 'spain', kind: 'residence' },
          ],
        },
      }),
  ],
  [
    'Ireland',
    () =>
      open(ie, {
        ...ireland,
        ltr: {
          registeredPeriods: [
            { from, to: '2028-03-31', basis: 'gep', evidence: true },
          ],
        },
      }),
  ],
  [
    'Greece',
    () =>
      open(gr, {
        ...greece,
        blueCardMobility: {
          greekBlueCardFrom: from,
          greekBlueCardThrough: '2028-03-31',
        },
      }),
  ],
])(
  '%s: two records that end on different days name the days passed',
  (_, start) => {
    const page = start();
    page.move('2028-02-15');
    expect(page.text()).toBe(
      '所选日期晚于问卷里最后一份许可或签证的到期日（2028-01-31）。',
    );
    page.move('2029-04-02');
    expect(page.text()).toBe(
      '问卷里有两份许可记录，所选日期晚于各自最后一份的到期日（2028-01-31、2028-03-31）。',
    );
    // Both are renewed.
    expect(statuses(page.compared())).toEqual(['MET']);
  },
);

/** A condition ticked and unticked, by id. */
const both = <D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  draft: D,
  date: string,
  id: string,
) =>
  [true, false].map(
    (renewed) =>
      checks(compare(country, draft, date, renewed).result).find(
        (check) => check.id === id,
      )?.status,
  );

describe('two records out of step: the last card of each is the one renewed', () => {
  test('Ireland: a registration that does not count after the one that does', () => {
    const draft: IrelandDraft = {
      ...ireland,
      pathways: ['IE-LTR-PRINCIPAL'],
      ltr: {
        registeredPeriods: [
          { from: '2024-03-02', to, basis: 'gep', evidence: true },
          { from: '2028-02-01', to: '2029-12-31', basis: 'ict' },
        ],
      },
    };
    expect(ie.run(draft, 'en').renewedCards).toEqual([{ to }]);
    expect(both(ie, draft, '2029-03-02', 'IE-C01')).toEqual([
      'NOT_MET',
      'NOT_MET',
    ]);
  });

  test('Spain: residence in another Member State after the Spanish permit', () => {
    const draft: SpainDraft = {
      ...spain,
      residence: {
        periods: [
          { from, to, territory: 'spain', kind: 'residence' },
          {
            from: '2028-02-01',
            to: '2030-01-31',
            territory: 'other-eu',
            kind: 'residence',
          },
        ],
      },
    };
    expect(both(es, draft, '2029-03-01', 'ES-L01')).toEqual(['MET', 'NOT_MET']);
    expect(both(es, draft, '2029-03-01', 'ES-E01')).toEqual([
      'NOT_MET',
      'NOT_MET',
    ]);
  });

  test('Spain: temporary protection within an ordinary permit', () => {
    // The permit goes on after the protection, and is the one renewed.
    const own = { from: '2021-09-01', to: '2027-08-31' };
    const protection = { from: '2022-03-10', to: '2027-03-04' };
    const draft: SpainDraft = {
      ...spain,
      permits: [
        { ...own, study: false },
        { ...protection, study: false, temporaryProtection: true },
      ],
      residence: {
        periods: [
          { ...own, territory: 'spain', kind: 'residence' },
          {
            ...protection,
            territory: 'spain',
            kind: 'temporary-protection',
          },
        ],
      },
    };
    expect(es.run(draft, 'en').renewedCards).toEqual([{ to: own.to }]);
    expect(both(es, draft, '2028-06-01', 'ES-L01')).toEqual(['MET', 'UNKNOWN']);
    expect(both(es, draft, '2032-06-01', 'ES-E01')).toEqual(['MET', 'UNKNOWN']);
  });

  // They replace no card, so the one before them is still the last.
  test.each([
    [
      'Portugal, a residence visa',
      () =>
        both(
          pt,
          {
            ...portugal,
            permits: [
              ...portugal.permits!,
              { kind: 'visa', from: '2026-06-01', to: '2026-09-30' },
            ],
          },
          '2029-03-02',
          'PT-B01',
        ),
    ],
    [
      'Spain, a wait for protection',
      () =>
        both(
          es,
          {
            ...spain,
            residence: {
              periods: [
                { from, to, territory: 'spain', kind: 'residence' },
                { from: '2026-06-01', territory: 'spain', kind: 'asylum-wait' },
              ],
            },
          },
          '2029-03-01',
          'ES-E01',
        ),
    ],
    [
      'Ireland, a stay in Northern Ireland',
      () =>
        both(
          ie,
          {
            ...ireland,
            pathways: ['IE-NATURALISATION'],
            permissions: [
              { kind: 'stamp4', from, to },
              { kind: 'ni-residence', from: '2026-06-01', to: '2026-06-30' },
            ],
          },
          '2029-04-02',
          'IE-NAT-CONTINUOUS',
        ),
    ],
    [
      'Malaysia, a UNHCR card',
      () =>
        both(
          my,
          {
            ...malaysia,
            passes: [
              { kind: 'employment', from, to },
              { kind: 'unhcr', from: '2026-06-01', to: '2026-12-31' },
            ],
          },
          '2029-03-01',
          'my.pr.qualifying-pass',
        ),
    ],
  ])('%s after the card', (_, run) => {
    expect(run()).toEqual(['MET', 'NOT_MET']);
  });
});

describe('the date of the renewed card entered in another answer', () => {
  const date = '2029-06-01';

  test.each<[string, Partial<GreeceDraft>]>([
    [
      'GR-WORK',
      { currentCardExpiresOn: to, work: { permit: 'E1', stage: 'renewal' } },
    ],
    [
      'GR-FAMILY-TCN',
      { currentCardExpiresOn: to, familyTcn: { stage: 'renewal' } },
    ],
    [
      'GR-LONG-TERM',
      { currentCardExpiresOn: to, longTerm: { stage: 'renewal' } },
    ],
    [
      'GR-TEN-YEAR',
      {
        tenYear: { stage: 'renewal', basis: 'residence', cardExpiresOn: to },
      },
    ],
    [
      'GR-GREEK-FAMILY-PR',
      { greekFamily: { stage: 'renewal', priorCardExpiry: to } },
    ],
  ])('%s: the renewal is not late', (pathway, patch) => {
    const draft: GreeceDraft = {
      ...greece,
      longTerm: undefined,
      pathways: [pathway as GreeceDraft['pathways'][number]],
      ...patch,
    };
    expect(both(gr, draft, date, 'C-07-window')).toEqual([
      'UNKNOWN',
      'NOT_MET',
    ]);
  });

  const texts = (result: CountryResult) =>
    checks(result).map(({ explanation }) => explanation);

  test('GR-EU-FAMILY-PR: no fine for filing late', () => {
    const draft: GreeceDraft = {
      ...greece,
      longTerm: undefined,
      pathways: ['GR-EU-FAMILY-PR'],
      euFamily: { stage: 'permanent', priorCardExpiry: to },
    };
    const fined = (renewed: boolean) =>
      texts(compare(gr, draft, date, renewed).result).some((text) =>
        text.includes('Late fine'),
      );
    expect([true, false].map(fined)).toEqual([false, true]);
  });

  test('the box shows for a date entered only there', () => {
    const work = open(gr, {
      ...greece,
      longTerm: undefined,
      pathways: ['GR-WORK'],
      permits: [{ kind: 'regular', from }],
      currentCardExpiresOn: to,
      work: { permit: 'E1', stage: 'renewal' },
    });
    work.move(date);
    expect(work.text()).toContain(`（${to}）`);
    const status = (id: string, page: { compared: () => CountryResult }) =>
      checks(page.compared()).find((check) => check.id === id)?.status;
    expect(status('C-07-window', work)).toBe('UNKNOWN');
    work.tick(false);
    expect(status('C-07-window', work)).toBe('NOT_MET');

    const family = open(ie, {
      ...ireland,
      pathways: ['IE-EU-PERMANENT'],
      ltr: undefined,
      eu: {
        role: 'family',
        nonEuFamily: true,
        document: { currentCardExpiresOn: to },
      },
    });
    family.move(date);
    expect(family.box()?.checked).toBe(true);
    expect(status('IE-D06', family)).toBe('UNKNOWN');
  });

  test('the prompt does not ask again for a date already entered', () => {
    const known = 'the date on the new one is not known yet';
    const investment: GreeceDraft = {
      ...greece,
      pathways: ['GR-GOLDEN-VISA'],
      permits: [{ kind: 'investor', from, to }],
      currentCardExpiresOn: to,
      goldenVisa: { stage: 'renewal', retainsInvestment: true },
    };
    for (const result of [
      compare(gr, investment, date).result,
      compare(pt, investor({ targets: ['investment'] }), after).result,
    ])
      expect(texts(result).some((text) => text.includes(known))).toBe(true);
  });

  test('Ireland: the registrations of a dependant and of the principal', () => {
    // Sixty months together are complete on 2029-03-02.
    const draft: IrelandDraft = {
      ...ireland,
      pathways: ['IE-LTR-FAMILY'],
      currentLocation: 'state',
      ltr: {
        validPermission: true,
        family: {
          eligibleDependentRelationship: true,
          principalHoldsLtr: true,
          principalQualifyingPeriods: [{ from: '2020-01-01', to }],
          dependentRegisteredPeriods: [
            {
              from: '2024-03-02',
              to,
              dependentResidenceEvidence: {
                from: '2024-03-02',
                to,
                starts: '2024-03-02',
              },
            },
          ],
        },
      },
    };
    expect(both(ie, draft, '2029-03-02', 'IE-C07')).toEqual(['MET', 'NOT_MET']);
  });

  test('Ireland: the IRP and the card held under EU or WA rights', () => {
    const held: IrelandDraft['eu'] = {
      role: 'family',
      nonEuFamily: true,
      document: { inState: true, currentCardExpiresOn: to },
    };
    const draft: IrelandDraft = {
      ...ireland,
      pathways: ['IE-NATURALISATION', 'IE-EU-PERMANENT', 'IE-WA-PERMANENT'],
      permissions: [{ kind: 'stamp4-eufam', from, to }],
      registration: { irpExpiresOn: to },
      eu: held,
      wa: held,
    };
    for (const id of ['IE-D06', 'IE-E03'])
      expect(both(ie, draft, date, id), id).toEqual(['UNKNOWN', 'NOT_MET']);
    // An application made in time was made on the card held then.
    const filed: IrelandDraft = {
      ...draft,
      eu: {
        ...held,
        document: {
          ...held.document,
          filedOn: '2026-12-01',
          identityAndResidenceEvidence: true,
          addressAndStatusNotified: true,
          prolongedAbsenceNotified: true,
        },
      },
    };
    expect(both(ie, filed, date, 'IE-D06')).toEqual(['MET', 'MET']);
    const irp = (irpExpiresOn: string, renewed = [{ to }]) =>
      ie.whatif.apply(
        draft,
        { ...ie.whatif.initial(draft), simulationDate: date, irpExpiresOn },
        renewed,
      ).registration?.irpExpiresOn;
    expect(irp(to)).toBeUndefined();
    expect(irp(to, [])).toBe(to);
    // The date of the new IRP, entered beside the comparison, is kept.
    expect(irp('2031-01-31')).toBe('2031-01-31');
  });

  test('Ireland: the IRP is a card of its own, also where only it has a date', () => {
    // Changing permission in the State as the spouse of an Irish citizen.
    const draft: IrelandDraft = {
      ...ie.createDraft(),
      ...done,
      pathways: ['IE-STAMP4-IRISH-FAMILY'],
      currentLocation: 'state',
      permissions: [{ kind: 'stamp3', from }],
      trips: [],
      registration: { validPermission: true, irpExpiresOn: to },
      family: {
        relationship: 'spouse',
        sponsorIrish: true,
        sponsorLawfulAndResident: true,
        livingTogether: true,
        application: {
          channel: 'spouse-in-state',
          entryOrConversionValid: true,
          addressEvidence: true,
          familyEvidenceComplete: true,
          applicantCharacter: { record: 'none', disclosed: true },
        },
      },
    };
    const held = ({ compared }: { compared: () => CountryResult }) =>
      checks(compared())
        .filter(({ id }) => id === 'IE-B14' || id === 'IE-B21')
        .map(({ status }) => status);
    const page = open(ie, draft);
    expect(held(page)).toEqual(['MET', 'MET']);
    page.move(to);
    expect(page.box()).toBeUndefined();
    page.move(date);
    expect(page.box()?.checked).toBe(true);
    expect(page.text()).toBe(
      '所选日期晚于问卷里最后一份许可或签证的到期日（2028-01-31）。',
    );
    expect(held(page)).toEqual(['MET', 'MET']);
    page.tick(false);
    expect(held(page)).toEqual(['UNKNOWN', 'UNKNOWN']);

    const cards = (patch: Partial<IrelandDraft>) =>
      irelandMachine.run({ ...draft, ...patch }, 'en', simulationDate)
        .renewedCards;
    expect(cards({})).toEqual([{ to }]);
    // The permission can end on another day.
    expect(
      cards({ permissions: [{ kind: 'stamp3', from, to: '2028-06-30' }] }),
    ).toEqual([{ to }, { to: '2028-06-30' }]);
    // A student permission is not renewed, nor is an IRP that has expired.
    expect(cards({ permissions: [{ kind: 'student', from }] })).toBeUndefined();
    expect(
      cards({ registration: { irpExpiresOn: '2026-12-23' } }),
    ).toBeUndefined();
    // Naturalisation does not read it.
    expect(cards({ pathways: ['IE-NATURALISATION'] })).toBeUndefined();
  });

  test('Ireland: once the IRP has expired, the comparison says to enter the new one', () => {
    const note = t('ie.whatif.irpPassed');
    const page = open(ie, {
      ...ireland,
      registration: { irpExpiresOn: to },
    });
    page.move(to);
    expect(page.paragraphs()).not.toContain(note);
    page.move(date);
    expect(page.paragraphs()).toContain(note);
    page.answer('ie-whatif-irp', '2031-01-31');
    expect(page.paragraphs()).not.toContain(note);
  });
});

test('a Greek Blue Card that follows a permit is renewed on its own record', () => {
  const draft: GreeceDraft = {
    ...greece,
    permits: [{ kind: 'regular', from, to: '2025-02-28' }],
    blueCardMobility: {
      greekBlueCardFrom: '2025-03-01',
      greekBlueCardThrough: to,
    },
  };
  const time = (renewed: boolean) =>
    statuses(compare(gr, draft, '2029-03-01', renewed).result);
  expect(time(true)).toEqual(['MET']);
  expect(time(false)).not.toContain('MET');
});

test('a golden visa that can be renewed for a time only is renewed to that day', () => {
  // Away for the whole period from 2029-01-10 to 2031-01-09.
  const draft = investor({
    targets: ['permanent', 'naturalisation'],
    permits: [
      { ...golden, from: '2024-01-10', to: '2026-01-09' },
      { ...golden, from: '2026-01-10', to: '2028-01-09' },
    ],
    trips: [{ departed: '2029-01-12', returned: '2031-02-01' }],
  });
  const page = open(pt, draft);
  const [naturalisation, permanent] = pt.run(draft, 'en').columns[0].pathways;
  expect(naturalisation.timeEarliestDate).toBeUndefined();
  expect(permanent.timeEarliestDate).toBe('2029-01-11');
  page.move('2029-01-11');
  const [later, met] = page.compared().columns[0].pathways;
  expect(later.timeEarliestDate).toBeUndefined();
  expect(met.timeStatus).toBe('MET');
  // The result page does not count past the last renewal either.
  page.move('2032-01-09');
  expect(page.box()?.checked).toBe(true);
  page.move('2032-01-10');
  expect(page.box()).toBeUndefined();
});

test('the cards are those the other changes leave to be renewed', () => {
  // Two years away are past making up, until no trips are assumed.
  const visa = open(
    pt,
    investor({ trips: [{ departed: '2024-01-12', returned: '2026-02-01' }] }),
  );
  visa.move('2028-01-11');
  expect(visa.box()).toBeUndefined();
  visa.noTrips();
  expect(visa.text()).toContain('（2027-01-09）');
  const permanent = () => visa.compared().columns[0].pathways[0].timeStatus;
  expect(permanent()).toBe('MET');
  visa.tick(false);
  expect(permanent()).not.toBe('MET');

  // More than 6 months away has ended the German permit.
  const permit = open(de, {
    ...germany,
    routes: ['R01'],
    permits: [{ kind: 'skilled', from, to }],
    trips: [{ departed: '2025-01-10', returned: '2025-12-01' }],
    mobility: {},
  });
  permit.move('2029-03-01');
  expect(permit.box()).toBeUndefined();
  permit.noTrips();
  expect(permit.box()?.checked).toBe(true);
});

test('the other changes are assessed on the original date only when there are any', () => {
  const page = open(pt, portugal);
  page.move('2029-03-02');
  const run = vi.spyOn(pt, 'run');
  const runs = () => {
    run.mockClear();
    page.box();
    return run.mock.calls.length;
  };
  const dateOnly = runs();
  page.noTrips();
  expect(runs()).toBe(dateOnly + 1);
});

test('every Australian pathway ends on the compared date as the engine projects it', () => {
  // For the Hong Kong streams a renewed visa does not count: three years from
  // 2025-06-01 are not three years of the visa entered.
  const draft: AustraliaDraft = {
    ...australia,
    pathway: undefined,
    hongKongPassport: true,
    hongKongPrimaryVisaTerms: true,
    regional: { hongKongOnlySince: '2025-06-01' },
  };
  for (const date of ['2027-06-01', '2028-06-01', '2030-06-01'])
    expect(
      compare(au, draft, date).result.columns[0].pathways.map((p) => [
        p.id,
        p.status,
      ]),
    ).toEqual(
      AU_FULL_PATHWAYS.map((id) => [
        id,
        projectAustraliaPathway(draft, id, date).status,
      ]),
    );
});

test('the checkbox says why a renewed visa leaves the Hong Kong streams not met', () => {
  const hint = (pathway: AustraliaDraft['pathway']) => {
    const page = open(au, { ...australia, pathway });
    page.move('2027-06-01');
    return page.hint();
  };
  const why =
    '香港类别只认原来那份签证，续签后不再算，所以勾选后显示为未满足。';
  expect(hint(undefined)).toContain(why);
  expect(hint('AU-186-TRT')).not.toContain(why);
});

// The years are a check of their own in Japan, next to the status held when
// filing. That one is to be confirmed again for another filing date.
describe('Japan: a result date after the end of the status held', () => {
  const date = '2029-03-01';
  const status = japan.permanentResidence.evidence.status!;
  const ending = (expiresOn?: string, answers = {}): JapanDraft => ({
    ...japan,
    permanentResidence: {
      ...japan.permanentResidence,
      evidence: {
        ...japan.permanentResidence.evidence,
        status: { ...status, expiresOn, ...answers },
      },
    },
  });
  const read = (result: CountryResult) =>
    ['jp.pr.continuous-stay', 'jp.pr.lawful-filing-status'].map(
      (id) => checks(result).find((check) => check.id === id)?.status,
    );

  test('the status is not lost there while it is taken as renewed, as with no end entered', () => {
    const before = jp.run(japan, 'en');
    expect(before.columns[0].pathways[0].timeEarliestDate).toBe(date);
    expect(before.renewedCards).toEqual([{ to }]);
    expect(read(before)).toEqual(['NOT_MET', 'MET']);
    const { result } = compare(jp, japan, date);
    expect(read(result)).toEqual(['MET', 'UNKNOWN']);
    expect(result).toEqual(compare(jp, ending(), date).result);
  });

  test('it is lost there on the end entered, as before', () => {
    expect(read(compare(jp, japan, date, false).result)).toEqual([
      'MET',
      'NOT_MET',
    ]);
  });

  test('is the same on the result page the comparison links to', () => {
    const { after, result } = compare(jp, japan, date);
    expect(
      readPageResult(jp, 'en', encodeDraft(jp, { ...after, completed: true }))
        .result,
    ).toEqual(result);
  });

  test('is what the state machine reads for the date, and it names the same end', () => {
    const run = japanMachine.run(japan, 'en', simulationDate);
    expect(run.columns[0].pathways[0].dates).toMatchObject([
      { date, writeBack: true, blockedBy: [] },
    ]);
    expect(run.renewedCards).toEqual([{ to }]);
  });

  test('the checkbox shows on a later filing date, also for a renewal still pending', () => {
    const page = open(jp, japan);
    page.move(to);
    expect(page.box()).toBeUndefined();
    page.move(date);
    expect(page.box()?.checked).toBe(true);
    // In the words of that questionnaire.
    expect(page.text()).toBe(
      '所选日期晚于问卷里填写的在留期限届满日（2028-01-31）。',
    );
    expect(read(page.compared())).toEqual(['MET', 'UNKNOWN']);
    page.tick(false);
    expect(read(page.compared())).toEqual(['MET', 'NOT_MET']);

    // Ended before the original date, which is not asked about.
    const pending = open(
      jp,
      ending('2026-11-30', { timelyRenewalPending: true }),
    );
    expect(pending.box()).toBeUndefined();
    pending.move(date);
    expect(pending.box()?.checked).toBe(true);
    expect(read(pending.compared())).toEqual(['MET', 'UNKNOWN']);
  });
});

describe('United Kingdom: a result date after the last permission', () => {
  const grant = (
    route: ImmigrationEpisode['route'],
    validFrom = from,
    validTo = to,
  ): ImmigrationEpisode => ({ route, role: 'MAIN', validFrom, validTo });
  const person = (
    episodes: ImmigrationEpisode[],
    patch: Partial<PersonTimeline> = {},
  ): PersonTimeline => ({
    ...uk.createDraft().timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'CHN',
    episodes,
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
    ...patch,
  });
  const screening: Draft['screening'] = {
    criminality: 'no',
    breach: 'no',
    debt: 'no',
  };
  const applicant = (timeline: PersonTimeline): Draft => ({
    ...uk.createDraft(),
    ...done,
    screening,
    timeline,
  });
  const bno = applicant(person([grant('HONG_KONG_BNO')]));
  const partner: Draft = {
    ...applicant(
      person(
        [
          {
            ...grant('HONG_KONG_BNO'),
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
          },
        ],
        { relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' }] },
      ),
    ),
    principal: person([grant('HONG_KONG_BNO', from, '2028-03-31')]),
    principalScreening: screening,
    principalCompleted: true,
  };
  const talent = {
    globalTalentEndorsement: 'ARTS_COUNCIL_ENGLAND',
    globalTalentCriteria: 'EXCEPTIONAL_TALENT',
  } as const;
  const talentPartner: Draft = {
    ...partner,
    timeline: {
      ...partner.timeline,
      episodes: partner.timeline.episodes.map((episode) => ({
        ...episode,
        route: 'GLOBAL_TALENT',
      })),
    },
    principal: person([
      { ...grant('GLOBAL_TALENT', from, '2028-03-31'), ...talent },
    ]),
  };
  const law = (result: CountryResult) => result.columns[0].pathways[0];

  /** The answers as they come out of a share link. */
  const throughLink = (draft: Draft) =>
    decodeDraft(uk, encodeDraft(uk, draft))!;

  /** One step of the questionnaire, its answers kept between renders. */
  const questionnaire = (draft: Draft, step: Partial<Draft> = { step: 8 }) => {
    let state: Draft = { ...draft, ...step, completed: false };
    vi.spyOn(React, 'useReducer').mockImplementation(((
      reducer: typeof draftReducer,
    ) => [
      state,
      (action: Parameters<typeof draftReducer>[1]) => {
        state = reducer(state, action);
      },
    ]) as unknown as typeof React.useReducer);
    let kit!: FormKit;
    function Probe() {
      kit = useFormKit();
      const Step = { 0: BasicStep, 4: IncomeStep }[kit.active.step] ?? DateStep;
      return <Step form={kit} />;
    }
    const html = () => renderToStaticMarkup(<Probe />);
    const form = () => {
      html();
      return kit;
    };
    const find = (
      node: React.ReactNode,
      id: string,
    ): React.ReactElement<Props> | undefined => {
      for (const child of React.Children.toArray(node)) {
        if (!React.isValidElement<Props>(child)) continue;
        if (child.props.id === id && child.props.onChange) return child;
        const { type, props } = child;
        const inside = find(
          typeof type === 'function' && /^SkilledWorker/.test(type.name)
            ? (type as (props: Props) => React.ReactNode)(props)
            : props.children,
          id,
        );
        if (inside) return inside;
      }
    };
    return {
      html,
      form,
      pick: (id: string, value: string) =>
        find(
          form().active.step === 4
            ? IncomeStep({ form: kit })
            : DatedFields({ form: kit }),
          id,
        )!.props.onChange!({ target: { value } }),
      // The option selected.
      chosen: (id: string) =>
        html().match(
          new RegExp(`id="${id}".*?<option value="(\\w*)" selected`),
        )?.[1],
      submit: () => {
        form().submit({ preventDefault: () => {} } as React.FormEvent);
        return state;
      },
    };
  };

  test.each([
    ['BN(O)', bno, '2029-02-01', 'CL-HKBNO-RESIDENCE-5Y'],
    [
      'BN(O), counting the route before it',
      applicant(
        person([
          grant('SKILLED_WORKER', '2023-09-01', '2025-02-28'),
          grant('HONG_KONG_BNO', '2025-03-01', '2027-08-31'),
        ]),
      ),
      '2028-08-04',
      'CL-HKBNO-RESIDENCE-5Y',
    ],
    [
      'BN(O), exempt from English at 65',
      applicant(
        person([grant('HONG_KONG_BNO')], {
          dateOfBirth: '1965-10-10',
          english: { cefrLevel: 'A2' },
        }),
      ),
      '2030-10-10',
      'CL-HKBNO-RESIDENCE-5Y',
    ],
    // The ten years can be complete up to 28 days after applying.
    [
      'Long Residence',
      applicant(
        person([
          grant('STUDENT', '2019-04-16', '2025-01-24'),
          grant('HONG_KONG_BNO', '2025-01-25', '2027-01-16'),
        ]),
      ),
      '2029-03-19',
      'CL-LR-RESIDENCE-10Y',
    ],
    [
      'a BN(O) partner on their own five years',
      partner,
      '2029-02-01',
      'CL-HKBNO-RESIDENCE-5Y',
    ],
    [
      'a Global Talent partner with the principal',
      talentPartner,
      '2029-02-01',
      'CL-GT-DEPENDANT',
    ],
  ])(
    '%s: the same route is met there while the permission is taken as renewed',
    (_, draft, date, period) => {
      const expected = law(uk.run(draft, 'en'));
      expect(expected.earliestDate).toBe(date);
      expect(expected.decidedBy).toContain(period);
      const { after, result } = compare(uk, draft, date);
      expect(law(result)).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
        decidedBy: expected.decidedBy,
      });
      expect(
        readPageResult(uk, 'en', encodeDraft(uk, { ...after, completed: true }))
          .result,
      ).toEqual(result);

      // As before: no permission is held on that day.
      const plain = law(compare(uk, draft, date, false).result);
      expect(plain.status).toBe('INSUFFICIENT_INFORMATION');
      expect(plain.checks[0]).toMatchObject({
        id: 'CL-SCOPE',
        status: 'UNKNOWN',
      });
    },
  );

  test('the end assumed for it does not move the date', () => {
    // The five years can be complete up to 28 days after applying, so an end
    // a year after 2028-02-05 would come before that.
    const ancestry = applicant(person([grant('UK_ANCESTRY')]));
    for (const date of ['2028-02-01', '2028-02-05', '2029-01-31'])
      expect(law(compare(uk, ancestry, date).result).earliestDate, date).toBe(
        '2029-02-01',
      );
    // Back from a long trip in 2028, the ten years end more than 11 years
    // after the date compared.
    const away = applicant(
      person(
        [
          {
            ...grant('SKILLED_WORKER', from, '2027-02-02'),
            socCode: '2134',
            salary: 25000,
          },
        ],
        { absences: [{ from: '2026-12-26', to: '2028-02-19' }] },
      ),
    );
    for (const result of [
      uk.run(away, 'en'),
      compare(uk, away, '2027-02-03').result,
    ])
      expect(law(result)).toMatchObject({
        earliestDate: '2038-01-22',
        pathwayYears: 10,
      });
  });

  test('the end entered still tells whether that permission covers a return', () => {
    // A care worker abroad when it ran out has ten years to complete, not the
    // five of the transitional arrangement (SW 21.2(a)).
    const carer = applicant(
      person(
        [
          {
            ...grant('SKILLED_WORKER', '2022-03-24', '2027-09-20'),
            socCode: '6136',
            salary: 38519,
          },
        ],
        { absences: [{ from: '2026-12-17', to: '2028-01-30' }] },
      ),
    );
    const { earliestDate, pathwayYears } = law(uk.run(carer, 'en'));
    expect([earliestDate, pathwayYears]).toEqual(['2038-01-02', 10]);
    for (const date of ['2033-06-01', '2034-06-01', '2038-01-02']) {
      const { after, result } = compare(uk, carer, date);
      expect(law(result), date).toMatchObject({ earliestDate, pathwayYears });
      expect(
        readPageResult(uk, 'en', encodeDraft(uk, { ...after, completed: true }))
          .result,
      ).toEqual(result);
    }
    // Compared once more from that link, it is still the end entered.
    const { after } = compare(uk, carer, '2034-06-01');
    const again = uk.whatif.apply(
      after,
      { ...uk.whatif.initial(after), simulationDate: '2046-01-01' },
      uk.run(after, 'en').renewedCards,
    );
    expect(again.timeline.episodes[0]).toMatchObject({
      validTo: '2066-01-01',
      recordedTo: '2027-09-20',
    });
  });

  test('a new end typed in the questionnaire replaces the one entered before', () => {
    const { after } = compare(uk, partner, '2029-02-01');
    const ends = (draft: Draft) =>
      [draft.timeline, draft.principal!].map(({ episodes: [episode] }) => [
        episode.validTo,
        episode.recordedTo,
      ]);
    expect(ends(after)).toEqual([
      ['2049-02-01', to],
      ['2049-02-01', '2028-03-31'],
    ]);
    const edit = (
      draft: Draft,
      patch: Partial<ImmigrationEpisode>,
      principal?: boolean,
    ) => draftReducer(draft, { type: 'episode', index: 0, patch, principal });
    const typed = { validTo: '2031-01-31' };
    expect(ends(edit(edit(after, typed), typed, true))).toEqual([
      ['2031-01-31', undefined],
      ['2031-01-31', undefined],
    ]);
    // Any other answer leaves it.
    expect(ends(edit(after, { validFrom: '2024-04-01' }))[0]).toEqual([
      '2049-02-01',
      to,
    ]);
    const link = (recordedTo: unknown) =>
      uk.decodeDraft({
        ...after,
        completed: true,
        timeline: {
          ...after.timeline,
          episodes: [{ ...after.timeline.episodes[0], recordedTo }],
        },
      });
    expect(link(to)).toBeDefined();
    expect(link(20280131)).toBeUndefined();
  });

  // Answers for a Skilled Worker on a day before HC 791 applies.
  const worker = (validFrom = '2023-08-01', validTo = '2028-07-03') => ({
    ...grant('SKILLED_WORKER', validFrom, validTo),
    socCode: '2134',
    salary: 60000,
  });
  const main = applicant(person([worker()]));

  test('a Skilled Worker has ten years to complete after the last day for five', () => {
    expect(law(uk.run(main, 'en'))).toMatchObject({
      earliestDate: '2028-07-04',
      pathwayYears: 5,
    });
    const on = (date: string) => law(compare(uk, main, date).result);
    for (const date of ['2028-07-04', '2028-08-29'])
      expect(on(date), date).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
        pathwayYears: 5,
      });
    const late = on('2028-08-30');
    expect(late).toMatchObject({
      status: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2033-07-04',
      pathwayYears: 10,
    });
    expect(
      late.checks.find(({ id }) => id === 'CL-SW-ONE-OFF')?.explanation,
    ).toContain('by 2028-08-29');
  });

  test('a permission ending before HC 791 applies: the same last day on both pages, and the question can be answered', () => {
    const draft = applicant(person([worker('2023-08-01', '2026-12-31')]));
    const window = (result: CountryResult) =>
      law(result).checks.find(({ id }) => id === 'CL-SW-ONE-OFF')!.explanation;
    const last = (text: string) =>
      text.match(
        /the permission entered ends.*\(SW 19\.2\(e\)\(ii\)\(1\)\)/,
      )?.[0];
    const onPage = last(window(uk.run(draft, 'en')));
    expect(onPage).toContain('if it is granted later');
    expect(onPage).toContain('by 2028-08-29');
    const page = open(uk, draft);
    page.move('2028-07-04');
    expect(page.refusal()?.[1]).toBe('no');
    expect(law(page.compared()).status).toBe('LIKELY_ELIGIBLE');
    expect(last(window(page.compared()))).toBe(onPage);
    // A permission granted by then lasts until 2032-05-11 at most.
    page.move('2032-05-11');
    expect(law(page.compared())).toMatchObject({ pathwayYears: 5 });
    page.move('2032-06-01');
    expect(window(page.compared())).toContain('expires by 2032-05-11');
    expect(law(page.compared())).toMatchObject({
      status: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
    });
  });

  test('a care worker with no trips: neither column keeps the five years', () => {
    const carer = applicant(
      person([
        {
          ...worker('2023-03-24', '2027-09-20'),
          socCode: '6136',
          salary: 38519,
        },
      ]),
    );
    const { columns } = compare(uk, carer, '2034-06-01').result;
    const status = (id: string) =>
      columns
        .flatMap(({ pathways }) => pathways[0].checks)
        .find((check) => check.id === id)?.status;
    expect(columns[0].pathways[0]).toMatchObject({
      status: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
    });
    expect(status('CL-SW-FIVE-YEAR')).toBe('NOT_MET');
    expect(status('ES-TRANSITIONAL-CARE-WORKER')).toBe('NOT_MET');
  });

  test('a permission still to start when the questions were answered is not taken as applied for years before, also once it has started', () => {
    // Back from a long trip in the second one, which alone is in the five
    // years then: applied for before 2025-05-12 it cannot have been.
    const care = { socCode: '6136', salary: 38519 };
    const carer = applicant(
      person(
        [
          { ...worker('2024-03-16', '2027-01-14'), ...care },
          { ...worker('2027-01-15', '2032-01-14'), ...care },
        ],
        { absences: [{ from: '2026-02-23', to: '2027-03-23' }] },
      ),
    );
    const rules = (result: CountryResult) =>
      result.columns
        .flatMap(({ pathways }) => pathways[0].checks)
        .filter(({ id }) => /FIVE-YEAR|TRANSITIONAL-CARE/.test(id));
    const statuses = (result: CountryResult) =>
      rules(result).map(({ status }) => status);
    const onPage = uk.run(carer, 'en');
    expect(statuses(onPage)).toEqual(['NOT_MET', 'NOT_MET']);
    const page = open(uk, carer);
    for (const date of ['2028-01-01', '2032-02-24']) {
      page.move(date);
      const result = page.compared();
      expect(statuses(result), date).toEqual(['NOT_MET', 'NOT_MET']);
      for (const { explanation } of rules(result))
        expect(explanation).toContain(
          'had not started on the simulation date of the questionnaire',
        );
    }
    // Its link carries that, until another start is entered.
    const linked = page.draft();
    expect(readPageResult(uk, 'en', encodeDraft(uk, linked)).result).toEqual(
      page.compared(),
    );
    expect(linked.timeline.episodes.map((e) => e.planned)).toEqual([
      undefined,
      true,
    ]);
    const edit = (patch: Partial<ImmigrationEpisode>) =>
      draftReducer(linked, { type: 'episode', index: 1, patch }).timeline
        .episodes[1].planned;
    expect(edit({ salary: 39000 })).toBe(true);
    expect(edit({ validFrom: '2025-01-15' })).toBeUndefined();
    const decode = (planned: unknown) =>
      uk.decodeDraft({
        ...linked,
        timeline: {
          ...linked.timeline,
          episodes: [{ ...linked.timeline.episodes[1], planned }],
        },
      });
    expect(decode(true)).toBeDefined();
    expect(decode('yes')).toBeUndefined();
    // Answered on a day after its start, it is to be confirmed as before.
    expect(
      statuses(uk.run({ ...carer, simulationDate: '2028-01-01' }, 'en')),
    ).toEqual(['UNKNOWN', 'UNKNOWN']);
  });

  describe('a settlement application refused since HC 791 applies', () => {
    const question =
      '2027-01-27 当日或之后递交的 Skilled Worker 定居申请是否被拒过？';
    const assumed = t('whatif.refusalAssumed');
    const answered = (refused?: boolean): Draft => ({
      ...main,
      simulationDate: '2027-03-01',
      timeline: person([worker()], {
        ...(refused !== undefined && {
          skilledWorkerFiveYear: { date: '2027-03-01', refused },
        }),
      }),
    });

    test('is asked here, and none is assumed for a later date, as on the result page', () => {
      const page = open(uk, main);
      expect(page.refusal()).toBeUndefined();
      const { earliestDate, pathwayYears } = law(uk.run(main, 'en'));
      page.move(earliestDate!);
      expect(page.refusal()).toEqual([question, 'no', assumed]);
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate,
        pathwayYears,
      });

      page.refuse('yes');
      expect(page.refusal()).toEqual([question, 'yes', undefined]);
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-07-04',
        pathwayYears: 10,
      });
      page.refuse('unknown');
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.reset();
      expect(page.refusal()).toBeUndefined();
      page.move(earliestDate!);
      expect(page.refusal()).toEqual([question, 'no', assumed]);
      // After the last day to apply, a refusal changes nothing.
      page.move('2028-08-30');
      expect(page.refusal()).toBeUndefined();

      // None can have been decided on the first day, when the questionnaire
      // already asks a care worker its other questions.
      const carer = open(
        uk,
        applicant(
          person([
            {
              ...worker('2021-06-01', '2028-07-03'),
              socCode: '6136',
              salary: 38519,
            },
          ]),
        ),
      );
      carer.move('2027-01-27');
      expect(carer.refusal()).toBeUndefined();
      carer.move('2027-01-28');
      expect(carer.refusal()).toEqual([question, 'no', assumed]);
    });

    test.each([
      ['no', false, 'LIKELY_ELIGIBLE'],
      ['yes', true, 'LIKELY_NOT_ELIGIBLE'],
      // Asked and left open there, the result says it is to be confirmed.
      ['unknown', undefined, 'INSUFFICIENT_INFORMATION'],
    ])(
      'the answer in the questionnaire is brought along: %s',
      (answer, refused, status) => {
        const draft = answered(refused);
        const page = open(uk, draft);
        expect(page.refusal()).toEqual([question, answer, undefined]);
        expect(page.compared()).toEqual(uk.run(draft, 'en'));
        page.move('2028-07-04');
        expect(page.refusal()).toEqual([question, answer, undefined]);
        expect(law(page.compared()).status).toBe(status);
      },
    );

    test('assumed, it is told apart from an answer in the questionnaire and in the next comparison', () => {
      const note = t('swFiveYear.refusedAssumed');
      const chosen = (html: string) =>
        html.match(
          /id="sw-five-year-refused".*?<option value="(\w*)" selected/,
        )?.[1];
      const page = open(uk, main);
      page.move('2028-07-04');
      const linked = throughLink(page.draft());
      const form = questionnaire(linked);
      expect(form.html()).toContain(note);
      expect(chosen(form.html())).toBe('no');

      // Back on the first day and compared again, it is still an assumption.
      form.form().dispatch({ type: 'date', date: simulationDate });
      const again = open(uk, form.submit());
      again.move('2028-07-04');
      expect(again.refusal()).toEqual([question, 'no', assumed]);
      // So it is where that link itself is compared.
      const same = open(uk, linked);
      expect(same.refusal()).toEqual([question, 'no', assumed]);
      expect(same.compared()).toEqual(uk.run(linked, 'en'));

      // An answer of one’s own, in either place, is not.
      const own = questionnaire(linked);
      own.pick('sw-five-year-refused', 'yes');
      own.pick('sw-five-year-refused', 'no');
      expect(own.html()).not.toContain(note);
      expect(chosen(own.html())).toBe('no');
      const answeredThere = open(uk, own.submit());
      expect(answeredThere.refusal()).toEqual([question, 'no', undefined]);
      const here = open(uk, main);
      here.move('2028-07-04');
      here.refuse('yes');
      here.refuse('no');
      expect(here.refusal()).toEqual([question, 'no', undefined]);
      expect(questionnaire(throughLink(here.draft())).html()).not.toContain(
        note,
      );

      const decode = (refused: boolean, refusedAssumed: unknown) =>
        uk.decodeDraft({
          ...linked,
          timeline: {
            ...linked.timeline,
            skilledWorkerFiveYear: {
              date: '2028-07-04',
              refused,
              refusedAssumed,
            },
          },
        });
      expect(decode(false, true)).toBeDefined();
      expect(decode(true, true)).toBeUndefined();
      expect(decode(false, 'yes')).toBeUndefined();
    });

    test('goes with the link, to the question in the questionnaire', () => {
      const page = open(uk, main);
      page.move('2028-07-04');
      for (const answer of ['no', 'yes'] as const) {
        page.refuse(answer);
        const linked = page.draft();
        expect(
          readPageResult(uk, 'en', encodeDraft(uk, linked)).result,
        ).toEqual(page.compared());
        expect(
          skilledWorkerFiveYearQuestions(
            linked.timeline,
            linked.simulationDate,
            linked.screening,
          ),
        ).toMatchObject({
          refused: true,
          confirmed: { refused: answer === 'yes' },
        });
      }
    });
  });

  describe('the questions answered for one date are asked under it', () => {
    const date = '2028-07-04';
    const earnings = 'sw-five-year-care-earnings';
    const carer = (salary: number, patch: Partial<PersonTimeline> = {}) =>
      applicant(person([{ ...worker(), socCode: '6135', salary }], patch));

    test.each([26000, 40000])(
      'a care worker on £%i: the earnings of the year before it',
      (salary) => {
        const draft = carer(salary);
        expect(law(uk.run(draft, 'en'))).toMatchObject({
          earliestDate: date,
          pathwayYears: 5,
        });
        const page = open(uk, draft);
        expect(page.asked(earnings)).toBeUndefined();
        page.move(date);
        // To be confirmed, as the result page says; not taken as met.
        expect(page.asked(earnings)).toMatchObject({
          label: `截至递交日 ${date} 的 12 个月里（自雇的，在递交日前最近一个完整的 financial year 里），你从担保方取得的收入是否至少 £25,000？有产假、病假等无薪或减薪的，先按下面的说明折算，再看是否达到。`,
          // SW 23A.7: may be adjusted, with both ways worked out.
          hint: '按 SW 23A.5–23A.7 计；自雇的，看递交日前最近一个完整的 financial year。这 12 个月内因 Part Suitability SUI 36.1 所列原因（如产假、病假）无薪或减薪的，内政部可以调整要求（SW 23A.7），可以这样估算：合计不超过 3 个月的，只看其余月份，按比例算，例如无薪 2 个月，就看其余 10 个月的收入是否达到 £25,000 的 10/12（约 £20,833）；有任何一次超过 3 个月的，改看第一次这样的缺勤开始那天为止的 12 个月。合计超过 3 个月、但每次都没有超过的，官方没有写怎么算，可以先不选。',
          value: '',
        });
        const premise =
          '结果页按 5 年推算的日期，以下面的情况得到确认为前提；没有回答，5 年这条路线就没有结论。';
        expect(page.paragraphs()).toContain(premise);
        // Neither the refusal, asked above, nor a question for every date.
        for (const id of [
          'sw-five-year-refused',
          'episode-0-row-e-retained-application',
        ])
          expect(page.asked(id), id).toBeUndefined();
        const outcome = () => law(page.compared());
        const basis = () =>
          outcome().checks.find(({ id }) => id === 'CL-SW-FIVE-YEAR')!
            .explanation;
        // SW 23A.5 counts another period for the self-employed.
        const period =
          'earnings from the sponsor in the 12 months to 2028-07-04 (if self-employed, in the last full financial year before that date) reach £25,000';
        expect(outcome().status).toBe('INSUFFICIENT_INFORMATION');
        expect(basis()).toContain(`whether ${period} is to be confirmed`);
        page.answer(earnings, 'yes');
        expect(basis()).toContain(period);
        expect(outcome()).toMatchObject({
          status: 'LIKELY_ELIGIBLE',
          earliestDate: date,
          pathwayYears: 5,
        });
        page.answer(earnings, 'no');
        expect(outcome()).toMatchObject({
          status: 'LIKELY_NOT_ELIGIBLE',
          earliestDate: '2033-07-04',
          pathwayYears: 10,
        });
        page.answer(earnings, '');
        expect(outcome().status).toBe('INSUFFICIENT_INFORMATION');
        // The questionnaire has no result page to refer to.
        const form = questionnaire(throughLink(page.draft())).html();
        expect(form).toContain(`id="${earnings}"`);
        expect(form).not.toContain(premise);
        // Once the last day for five years has passed, it is not asked.
        page.move('2033-07-04');
        expect(page.asked(earnings)).toBeUndefined();
        expect(page.paragraphs()).not.toContain(premise);
        expect(outcome()).toMatchObject({
          status: 'LIKELY_ELIGIBLE',
          pathwayYears: 10,
        });
      },
    );

    test('an answer stays with its filing date, and goes with the link', () => {
      const page = open(uk, carer(40000));
      page.move(date);
      page.answer(earnings, 'yes');
      const linked = throughLink(page.draft());
      expect(uk.run(linked, 'en')).toEqual(page.compared());
      // Twelve other months.
      page.move('2028-08-15');
      expect(page.asked(earnings)?.value).toBe('');
      expect(page.paragraphs()).toContain(
        t('swSettlement.reviewDate').replace('{date}', '2028-08-15'),
      );
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.move(date);
      expect(page.asked(earnings)?.value).toBe('yes');
      expect(page.compared()).toEqual(uk.run(linked, 'en'));
      page.reset();
      page.move(date);
      expect(page.asked(earnings)?.value).toBe('');

      const form = questionnaire(linked);
      expect(form.chosen(earnings)).toBe('yes');
      form.pick(earnings, 'no');
      expect(law(uk.run(form.submit(), 'en')).pathwayYears).toBe(10);

      // One given there for that filing date counts here.
      const known = open(
        uk,
        carer(40000, { skilledWorkerFiveYear: { date, careEarnings: true } }),
      );
      known.move(date);
      expect(known.asked(earnings)?.value).toBe('yes');
      expect(law(known.compared()).status).toBe('LIKELY_ELIGIBLE');
      known.move('2028-08-15');
      expect(known.asked(earnings)?.value).toBe('');
    });

    test('whether a permission was applied for before 2025-05-12 (SW 21.2(a))', () => {
      const draft = applicant(
        person([
          {
            ...worker('2025-06-01', '2030-05-03'),
            socCode: '6135',
            salary: 40000,
          },
        ]),
      );
      const { earliestDate } = law(uk.run(draft, 'en'));
      expect(earliestDate).toBe('2030-05-04');
      const page = open(uk, draft);
      page.move(earliestDate!);
      const applied = 'sw-five-year-applied-before';
      expect(page.asked(applied)).toMatchObject({
        label:
          '最近 5 年内的 Skilled Worker 许可中，是否有一段是在 2025-05-12 之前递交申请获批的？',
        value: '',
      });
      page.answer(applied, 'yes');
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.answer(earnings, 'yes');
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate,
        pathwayYears: 5,
      });
      page.answer(applied, 'no');
      expect(law(page.compared())).toMatchObject({
        earliestDate: '2035-05-04',
        pathwayYears: 10,
      });
    });

    test('a dependant is asked about the principal', () => {
      const child: Draft = {
        ...applicant(
          person(
            [
              {
                ...grant('SKILLED_WORKER', '2023-08-01', '2028-07-03'),
                role: 'DEPENDANT',
                dependantOf: 'PARENT',
              },
            ],
            {
              dateOfBirth: '2015-01-01',
              relationships: [{ type: 'PARENT', otherPartyStatus: 'OTHER' }],
            },
          ),
        ),
        principal: carer(40000, {
          relationships: [{ type: 'CHILD', otherPartyStatus: 'OTHER' }],
        }).timeline,
        principalScreening: screening,
        principalCompleted: true,
      };
      const page = open(uk, child, 'en');
      page.move(date);
      expect(page.asked(earnings)).toBeUndefined();
      expect(page.asked(`principal-${earnings}`)).toMatchObject({
        label: `In the 12 months to the filing date of ${date} (if self-employed, in the last full financial year before it), did you earn at least £25,000 from your sponsor? If you had unpaid absence or reduced pay, such as maternity or sick leave, first adjust for it as set out below.`,
        hint: 'Count earnings as in SW 23A.5–23A.7; if you have been self-employed, those of the last full financial year before the filing date. For unpaid absence or reduced pay in the 12 months for a reason in Part Suitability SUI 36.1, such as maternity or sick leave, the Home Office may adjust the requirement (SW 23A.7). To estimate: for up to 3 months in all, take the other months pro rata, so with 2 unpaid months, check whether you earned 10/12 of £25,000 (about £20,833) in the other 10; if any one absence was longer than 3 months, check the 12 months ending on the day the first such absence started. The rules do not say how to adjust for more than 3 months in all when no single absence was longer than that; you can leave this unanswered.',
      });
      expect(page.paragraphs()).toEqual(
        expect.arrayContaining([
          t('swFiveYear.principal', 'en'),
          'A 5-year date on the result page depends on these being confirmed. Until you answer, the 5-year route has no outcome.',
        ]),
      );
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.answer(`principal-${earnings}`, 'yes');
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
      });
      page.answer(`principal-${earnings}`, 'no');
      expect(law(page.compared()).earliestDate).toBe('2033-07-04');
    });

    test('the evidence of a child born here is confirmed again', () => {
      const child: Draft = {
        ...applicant(
          person(
            [
              {
                ...grant('SKILLED_WORKER', '2025-08-01', '2028-07-03'),
                role: 'DEPENDANT',
                dependantOf: 'PARENT',
              },
            ],
            {
              dateOfBirth: '2024-02-01',
              relationships: [{ type: 'PARENT', otherPartyStatus: 'SETTLED' }],
              absences: [{ from: '2026-11-01', to: '2027-05-01' }],
              skilledWorkerChildBirth: {
                bornInUk: true,
                birthCertificate: true,
                filing: {
                  date: simulationDate,
                  notIndependent: true,
                  care: true,
                  otherParent: 'SETTLED_OR_BRITISH',
                },
              },
            },
          ),
        ),
        principal: person([worker('2020-06-01', '2025-05-31')], {
          settled: { date: '2025-06-01', route: 'SKILLED_WORKER' },
          relationships: [{ type: 'CHILD', otherPartyStatus: 'OTHER' }],
        }),
        principalScreening: screening,
        principalCompleted: true,
      };
      const back = '2027-05-01';
      expect(law(uk.run(child, 'en')).earliestDate).toBe(back);
      const page = open(uk, child);
      page.move(back);
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.answer('sw-child-dependent-life', 'yes');
      page.answer('sw-child-care', 'yes');
      page.answer('sw-child-other-parent', 'SETTLED_OR_BRITISH');
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: back,
      });
      expect(uk.run(throughLink(page.draft()), 'en')).toEqual(page.compared());
      // They were for that day. The answers of the first day are as given.
      page.move('2027-06-01');
      expect(page.asked('sw-child-care')?.value).toBe('');
      page.move(simulationDate);
      expect(page.asked('sw-child-care')?.value).toBe('yes');
      expect(page.compared()).toEqual(uk.run(child, 'en'));
    });

    test('so is that of maintenance on the family route', () => {
      const settles = '2029-02-01';
      const maintained = (earnings: number) =>
        applicant(
          person(
            [
              {
                ...grant(
                  'FAMILY_PARTNER_OR_PARENT',
                  '2024-02-01',
                  '2026-12-31',
                ),
                familyPermission: 'PARTNER_FIVE_YEAR',
              },
            ],
            {
              relationships: [
                { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
              ],
              cashSavings: 0,
              incomeYears: taxYearsBefore(simulationDate).map((taxYear) => ({
                taxYear,
                earnings,
              })),
              partnerSpecifiedBenefit: true,
              familyMaintenance: {
                applicationDate: simulationDate,
                decisionDate: simulationDate,
                adultCoupleWithOnlyChildDependants: true,
                dependentChildren: 0,
                premiumsConfirmed: true,
                weeklyNetIncome: 900,
                cashSavings: 0,
                weeklyHousing: 100,
                weeklyCouncilTax: 20,
                evidence: true,
                accommodation: true,
              },
            },
          ),
        );
      const id = (key: string) => `family-maintenance-${key}`;
      const low = open(uk, maintained(9000));
      expect(law(uk.run(maintained(9000), 'en')).earliestDate).toBe(settles);
      expect(low.asked(id('evidence'))).toBeUndefined();
      low.move(settles);
      expect(low.asked(id('evidence'))?.value).toBe('');
      const error = () => low.asked(id('decisionDate'))?.error;
      expect(error()).toBeUndefined();
      expect(law(low.compared()).status).toBe('POTENTIALLY_ELIGIBLE');
      // As in the questionnaire, the decision cannot come before the
      // application.
      low.answer(id('evidence'), 'yes');
      expect(error()).toBe('benefits.maintenance.decisionBeforeApplication');
      low.answer(id('decisionDate'), '2029-02-15');
      expect(error()).toBeUndefined();
      expect(law(low.compared()).status).toBe('POTENTIALLY_ELIGIBLE');
      // No Income Support rate is known for that day. The two answers still go
      // with the link, back to the questionnaire.
      low.answer(id('accommodation'), 'yes');
      const form = questionnaire(throughLink(low.draft()));
      expect(
        ['evidence', 'accommodation'].map(
          (key) =>
            form.form().timeline.familyMaintenance?.[
              key as 'evidence' | 'accommodation'
            ],
        ),
      ).toEqual([true, true]);
      expect(uk.run(throughLink(low.draft()), 'en')).toEqual(low.compared());

      // With earnings enough by themselves, the accommodation is all it takes.
      const enough = open(uk, maintained(60000));
      enough.move(settles);
      expect(law(enough.compared()).earliestDate).toBeUndefined();
      enough.answer(id('accommodation'), 'yes');
      expect(law(enough.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: settles,
      });
    });
  });

  describe('tax years the questionnaire did not ask about', () => {
    const date = '2029-02-01';
    const last = {
      taxYear: '2025-26',
      earnings: 10000,
      partnerEarnings: 30000,
    };
    const household = (incomeYears: IncomeYear[] = [last]) =>
      applicant(
        person(
          [
            {
              ...grant('FAMILY_PARTNER_OR_PARENT', '2024-02-01', '2026-12-31'),
              familyPermission: 'PARTNER_FIVE_YEAR',
            },
          ],
          {
            relationships: [
              { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
            ],
            cashSavings: 0,
            incomeYears,
          },
        ),
      );
    const met = {
      status: 'LIKELY_ELIGIBLE',
      earliestDate: date,
      pathwayYears: 5,
    };

    test('are taken as the last one it did, the partner’s earnings too, unless unticked', () => {
      const draft = household();
      expect(law(uk.run(draft, 'en')).earliestDate).toBe(date);
      const page = open(uk, draft);
      expect(page.income()).toBeUndefined();
      // Until 6 April the last complete year is still the one asked about.
      page.move('2027-04-05');
      expect(page.income()).toBeUndefined();
      page.move('2027-04-06');
      expect(page.income()?.checked).toBe(true);
      page.move(date);
      expect(page.income()).toMatchObject({
        checked: true,
        text: expect.stringMatching(
          /2025-26 以后的收入，问卷里没有问过。.*结果页推算日期时也是这样假设的。/,
        ),
      });
      expect(law(page.compared())).toMatchObject(met);
      page.keepIncome(false);
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.reset();
      page.move(date);
      expect(page.income()?.checked).toBe(true);
      // One’s own earnings changed here come first; the partner’s stay.
      page.press('£12,571');
      expect(law(page.compared())).toMatchObject(met);
      page.keepIncome(false);
      expect(law(page.compared()).pathwayYears).toBe(10);
    });

    test('are not stored as answers, and the questionnaire says so', () => {
      const page = open(uk, household());
      page.move(date);
      const linked = throughLink(page.draft());
      const row = (taxYear: string) =>
        linked.timeline.incomeYears.find((year) => year.taxYear === taxYear);
      for (const taxYear of ['2026-27', '2027-28'])
        expect(row(taxYear)).toEqual({ taxYear, assumed: last });
      expect(uk.run(linked, 'en')).toEqual(page.compared());
      expect(readPageResult(uk, 'en', encodeDraft(uk, linked)).result).toEqual(
        page.compared(),
      );

      const form = questionnaire(linked, { step: 4 });
      const input = (id: string) =>
        form.html().match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))![0];
      const note = (amount: string) =>
        `比较时当作与 2025-26 相同（£${amount}），不是你填的。`;
      expect(form.html()).toContain(t('income.assumed'));
      for (const [id, amount] of [
        ['2027-28-earnings', '10,000'],
        ['2027-28-partner', '30,000'],
      ]) {
        expect(input(id)).toContain('value=""');
        expect(
          form.html().match(new RegExp(`id="${id}-hint"[^>]*>([^<]*)`))?.[1],
        ).toBe(note(amount));
      }
      expect(input('2025-26-earnings')).toContain('value="10000"');
      // Another date there keeps it, and earnings typed there end it.
      form.form().dispatch({ type: 'date', date: '2029-02-02' });
      expect(form.html()).toContain(note('10,000'));
      form.pick('2025-26-partner', '30001');
      expect(form.html()).not.toContain('What-if');
      expect(form.html()).not.toContain('不是你填的');
      expect(law(uk.run(form.submit(), 'en')).status).toBe(
        'INSUFFICIENT_INFORMATION',
      );

      // Back on the first day there and compared once more, they follow the box.
      const first = questionnaire(linked);
      first.form().dispatch({ type: 'date', date: simulationDate });
      const back = open(uk, first.submit());
      back.move(date);
      expect(back.compared()).toEqual(uk.run(linked, 'en'));
      back.keepIncome(false);
      expect(law(back.compared()).status).toBe('INSUFFICIENT_INFORMATION');

      // Compared again from the link, they carry on.
      const again = open(uk, linked);
      expect(again.income()).toBeUndefined();
      expect(again.compared()).toEqual(uk.run(linked, 'en'));
      again.move('2030-02-01');
      expect(again.income()?.text).toContain('2027-28');
      expect(law(again.compared()).status).toBe('LIKELY_ELIGIBLE');

      const decode = (assumed: unknown) =>
        uk.decodeDraft({
          ...linked,
          timeline: {
            ...linked.timeline,
            incomeYears: [{ taxYear: '2027-28', assumed }],
          },
        });
      expect(decode(last)).toBeDefined();
      expect(decode(null)).toBeUndefined();
      expect(decode({ ...last, earnings: '10000' })).toBeUndefined();
    });

    test('stay blank where the last one was left blank', () => {
      const page = open(
        uk,
        household([{ taxYear: '2025-26' }, { ...last, taxYear: '2024-25' }]),
      );
      page.move(date);
      expect(page.income()).toBeUndefined();
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      expect(JSON.stringify(page.draft())).not.toContain('assumed');
      // Nor is there anything to keep once one’s own are changed here.
      page.press('£50,271');
      expect(page.income()).toBeUndefined();
    });

    test('count as they are where filled in for another date', () => {
      // Without the partner’s, £10,000 is not enough.
      const page = open(
        uk,
        household([last, { taxYear: '2027-28', earnings: 10000 }]),
      );
      page.move(date);
      expect(page.income()?.checked).toBe(true);
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 10,
      });
    });

    test('of a dependant’s principal are taken the same way', () => {
      const principal = household().timeline;
      const child: Draft = {
        ...applicant(
          person(
            [
              {
                ...grant(
                  'FAMILY_PARTNER_OR_PARENT',
                  '2024-02-01',
                  '2026-12-31',
                ),
                role: 'DEPENDANT',
                dependantOf: 'PARENT',
              },
            ],
            {
              dateOfBirth: '2015-01-01',
              relationships: [{ type: 'PARENT', otherPartyStatus: 'OTHER' }],
              incomeYears: [
                { taxYear: '2025-26' },
                { ...last, taxYear: '2024-25' },
              ],
            },
          ),
        ),
        principal: {
          ...principal,
          relationships: [
            ...principal.relationships,
            { type: 'CHILD', otherPartyStatus: 'OTHER' },
          ],
        },
        principalScreening: screening,
        principalCompleted: true,
      };
      const { earliestDate } = law(uk.run(child, 'en'));
      expect(earliestDate).toBe(date);
      const page = open(uk, child);
      page.move(date);
      expect(page.income()?.text).toContain('主申请人的收入也这样看。');
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate,
      });
      const linked = throughLink(page.draft());
      expect(
        questionnaire(linked, { step: 9, principalStep: 4 }).html(),
      ).toContain('不是你填的');
      // The child’s own last year was left blank.
      expect(JSON.stringify(linked.timeline)).not.toContain('assumed');
      page.keepIncome(false);
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
    });
  });

  describe('a partner whose date takes the principal as settled first', () => {
    const family = {
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' } as const],
    };
    const joined = (validTo: string): ImmigrationEpisode => ({
      ...grant('SKILLED_WORKER', '2025-02-01', validTo),
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
    });
    const couple = (
      ownTo: string,
      principal: ImmigrationEpisode[],
      date = simulationDate,
    ): Draft => ({
      ...applicant(person([joined(ownTo)], family)),
      simulationDate: date,
      principal: person(principal, {
        ...family,
        ...(date > '2027-01-27' && {
          skilledWorkerFiveYear: { date, refused: false },
        }),
      }),
      principalScreening: screening,
      principalCompleted: true,
    });
    const date = '2030-01-04';
    const expired = couple('2028-07-03', [worker()]);

    // Renewed after 2027-01-27, neither ends before that date. The principal
    // can apply 28 days before the five years are complete.
    const valid = couple(
      '2032-12-31',
      [worker('2023-08-01', '2027-12-31'), worker('2028-01-01', '2032-12-31')],
      '2028-01-15',
    );

    test.each([
      ['both permissions have run out', expired, '2028-07-04'],
      [
        'only the principal’s has',
        couple('2030-06-30', [worker()]),
        '2028-07-04',
      ],
      ['neither has', valid, '2028-07-04'],
    ])('is met there when %s', (_, draft, settles) => {
      const expected = law(uk.run(draft, 'en'));
      expect(expected).toMatchObject({ earliestDate: date, pathwayYears: 5 });
      const page = open(uk, draft);
      page.move(date);
      expect(page.first()?.checked).toBe(true);
      expect(page.first()?.hint).toContain(`已在 ${settles} 先定居`);
      const result = page.compared();
      expect(law(result)).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
        pathwayYears: 5,
        decidedBy: expected.decidedBy,
      });
      // Its link opens as the same result, which says what it rests on.
      const linked = readPageResult(uk, 'en', encodeDraft(uk, page.draft()));
      expect(linked.result).toEqual(result);
      expect(law(result).summary).toContain(
        `the principal applicant as having settled first, on ${settles}`,
      );
      page.settle(false);
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-07-04',
      });
      expect(law(page.compared()).summary).toBeUndefined();
    });

    test(
      'is still offered while a trip has a clearly mistyped year, from which nothing is worked out',
      within10s(() => {
        const page = open(uk, valid);
        page.move(date);
        page.check(t('whatif.trip', 'zh-CN'));
        page.answer('whatif-trip-from', '2028-03-01');
        for (const typed of ['0002-03-20', '9999-12-31']) {
          page.answer('whatif-trip-to', typed);
          expect(page.first()?.checked).toBe(true);
          expect(page.compares()).toBe(false);
        }
        page.answer('whatif-trip-to', '2028-03-20');
        expect(page.first()?.checked).toBe(true);
        expect(page.compares()).toBe(true);
      }),
    );

    test('is a choice apart from the renewal', () => {
      const page = open(uk, valid);
      page.move('2028-07-03');
      expect(page.first()).toBeUndefined();
      page.move('2028-07-04');
      expect(page.first()?.checked).toBe(true);
      expect(page.box()).toBeUndefined();

      const both = open(uk, expired);
      both.move(date);
      expect(both.box()?.checked).toBe(true);
      both.tick(false);
      expect(both.first()?.checked).toBe(true);
      // No permission of their own is held on that day.
      expect(law(both.compared()).checks[0]).toMatchObject({
        id: 'CL-SCOPE',
        status: 'UNKNOWN',
      });
      both.settle(false);
      both.reset();
      both.move(date);
      expect([both.box()?.checked, both.first()?.checked]).toEqual([
        true,
        true,
      ]);
    });

    test('takes only the time: what the principal has yet to meet stays open, as on the result page', () => {
      const rule = (result: CountryResult) =>
        law(result).checks.find(({ id }) => id === 'CL-SW-PARTNER-5Y')!;
      // The titles after “if the principal applicant’s”, but for the years.
      const open_ = (result: CountryResult) =>
        [
          ...(
            rule(result).explanation.split('principal applicant’s “')[1] ?? ''
          ).matchAll(/(?:^|“)([^”]+)”/g),
        ]
          .map(([, title]) => title)
          .filter((title) => !/continuous/.test(title));
      const { english, lifeInTheUk } = expired.principal!;
      for (const [principal, titles] of [
        [{ english, lifeInTheUk }, []],
        [
          { english: { cefrLevel: 'B1' }, lifeInTheUk },
          ['Settlement English requirement'],
        ],
        [
          { english: undefined, lifeInTheUk: undefined },
          ['Settlement English requirement', 'Pass the Life in the UK test'],
        ],
        [
          {
            english,
            lifeInTheUk,
            episodes: [{ ...worker(), socCode: '6136', salary: 38519 }],
          },
          [
            'Basis and salary for Skilled Worker settlement after 5 years (HC 791)',
          ],
        ],
      ] as const) {
        const draft: Draft = {
          ...expired,
          principal: {
            ...expired.principal!,
            ...(principal as Partial<PersonTimeline>),
          },
        };
        expect(open_(uk.run(draft, 'en'))).toEqual(titles);
        const { result } = compare(uk, draft, date);
        expect(open_(result)).toEqual(titles);
        expect([law(result).status, rule(result).status]).toEqual(
          titles.length
            ? ['INSUFFICIENT_INFORMATION', 'UNKNOWN']
            : ['LIKELY_ELIGIBLE', 'MET'],
        );
      }
    });

    test('is not taken as settled once refused, and a dependant is asked about the principal', () => {
      // Together, on the principal's date.
      const together = open(uk, {
        ...expired,
        timeline: person(
          [{ ...joined('2028-07-03'), validFrom: '2023-08-01' }],
          family,
        ),
      });
      together.move('2028-07-04');
      const asked = [
        '主申请人：2027-01-27 当日或之后递交的 Skilled Worker 定居申请是否被拒过？',
        'no',
        t('whatif.refusalAssumed'),
      ];
      expect(together.refusal()).toEqual(asked);
      expect(law(together.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: '2028-07-04',
      });

      // Taken as settled, the principal was not refused either.
      const page = open(uk, expired);
      page.move(date);
      expect(page.refusal()).toEqual(asked);
      expect(law(page.compared()).status).toBe('LIKELY_ELIGIBLE');
      expect(
        throughLink(page.draft()).principal?.skilledWorkerFiveYear,
      ).toMatchObject({ refused: false, refusedAssumed: true });
      // Not known, that is one more thing to confirm.
      page.refuse('unknown');
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.refuse('yes');
      expect(page.refusal()?.[1]).toBe('yes');
      expect(page.first()).toBeUndefined();
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-07-04',
      });
      page.refuse('no');
      expect(page.first()?.checked).toBe(true);
      expect(law(page.compared()).status).toBe('LIKELY_ELIGIBLE');

      // Asked on the first day already, a refusal ends it from there. The
      // partner’s date does not ask; the answer can still be taken back.
      const asks = open(uk, valid);
      asks.move(date);
      asks.refuse('yes');
      expect(asks.refusal()?.[1]).toBe('yes');
      expect(asks.first()).toBeUndefined();
      asks.refuse('no');
      expect(asks.first()?.checked).toBe(true);
    });

    test('the principal’s other questions are for the application on that day, and can rule it out', () => {
      const id = 'principal-sw-five-year-care-earnings';
      const draft = couple('2028-07-03', [
        { ...worker(), socCode: '6135', salary: 40000 },
      ]);
      const page = open(uk, draft);
      page.move(date);
      expect(page.asked(id)).toMatchObject({
        label: expect.stringMatching(
          /截至递交日 2028-07-04 的 12 个月里（自雇的，.*financial year 里）/,
        ),
        value: '',
      });
      expect(law(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.answer(id, 'yes');
      expect(page.first()?.checked).toBe(true);
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
      });
      // It is the same application, whatever the partner’s date.
      page.move('2031-01-01');
      expect(page.asked(id)?.value).toBe('yes');
      expect(law(page.compared()).status).toBe('LIKELY_ELIGIBLE');
      page.move(date);

      // Its link asks it too, and an answer there does not end the assumption.
      const linked = throughLink(page.draft());
      expect(uk.run(linked, 'en')).toEqual(page.compared());
      const form = questionnaire(linked);
      const result = () =>
        uk.run({ ...form.form().draft, completed: true }, 'en');
      expect(form.html()).toContain('请按定居递交日 2028-07-04 确认');
      expect(form.chosen(id)).toBe('yes');
      form.pick(id, 'no');
      expect(form.chosen(id)).toBe('no');
      expect(law(result()).earliestDate).toBe('2033-07-04');
      form.pick(id, 'yes');
      expect(result()).toEqual(uk.run(linked, 'en'));

      // With no basis left, the principal does not settle first: no box, and
      // the answer can be taken back.
      page.answer(id, 'no');
      expect(page.first()).toBeUndefined();
      expect(law(page.compared())).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-07-04',
      });
      expect(law(page.compared()).summary).toBeUndefined();
      page.answer(id, 'yes');
      expect(page.first()?.checked).toBe(true);
      // On the partner's own date the principal is out of time for five years.
      page.settle(false);
      expect(page.asked(id)).toBeUndefined();
    });

    test('the reform column reads the answer on the same permissions', () => {
      // Started after 2025-05-12, applied for before it or not (SW 21.2(a)).
      const draft = couple('2030-05-03', [
        {
          ...worker('2025-06-01', '2030-05-03'),
          socCode: '6135',
          salary: 40000,
        },
      ]);
      draft.timeline.episodes[0].validFrom = '2026-06-01';
      for (const timeline of [draft.timeline, draft.principal!])
        timeline.incomeYears = taxYearsBefore(simulationDate).map(
          (taxYear) => ({ taxYear, earnings: 40000 }),
        );
      const onPage = uk.run(draft, 'en');
      expect(onPage.principalSettles).toBe('2030-05-04');
      const reform = (result: CountryResult) => result.columns[1].pathways[0];
      const { earliestDate } = reform(onPage);
      const page = open(uk, draft);
      page.move(earliestDate!);
      expect(reform(page.compared()).status).toBe('INSUFFICIENT_INFORMATION');
      page.answer('principal-sw-five-year-applied-before', 'yes');
      expect(reform(page.compared())).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate,
      });
      page.answer('principal-sw-five-year-applied-before', 'no');
      expect(reform(page.compared()).pathwayYears).toBe(10);
      expect(page.first()).toBeUndefined();
    });

    test('one who applied before HC 791 is not asked about a refusal since', () => {
      const early = couple('2028-07-03', [worker('2021-08-01')]);
      // The second is an answer given for another date.
      for (const skilledWorkerFiveYear of [
        undefined,
        { date: '2028-01-01', refused: true },
      ]) {
        const page = open(uk, {
          ...early,
          principal: { ...early.principal!, skilledWorkerFiveYear },
        });
        page.move(date);
        expect(page.first()?.hint).toContain('已在 2026-12-24 先定居');
        expect(page.refusal()).toBeUndefined();
        expect(law(page.compared())).toMatchObject({
          status: 'LIKELY_ELIGIBLE',
          earliestDate: date,
        });
      }
    });

    test('the refusal assumed for them shows in the questionnaire, and can be changed', () => {
      const id = 'principal-sw-five-year-refused';
      const note = t('swFiveYear.refusedAssumed');
      const page = open(uk, expired);
      page.move(date);
      const linked = throughLink(page.draft());
      const form = questionnaire(linked);
      const outcome = () =>
        law(uk.run({ ...form.form().draft, completed: true }, 'en'));
      // On the partner’s own date it would not be asked.
      expect(
        skilledWorkerFiveYearQuestions(
          { ...linked.principal!, takenAsSettledOn: undefined },
          date,
        )?.refused,
      ).toBeFalsy();
      expect(form.chosen(id)).toBe('no');
      expect(form.html()).toContain(note);
      form.pick(id, 'yes');
      expect(form.chosen(id)).toBe('yes');
      expect(form.html()).not.toContain(note);
      expect(outcome()).toMatchObject({
        status: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-07-04',
      });
      form.pick(id, 'no');
      expect(form.html()).not.toContain(note);
      expect(outcome()).toMatchObject({
        status: 'LIKELY_ELIGIBLE',
        earliestDate: date,
      });
    });

    test('ends with an answer of the principal, and does not count on a day before it', () => {
      const { after } = compare(uk, expired, date);
      const settles = (draft: Draft) => draft.principal!.takenAsSettledOn;
      expect(settles(after)).toBe('2028-07-04');
      const on = (simulationDate: string) =>
        settles(neededAssumptions({ ...after, simulationDate }));
      expect(on('2028-07-04')).toBe('2028-07-04');
      expect(on('2028-07-03')).toBeUndefined();
      expect(
        settles(
          draftReducer(after, {
            type: 'episode',
            principal: true,
            index: 0,
            patch: { salary: 61000 },
          }),
        ),
      ).toBeUndefined();
      // So do the screening answers, but not one’s own.
      const screened = draftReducer(
        draftReducer(after, { type: 'principal-start' }),
        { type: 'screening', key: 'debt', answer: 'yes' },
      );
      expect(settles(screened)).toBeUndefined();
      expect(
        law(
          uk.run(
            {
              ...draftReducer(screened, {
                type: 'principal-return',
                completed: true,
              }),
              completed: true,
            },
            'en',
          ),
        ).earliestDate,
      ).toBe('2033-07-04');
      expect(
        settles(
          draftReducer(after, {
            type: 'screening',
            key: 'debt',
            answer: 'yes',
          }),
        ),
      ).toBe('2028-07-04');
      const link = (takenAsSettledOn: unknown) =>
        uk.decodeDraft({
          ...after,
          completed: true,
          principal: { ...after.principal, takenAsSettledOn },
        });
      expect(link('2028-07-04')).toBeDefined();
      expect(link('soon')).toBeUndefined();
    });
  });

  // Task 288: whichever route the principal settles by, and whichever dependant
  // the date is for.
  describe('dependants whose principal settles first', () => {
    const dependant = (
      episode: ImmigrationEpisode,
      patch: Partial<PersonTimeline>,
      principal: PersonTimeline,
    ): Draft => ({
      ...applicant(person([episode], patch)),
      principal,
      principalScreening: screening,
      principalCompleted: true,
    });
    const couple = {
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' } as const],
    };
    const child = {
      dateOfBirth: '2015-01-01',
      relationships: [{ type: 'PARENT', otherPartyStatus: 'OTHER' } as const],
    };
    const asPartner = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
    const asChild = { role: 'DEPENDANT', dependantOf: 'PARENT' } as const;
    const student = grant('STUDENT', '2017-09-01', '2023-07-31');
    const until = '2028-12-31';
    const engineer = worker('2023-08-01', until);
    const spouse = {
      ...grant('FAMILY_PARTNER_OR_PARENT', '2023-08-01', until),
      familyPermission: 'PARTNER_TEN_YEAR',
    } as const;
    const prize = {
      ...grant('GLOBAL_TALENT', '2025-08-01', until),
      globalTalentEndorsement: 'PRIZE',
    } as const;
    const first = '2027-08-04';
    const underLongResidence: [string, Draft, string][] = [
      [
        'a Global Talent partner',
        dependant(
          { ...grant('GLOBAL_TALENT', '2025-08-01', until), ...asPartner },
          couple,
          person([{ ...student, validTo: '2025-07-31' }, prize], couple),
        ),
        '2030-07-04',
      ],
      [
        'a Skilled Worker child',
        dependant(
          { ...grant('SKILLED_WORKER', '2023-08-01', until), ...asChild },
          child,
          person([student, engineer]),
        ),
        first,
      ],
      [
        'the child of a partner on the 10-year route',
        dependant(
          {
            ...grant('FAMILY_PARTNER_OR_PARENT', '2023-08-01', until),
            ...asChild,
          },
          child,
          person([student, spouse], {
            relationships: [
              { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
            ],
          }),
        ),
        first,
      ],
    ];
    // What the questionnaire says beside "has the principal settled".
    const note = (linked: Draft) => {
      const html = questionnaire(linked, { principalStep: 0 }).html();
      return html.match(/<p id="principal-settled-hint"[^>]*>(.*?)<\/p>/)?.[1];
    };
    const unmet = '，前提是那次申请符合条件';

    test.each(underLongResidence)(
      '%s: the box, its words and the link',
      (_, draft, date) => {
        const expected = law(uk.run(draft, 'en'));
        expect(expected.earliestDate).toBe(date);
        const page = open(uk, draft);
        page.move(date);
        expect(page.paragraphs()).toContain(
          '结果页给随行家属的日期，前提是主申请人先定居；问卷里主申请人还没有定居。',
        );
        expect(page.first()).toMatchObject({
          checked: true,
          hint: expect.stringContaining(`已在 ${first} 先定居`),
        });
        expect(law(page.compared())).toMatchObject({
          status: 'LIKELY_ELIGIBLE',
          earliestDate: date,
          pathwayYears: expected.pathwayYears,
          decidedBy: expected.decidedBy,
        });
        const linked = throughLink(page.draft());
        expect(uk.run(linked, 'en')).toEqual(page.compared());
        // A refusal as a Skilled Worker has no bearing on that route.
        expect(page.refusal()).toBeUndefined();
        expect(linked.principal!.skilledWorkerFiveYear).toBeUndefined();
        // Neither the route nor what it takes is a Skilled Worker's.
        expect(note(linked)).toBe(
          `这份答案来自情景实验室（What-if）的比较：现行法律一栏当作主申请人已在 ${first} 按“Long Residence 连续合法居留 10 年”先定居${unmet}。修改主申请人的时间线，会取消这个假设。`,
        );
        page.settle(false);
        expect(note(throughLink(page.draft()))).toBeUndefined();
      },
    );

    // A partner who came later: the principal settles as a Skilled Worker.
    const later = (
      principal: PersonTimeline,
      date = simulationDate,
    ): Draft => ({
      ...dependant(
        {
          ...grant('SKILLED_WORKER', '2025-02-01', '2032-12-31'),
          ...asPartner,
        },
        couple,
        principal,
      ),
      simulationDate: date,
    });
    const linkedNote = (draft: Draft) => {
      const page = open(uk, draft);
      page.move('2030-01-04');
      return note(throughLink(page.draft()));
    };

    test('a 5-year Skilled Worker application rests on no refusal, where one is asked about', () => {
      const five = '按“Skilled Worker 定居的 5 年连续合格居留”先定居';
      // Also with something else to confirm: no other route is complete.
      for (const lifeInTheUk of [{ passed: true } as const, undefined])
        expect(
          linkedNote(later(person([worker()], { ...couple, lifeInTheUk }))),
        ).toBe(
          `这份答案来自情景实验室（What-if）的比较：现行法律一栏当作主申请人已在 2028-07-04 ${five}${unmet}、此前没有被拒过。那次申请需要回答的题在问卷最后一步；修改主申请人的其他答案，会取消这个假设。`,
        );
      // Before HC 791 applies, none has been.
      expect(
        linkedNote(later(person([worker('2021-08-01')], couple))),
      ).toContain(`已在 ${simulationDate} ${five}${unmet}。修改`);
    });

    test('a refusal is asked about wherever it could still tell', () => {
      const asked = (draft: Draft, date: string) => {
        const page = open(uk, draft);
        page.move(date);
        expect(page.first()?.checked).toBe(true);
        return page.refusal()?.[1];
      };
      const [, child, date] = underLongResidence[1];
      expect(asked(child, date)).toBeUndefined();
      // Settling after five years as a Skilled Worker, or under Long Residence
      // with something left to confirm.
      expect(asked(later(person([worker()], couple)), '2030-01-04')).toBe('no');
      const unknown = { ...child.principal!, english: undefined };
      expect(asked({ ...child, principal: unknown }, date)).toBe('no');
    });

    test('of two that are complete, the route is the one their result rests on', () => {
      // Ten years in all as well; B1, shown for the visa, is still enough.
      const both = person(
        [
          { ...student, validFrom: '2016-09-01', validTo: '2021-07-31' },
          worker('2021-08-01', '2032-12-31'),
        ],
        { ...couple, english: undefined },
      );
      expect(linkedNote(later(both))).toContain(
        `已在 ${simulationDate} 按“Skilled Worker 定居的 5 年连续合格居留”先定居`,
      );
    });

    test('the route is left out where the principal’s answers do not tell it', () => {
      // Ten years in all are complete, and before them five as a Skilled
      // Worker, too late to use; on either the English is to be confirmed.
      const date = '2027-08-01';
      const both = person(
        [
          { ...student, validFrom: '2019-09-01', validTo: '2019-12-31' },
          worker('2020-01-01', '2027-06-30'),
          worker('2027-07-01', '2032-12-31'),
        ],
        {
          ...couple,
          english: undefined,
          skilledWorkerFiveYear: { date, refused: false },
        },
      );
      expect(linkedNote(later(both, date))).toContain(
        `已在 2029-08-04 先定居${unmet}。修改`,
      );
    });

    test('the words in English', () => {
      const [, draft, date] = underLongResidence[1];
      const page = open(uk, draft, 'en');
      page.move(date);
      expect(page.paragraphs()).toContain(
        'The date the result page gives a dependant depends on the principal applicant settling first. In your answers they have not settled yet.',
      );
      const cancels =
        'Changing the principal applicant’s timeline cancels this.';
      expect(principalSettledFirst(page.draft(), 'en')).toBe(
        `These answers come from a comparison in the Scenario lab (What-if): the “Current law” column takes the principal applicant as having settled first, on ${first}, under “Long Residence: 10 years of continuous lawful residence”, provided that application met the requirements. ${cancels}`,
      );
      const partner = open(uk, later(person([worker()], couple)), 'en');
      partner.move('2030-01-04');
      expect(principalSettledFirst(partner.draft(), 'en')).toContain(
        'on 2028-07-04, under “5 years of continuous qualifying residence for Skilled Worker settlement”, provided that application met the requirements and none had been refused before. Any questions about that application are in the last step.',
      );
    });
  });

  test('from its link, the questionnaire says which dates were not entered, and gives them back', () => {
    const { after } = compare(uk, main, '2028-07-04');
    const episode = ({ timeline }: Draft) => timeline.episodes[0];
    expect(episode(after)).toMatchObject({
      validTo: '2048-07-04',
      recordedTo: '2028-07-03',
    });
    const shown = (
      draft: Draft,
      Step: typeof EpisodesStep,
      principal = false,
    ) =>
      renderToStaticMarkup(
        <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
          <Step
            form={
              {
                t: (key: Parameters<typeof t>[0]) => t(key),
                locale: 'zh-CN',
                draft,
                active: draft,
                timeline: principal ? draft.principal : draft.timeline,
                editingPrincipal: principal,
                errors: {},
                fieldProps: (id: string) => ({ id }),
                dateField: (...args: unknown[]) => <p>{String(args[5])}</p>,
                remove: () => null,
              } as unknown as FormKit
            }
          />
        </LocaleContext>,
      );
    const note = t('episodes.takenAsRenewed').replaceAll(
      '{date}',
      '2028-07-03',
    );
    expect(shown(after, EpisodesStep)).toContain(note);
    expect(shown(main, EpisodesStep)).not.toContain('What-if');
    expect(shown(partner, BasicStep, true)).not.toContain('What-if');

    // The form itself, moved to another date. Typed into the box, a date
    // passes through others on the way.
    const questions = questionnaire(after);
    // The Tier 2 question names the permission by the end entered.
    expect(questions.html()).toContain('这段许可从 2023-08-01 至 2028-07-03');
    expect(questions.html()).not.toContain('2048');
    const type = (date: string) => {
      questions.form().dispatch({ type: 'date', date });
      return episode(questions.form().draft);
    };
    const entered = episode(main);
    expect(type('2028-07-03')).toEqual(entered);
    expect(type('2028-08-15')).toMatchObject({
      validTo: '2048-07-04',
      recordedTo: '2028-07-03',
    });
    // Saved on a day the permission covers, the answers are those entered.
    type(simulationDate);
    const saved = questions.submit();
    expect(saved.completed).toBe(true);
    expect(episode(saved)).toEqual(entered);
    expect(uk.run(saved, 'en')).toEqual(uk.run(main, 'en'));
    // A later permission entered after a gap shows the gap.
    const next = worker('2028-10-01', '2030-09-30');
    const followed = neededAssumptions({
      ...after,
      simulationDate: '2029-01-15',
      timeline: { ...after.timeline, episodes: [episode(after), next] },
    });
    expect(followed.timeline.episodes).toEqual([entered, next]);
    // Compared on such a day, a link’s answers are too.
    expect(
      episode(compare(uk, { ...after, completed: true }, '2028-07-01').after),
    ).toEqual(entered);
  });

  test('a dependant is told that the principal’s permission is renewed too', () => {
    const own = applicant(
      person([{ ...grant('GLOBAL_TALENT', '2025-03-01'), ...talent }]),
    );
    const note = t('whatif.renewedPrincipal');
    const page = open(uk, talentPartner);
    page.move('2028-02-15');
    expect(page.text()).toContain('（2028-01-31）');
    page.move('2029-02-01');
    expect(page.text()).toBe(
      '问卷里有两份许可记录，所选日期晚于各自最后一份的到期日（2028-01-31、2028-03-31）。',
    );
    expect(page.hint()).toContain(note);
    expect(law(page.compared()).checks[0].status).toBe('MET');
    page.tick(false);
    expect(law(page.compared()).checks[0].status).toBe('UNKNOWN');

    const main = open(uk, own);
    main.move('2028-02-02');
    expect(main.box()?.checked).toBe(true);
    expect(main.hint()).not.toContain(note);
  });
});

test('Malaysia: the box calls the card a pass, as the questionnaire does', () => {
  const page = open(my, malaysia);
  page.move('2029-03-01');
  expect(page.text()).toBe(
    '所选日期晚于问卷里最后一段准证的到期日（2028-01-31）。',
  );
});

test('a renewed Malaysian pass changes only the conditions on the pass', () => {
  const draft: MalaysiaDraft = {
    ...malaysia,
    targets: [
      'pr-was',
      'rp-family',
      'cit-naturalisation',
      'pass-rpt',
      'pass-employment',
    ],
    family: { tie: 'former-citizen' },
    citizenship: { prHeld: false },
    trips: [],
    work: { basicMonthlySalaryRm: 30000, employer: 'other' },
  };
  const date = '2029-03-01';
  const entered = checks(compare(my, draft, date, false).result);
  const changed = checks(compare(my, draft, date).result).filter(
    (check, i) => check.status !== entered[i].status,
  );
  expect(changed.map(({ id }) => id)).toEqual([
    'my.pr.qualifying-pass',
    'my.rp.long-term-pass',
    'my.pass.work-years',
    'my.pass.ep-validity',
  ]);
});

test('Germany: the renewed card is confirmed for the compared date, others are open again', () => {
  const draft: GermanyDraft = {
    ...germany,
    mobility: {
      blueCard: { cardHeldAtDecision: true },
      titles: [
        ...germany.mobility!.titles!,
        { kind: 'visa', from: '2024-12-01', validTo: null },
      ],
    },
  };
  const { mobility } = compare(de, draft, '2027-03-24').after;
  expect(mobility?.titles?.map(({ validTo }) => validTo)).toEqual([
    null,
    undefined,
  ]);
  expect(mobility?.blueCard?.cardHeldAtDecision).toBe(true);
  // The date can also be the one in the review.
  const reviewed: GermanyDraft = {
    ...germany,
    permits: [{ kind: 'blue-card', from: '2024-12-24' }],
  };
  expect(statuses(compare(de, reviewed, '2027-03-24').result)).toEqual(['MET']);
});

test('Germany: a route without a timeline takes the permit as renewed too', () => {
  // Five years on a permit for subsidiary protection (§ 26 Abs. 4 AufenthG).
  const draft: GermanyDraft = {
    ...germany,
    routes: ['R09'],
    firstEntry: '2023-09-01',
    permits: [{ kind: 'subsidiary', from: '2023-09-01', to: '2027-08-31' }],
    blueCardEmploymentMonths: undefined,
    germanB1: undefined,
    mobility: {
      titles: [
        {
          kind: 'subsidiary',
          from: '2023-09-01',
          validTo: '2027-08-31',
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
  };
  const held = (result: CountryResult) =>
    checks(result)
      .filter(({ id }) =>
        ['DE-C32-title', 'DE-C32-time', 'DE-C63-current'].includes(id),
      )
      .map(({ status }) => status);
  const page = open(de, draft);
  page.move('2028-08-31');
  expect(held(page.compared())).toEqual(['MET', 'NOT_MET', 'MET']);
  page.move('2028-09-01');
  expect(page.box()?.checked).toBe(true);
  expect(held(page.compared())).toEqual(['MET', 'MET', 'MET']);
  page.tick(false);
  expect(held(page.compared())).not.toContain('MET');
});

test('the machines name the same cards for the app', () => {
  const today = simulationDate;
  expect([
    portugalMachine.run(portugal, 'en', today).renewedCards,
    germanyMachine.run(germany, 'en', today).renewedCards,
    irelandMachine.run(
      { ...ireland, permissions: [{ kind: 'stamp4', from, to: '2028-03-31' }] },
      'en',
      today,
    ).renewedCards,
    australiaMachine.run(australia, 'en', today).renewedCards,
  ]).toEqual([
    [{ to }],
    [{ to: '2027-01-31' }],
    [{ to: '2028-03-31' }, { to }],
    [{ to: '2027-05-31' }],
  ]);
  const { result } = compare(pt, portugal, '2029-03-02');
  expect(result).not.toHaveProperty('renewedCards');
  expect(
    portugalMachine.run(
      { ...portugal, permits: [{ kind: 'temporary', from }] },
      'en',
      today,
    ),
  ).not.toHaveProperty('renewedCards');
});

// Task 289: moved to another date, a comparison asks for that date the
// questions whose answers held for the questionnaire's, as the UK's does, and
// takes nothing as met.
describe('the questions another date asks again are answered under it', () => {
  const status = (result: CountryResult, id: string) =>
    result.columns
      .flatMap(({ pathways }) => pathways)
      .flatMap((pathway) => pathway.checks)
      .find((check) => check.id === id)?.status;
  const good = { record: 'none', disclosed: true } as const;
  const registration = {
    basis: 'required',
    irpExpiresOn: '2027-08-19',
    validPermission: true,
    passportValid: true,
    addressCurrent: true,
    registrationDate: simulationDate,
    feeExemption: 'none',
    feePrepared: true,
  } as const;
  const work: IrelandDraft = {
    ...ie.createDraft(),
    ...done,
    pathways: ['IE-STAMP4-21'],
    dateOfBirth: '1990-01-01',
    currentLocation: 'state',
    permissions: [
      { kind: 'stamp1-csep', from: '2025-08-20', to: '2027-08-19' },
    ],
    trips: [],
    employmentStart: '2025-08-20',
    registration,
    work: {
      basis: 'csep',
      validCorrespondingPermission: true,
      employedInState: true,
      passportIrpAndPermits: true,
      payslipAndRevenueEvidence: true,
      employerLetterOn: '2026-12-01',
      recordsConsistent: true,
      termsComplied: true,
      character: good,
      permissionRevoked: false,
      isdApproved: true,
    },
  };
  const letter = 'ie-work-employerLetterOn';
  const upgrade = '2027-05-27';
  const confirmedValid: GermanyDraft = {
    ...germany,
    permits: [
      { kind: 'blue-card', from: '2024-12-24' },
      { kind: 'skilled', from: '2027-02-01' },
    ],
    mobility: {
      titles: [{ ...germany.mobility!.titles![0], validTo: null }],
    },
  };
  const taxpayer: CanadaDraft = {
    ...ca.createDraft(),
    ...done,
    goals: ['CA-CITIZENSHIP'],
    answers: {
      dateOfBirth: '1980-01-01',
      permanentResident: '2026-06-01',
      trips: [],
      residence: {
        taxYears: { 2023: 'filed', 2024: 'filed', 2025: 'filed' },
      },
    },
  };
  const traveller = { ...malaysia, passportExpiry: '2030-02-01' };

  // Also the first time the other date is chosen, nothing answered for it yet.
  test.each<
    [
      string,
      () => Pick<
        ReturnType<typeof open>,
        'move' | 'asked' | 'answer' | 'compared'
      >,
      string,
      { date: string; value: string; other: string },
    ]
  >([
    [
      'Ireland',
      () => open(ie, work),
      letter,
      { date: upgrade, value: '2027-05-10', other: '2027-06-30' },
    ],
    [
      'Japan',
      () => open(jp, japan),
      'jp-pr-inJapan',
      { date: '2027-12-01', value: 'yes', other: '2027-12-02' },
    ],
    [
      'Germany',
      () => open(de, confirmedValid),
      'de-titles-0-validTo',
      { date: '2027-01-24', value: '2028-12-23', other: '2027-01-25' },
    ],
    [
      'Canada',
      () => open(ca, taxpayer),
      'ca-residence-taxYears-2027',
      { date: '2029-05-31', value: 'filed', other: '2029-06-01' },
    ],
    [
      'Malaysia',
      () => open(my, traveller),
      'my-passportExpiry',
      { date: '2029-03-01', value: '2034-01-31', other: '2029-04-01' },
    ],
  ])(
    '%s: what is answered for one date says nothing of another',
    (_, opened, id, { date, value, other }) => {
      const untouched = opened();
      untouched.move(other);
      const unanswered = untouched.compared();
      const page = opened();
      page.move(date);
      page.answer(id, value);
      const answered = page.compared();
      page.move(other);
      expect(page.asked(id)?.value).toBe('');
      expect(page.compared()).toEqual(unanswered);
      // Nor does an answer for the other one take the place of the first.
      page.answer(id, value);
      page.move(date);
      expect(page.asked(id)?.value).toBe(value);
      expect(page.compared()).toEqual(answered);
    },
  );

  test('Ireland: the employer letter, once the one entered is too old', () => {
    const before = ie.run(work, 'en');
    expect(before.columns[0].pathways[0]).toMatchObject({
      status: 'FUTURE',
      earliestDate: upgrade,
    });
    const page = open(ie, work);
    const outcome = () => [
      status(page.compared(), 'IE-B04'),
      page.compared().columns[0].pathways[0].status,
    ];
    expect(page.asked(letter)).toBeUndefined();
    // Three months from the date on it.
    page.move('2027-03-01');
    expect(page.asked(letter)).toBeUndefined();
    expect(outcome()).toEqual(['MET', 'FUTURE']);
    page.move('2027-03-02');
    expect(page.asked(letter)?.value).toBe('');
    page.move(upgrade);
    expect(page.asked(letter)).toEqual({
      label: '雇主确认信日期',
      hint: t('ie.hint.employerLetterOn'),
      value: '',
      error: undefined,
    });
    expect(page.paragraphs()).toContain(t('whatif.askedAgainHint'));
    expect(outcome()).toEqual(['UNKNOWN', 'UNKNOWN']);
    page.answer(letter, '2027-05-10');
    expect(outcome()).toEqual(['MET', 'MET']);
    page.answer(letter, '2027-02-01');
    expect(outcome()).toEqual(['NOT_MET', 'NOT_MET']);
    page.answer(letter, '2027-05-10');

    // The link carries it, on a finished questionnaire.
    const linked = decodeDraft(ie, encodeDraft(ie, page.draft()))!;
    expect(linked).toMatchObject({
      completed: true,
      simulationDate: upgrade,
      work: { employerLetterOn: '2027-05-10' },
    });

    // The answer is for its date: another asks again, back it is there still.
    page.move('2027-06-30');
    expect(page.asked(letter)?.value).toBe('');
    page.move(upgrade);
    expect(page.asked(letter)?.value).toBe('2027-05-10');
    page.move(simulationDate);
    expect(page.asked(letter)).toBeUndefined();
    expect(page.compared()).toEqual(before);
    page.reset();
    page.move(upgrade);
    expect(page.asked(letter)?.value).toBe('');
  });

  test('Ireland: a letter that is no good on the questionnaire’s own date stays as it is there', () => {
    const page = open(ie, {
      ...work,
      work: { ...work.work, employerLetterOn: '2026-06-01' },
    });
    expect(page.asked(letter)).toBeUndefined();
    expect(status(page.compared(), 'IE-B04')).toBe('NOT_MET');
    page.move(upgrade);
    expect(page.asked(letter)?.value).toBe('');
  });

  test('a question left blank in the questionnaire is not asked', () => {
    const page = open(ie, {
      ...work,
      work: { ...work.work, employerLetterOn: undefined },
    });
    page.move(upgrade);
    expect(page.asked(letter)).toBeUndefined();
    expect(page.paragraphs()).not.toContain(t('whatif.askedAgainHint'));
  });

  test('an answer that cannot be right is reported beside its question', () => {
    const page = open(ie, work);
    page.move(upgrade);
    page.answer(letter, '2027-02-30');
    expect(page.asked(letter)).toMatchObject({
      value: '2027-02-30',
      error: 'ie.error.date',
    });
    expect(page.draft).toThrow();
    page.answer(letter, '2027-05-10');
    expect(page.asked(letter)?.error).toBeUndefined();
    expect(status(page.compared(), 'IE-B04')).toBe('MET');
  });

  test('Ireland: debts to the State, and proof of residence for the years in between', () => {
    const naturalisation: IrelandDraft = {
      ...ie.createDraft(),
      ...done,
      pathways: ['IE-NATURALISATION'],
      dateOfBirth: '1985-01-01',
      currentLocation: 'state',
      permissions: [{ kind: 'stamp4', from: '2023-06-01' }],
      trips: [],
      registration,
      citizenship: {
        entitlement: 'none',
        character: good,
        draftStateDebt: false,
        residenceEvidence: {
          requiredYears: [],
          years: [2023, 2024, 2025, 2026].map((year) => ({
            year,
            strong: 1,
            supporting: 1,
          })),
        },
      },
      draftSelfSufficiencyDate: simulationDate,
    };
    const date = '2028-06-02';
    const page = open(ie, naturalisation);
    const before = ie.run(naturalisation, 'en');
    expect(before.columns[0].pathways[0].timeEarliestDate).toBe(date);
    const outcome = (result: CountryResult) =>
      ['IE-A08', 'IE-DRAFT-DEBTS'].map((id) => status(result, id));
    expect(outcome(before)).toEqual(['MET', 'MET']);

    const years = () => page.option('ie-whatif-later-years');
    // Residence is proved to the day before filing.
    page.move('2027-01-01');
    expect(years()).toBeUndefined();
    page.move('2027-01-02');
    expect(years()).toEqual({
      checked: false,
      label: '以后每一年（2027）都有合格的居住证明',
    });
    page.move(date);
    expect(years()?.label).toContain('（2027–2028）');
    expect(outcome(page.compared())).toEqual(['UNKNOWN', 'UNKNOWN']);
    page.choose('ie-whatif-later-years', true);
    expect(outcome(page.compared())).toEqual(['MET', 'UNKNOWN']);
    page.answer('ie-citizenship-draftStateDebt', 'no');
    expect(outcome(page.compared())).toEqual(['MET', 'MET']);
    // On the page the link opens, the rows can be seen and changed.
    expect(
      page.draft().citizenship?.residenceEvidence?.years.slice(-3),
    ).toEqual(
      [2026, 2027, 2028].map((year) => ({ year, strong: 1, supporting: 1 })),
    );
    // Ticked for that date only: another may claim more years.
    page.move('2029-06-02');
    expect(years()).toEqual({
      checked: false,
      label: '以后每一年（2027–2029）都有合格的居住证明',
    });
    expect(outcome(page.compared())).toEqual(['UNKNOWN', 'UNKNOWN']);
    page.choose('ie-whatif-later-years', true);
    page.move(date);
    expect(years()?.checked).toBe(true);
    expect(outcome(page.compared())).toEqual(['MET', 'MET']);
  });

  test('Ireland: where the applicant is, if away on the date of the questionnaire', () => {
    const away: IrelandDraft = {
      ...work,
      currentLocation: 'elsewhere',
      trips: [{ departed: '2026-12-20', returned: '2027-01-10' }],
    };
    const place = 'ie-currentLocation';
    const window = 'IE-IRP-RENEWAL-WINDOW';
    const page = open(ie, away);
    page.move(upgrade);
    expect(page.asked(place)).toMatchObject({
      label: '模拟日所在地',
      value: '',
    });
    expect(status(page.compared(), window)).toBe('UNKNOWN');
    page.answer(place, 'state');
    expect(status(page.compared(), window)).toBe('MET');
    // Someone there is taken to stay, as on the result page.
    const there = open(ie, work);
    there.move(upgrade);
    expect(there.asked(place)).toBeUndefined();
    expect(status(there.compared(), window)).toBe('MET');
  });

  test('Japan: presence, and the status once the day it ends has passed', () => {
    // Whether it is valid follows from the day it ends.
    const ending = (expiresOn: string): JapanDraft => ({
      ...japan,
      permanentResidence: {
        ...japan.permanentResidence,
        evidence: {
          ...japan.permanentResidence.evidence,
          status: { kind: 'teijusha', expiresOn },
        },
      },
    });
    const page = open(jp, ending(to));
    const outcome = () =>
      ['jp.pr.filing-in-japan', 'jp.pr.lawful-filing-status'].map((id) =>
        status(page.compared(), id),
      );
    expect(outcome()).toEqual(['MET', 'MET']);
    page.move('2027-12-01');
    expect(page.asked('jp-pr-status-valid')).toBeUndefined();
    page.answer('jp-pr-inJapan', 'yes');
    expect(outcome()).toEqual(['MET', 'MET']);
    page.move('2029-03-01');
    expect(page.box()?.checked).toBe(true);
    expect(outcome()).toEqual(['UNKNOWN', 'UNKNOWN']);
    page.answer('jp-pr-inJapan', 'yes');
    page.answer('jp-pr-status-valid', 'yes');
    expect(outcome()).toEqual(['MET', 'MET']);
    // On its own date the questionnaire is where to answer it.
    const ended = {
      ...ending('2026-12-01'),
      applicationDate: simulationDate,
    };
    expect(open(jp, ended).asked('jp-pr-status-valid')).toBeUndefined();
  });

  test('Japan: an answer given there brings up what the questionnaire asks next', () => {
    const page = open(jp, {
      ...jp.createDraft(),
      ...done,
      familyStay: {
        selected: true,
        sponsorStatus: 'ikuseiShuro',
        sponsorStatusOn: simulationDate,
      },
    });
    page.move('2028-05-10');
    const [sponsor, school] = [
      'jp-family-stay-sponsorStatus',
      'jp-family-stay-studentInstitution',
    ];
    expect(page.asked(sponsor)?.value).toBe('');
    expect(page.asked(school)).toBeUndefined();
    page.answer(sponsor, 'familyStayStudent');
    expect(page.asked(school)?.value).toBe('');
    page.answer(sponsor, 'ikuseiShuro');
    expect(page.asked(school)).toBeUndefined();
  });

  test('Japan: the points on a day are left to the questionnaire', () => {
    const page = open(jp, {
      ...japan,
      permanentResidence: {
        ...japan.permanentResidence,
        routes: [
          {
            route: 'hsp80',
            statusStart: from,
            maintained: true,
            current: { on: simulationDate, confirmedPoints: 80 },
          },
        ],
      },
    });
    page.move('2027-12-01');
    expect(page.asked('jp-pr-hsp80-maintained')?.value).toBe('');
    expect(page.asked('jp-pr-hsp80-current-confirmedPoints')).toBeUndefined();
  });

  test('Germany: that each permit is still valid, by the row it is in', () => {
    const page = open(de, confirmedValid);
    const outcome = () => status(page.compared(), 'DE-C63-current');
    expect(outcome()).toBe('MET');
    page.move('2027-01-24');
    expect(page.legends()).toContain(
      '逐份文书存续核查（§ 51 AufenthG） 1 · 欧盟蓝卡（Blaue Karte EU，§ 18g） · 2024-12-24',
    );
    expect(outcome()).toBe('UNKNOWN');
    page.answer('de-titles-0-validTo', '2028-12-23');
    expect(outcome()).toBe('MET');
    // One that starts by the date has a review of its own to answer.
    page.move('2027-03-24');
    expect(page.legends()).toContain(
      '逐份文书存续核查（§ 51 AufenthG） 2 · 技术工人（§§ 18a、18b） · 2027-02-01',
    );
    expect(page.asked('de-titles-1-noOtherLossEvent')?.value).toBe('');
    expect(page.asked('de-titles-1-lawfulYears')).toBeUndefined();
  });

  test('Canada: the tax years only the later date looks at', () => {
    const page = open(ca, taxpayer);
    const year = (of: number) => page.asked(`ca-residence-taxYears-${of}`);
    expect(status(page.compared(), 'CA-R09')).toBe('MET');
    page.move('2029-05-31');
    // The questionnaire showed 2026.
    expect([2026, 2027, 2028, 2029].map((of) => year(of)?.value)).toEqual([
      undefined,
      '',
      '',
      '',
    ]);
    expect(status(page.compared(), 'CA-R09')).toBe('UNKNOWN');
    page.answer('ca-residence-taxYears-2027', 'filed');
    expect(status(page.compared(), 'CA-R09')).toBe('MET');
  });

  test('Malaysia: the passport, once the one entered is too short', () => {
    const passport = 'my-passportExpiry';
    const page = open(my, traveller);
    const outcome = () => status(page.compared(), 'my.pr.passport');
    // Twelve months left.
    page.move('2029-02-01');
    expect(page.asked(passport)).toBeUndefined();
    expect(outcome()).toBe('MET');
    page.move('2029-03-01');
    expect(page.asked(passport)).toMatchObject({
      label: '护照到期日',
      value: '',
    });
    expect(outcome()).toBe('UNKNOWN');
    page.answer(passport, '2029-12-31');
    expect(outcome()).toBe('NOT_MET');
    page.answer(passport, '2034-01-31');
    expect(outcome()).toBe('MET');
    expect(page.draft().passportExpiry).toBe('2034-01-31');
    // It is only for a date the one entered does not reach.
    page.move('2029-02-01');
    expect(page.draft().passportExpiry).toBe('2030-02-01');
    // One too short on the questionnaire's own date stays as it is there.
    const short = open(my, { ...malaysia, passportExpiry: '2027-06-30' });
    expect(short.asked(passport)).toBeUndefined();
    expect(status(short.compared(), 'my.pr.passport')).toBe('NOT_MET');
  });
});

// Task 296: on their own Skilled Worker visa when asked, then a dependant.
describe('a comparison for someone who will be a dependant', () => {
  const asked = '2027-07-10';
  const adult = {
    ...uk.createDraft().timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'IND',
    english: { cefrLevel: 'B2' } as const,
    lifeInTheUk: { passed: true } as const,
    relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' } as const],
    incomeYears: taxYearsBefore(asked).map((taxYear) => ({
      taxYear,
      earnings: 90000,
    })),
  };
  const job = {
    route: 'SKILLED_WORKER',
    role: 'MAIN',
    socCode: '2136',
    salary: 90000,
  } as const;
  const answeredNo = { criminality: 'no', breach: 'no', debt: 'no' } as const;
  const draft: Draft = {
    ...uk.createDraft(),
    ...done,
    simulationDate: asked,
    screening: answeredNo,
    timeline: {
      ...adult,
      episodes: [
        { ...job, validFrom: '2022-07-01', validTo: '2028-08-31' },
        {
          route: 'SKILLED_WORKER',
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
          validFrom: '2028-09-01',
          validTo: '2033-12-31',
        },
      ],
      skilledWorkerFiveYear: { date: asked, refused: true },
    },
    principal: {
      ...adult,
      episodes: [{ ...job, validFrom: '2025-01-01', validTo: '2033-12-31' }],
      skilledWorkerFiveYear: { date: asked, refused: false },
    },
    principalScreening: answeredNo,
    principalCompleted: true,
  };

  test('an answer on a refusal stays with the person it is about', () => {
    const page = open(uk, draft);
    const about = (principal: boolean, value: string) => {
      const [label, answer] = page.refusal()!;
      expect(String(label).startsWith(t('principal.prefix', 'zh-CN'))).toBe(
        principal,
      );
      expect(answer).toBe(value);
    };
    page.move('2027-08-15');
    about(false, 'yes');
    page.move('2029-12-10');
    about(true, 'no');
    // So does one given here.
    page.refuse('unknown');
    about(true, 'unknown');
    page.move('2027-08-15');
    about(false, 'yes');
    page.refuse('unknown');
    about(false, 'unknown');
    page.move('2029-12-10');
    about(true, 'no');
  });

  test('the notes on later income and renewed visas are about a principal who is used', () => {
    // Left over from an earlier answer, with no permission as a dependant.
    const alone = {
      ...draft,
      timeline: {
        ...draft.timeline,
        episodes: [{ ...job, validFrom: '2022-07-01', validTo: '2033-12-31' }],
      },
    };
    for (const [answers, used] of [
      [draft, true],
      [{ ...draft, principalCompleted: undefined }, false],
      [
        { ...draft, principalScreening: { ...answeredNo, criminality: 'yes' } },
        false,
      ],
      [alone, false],
    ] as const) {
      const page = open(uk, answers);
      // Still on their own visa, with another tax year over.
      page.move('2028-05-01');
      const income = t('whatif.sameIncomePrincipal', 'zh-CN');
      expect(page.income()!.text.includes(income)).toBe(used);
      page.move('2034-06-01');
      const renewed = t('whatif.renewedPrincipal', 'zh-CN');
      expect(page.hint().includes(renewed)).toBe(used);
    }
  });
});

// Task 296: 0019 or 2205 typed as a year.
describe('a clearly mistyped year on the comparison page', () => {
  const wrong = t('error.year', 'zh-CN');
  const worker: Draft = {
    ...uk.createDraft(),
    ...done,
    screening: { criminality: 'no', breach: 'no', debt: 'no' },
    timeline: {
      ...uk.createDraft().timeline,
      dateOfBirth: '1990-01-01',
      nationality: 'IND',
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2023-06-01',
          validTo: '2030-05-31',
        },
      ],
    },
  };
  const travel: UsDraft = {
    ...us.createDraft(),
    ...done,
    pathway: 'US-TRAVEL',
    scope: ['US-TRAVEL'],
    dateOfBirth: '1990-05-01',
    permanentResident: '2024-09-01',
    trips: [{ departed: '2026-10-01', returned: '2027-02-01' }],
  };
  type Page = Pick<
    ReturnType<typeof open>,
    'dates' | 'answer' | 'compares' | 'move'
  >;
  test.each<[string, () => Page, string[]]>([
    [
      'the UK',
      () => {
        const page = open(uk, worker);
        page.check(t('whatif.trip', 'zh-CN'));
        page.answer('whatif-trip-from', '2027-03-01');
        page.answer('whatif-trip-to', '2027-03-20');
        return page;
      },
      ['whatif-date', 'whatif-trip-from', 'whatif-trip-to'],
    ],
    ['Australia', () => open(au, australia), ['au-whatif-date']],
    [
      'Canada',
      () => {
        const page = open(ca, {
          ...ca.createDraft(),
          ...done,
          goals: ['CA-CITIZENSHIP'],
          answers: {
            dateOfBirth: '1990-01-01',
            permanentResident: '2024-06-01',
            trips: [],
          },
        });
        page.answer('ca-whatif-trip-from', '2027-03-01');
        page.answer('ca-whatif-trip-to', '2027-03-20');
        return page;
      },
      ['ca-whatif-date', 'ca-whatif-trip-from', 'ca-whatif-trip-to'],
    ],
    ['Germany', () => open(de, germany), ['de-whatif-date']],
    ['Greece', () => open(gr, greece), ['gr-whatif-date']],
    [
      'Ireland',
      () =>
        open(ie, {
          ...ireland,
          pathways: ['IE-STAMP4-21'],
          employmentStart: '2025-08-20',
        }),
      ['ie-whatif-date', 'ie-whatif-employment', 'ie-whatif-irp'],
    ],
    [
      'Japan',
      () => open(jp, { ...japan, reentry: [{ route: 'ordinary' }] }),
      ['jp-whatif-date', 'jp-whatif-ordinary'],
    ],
    [
      'Malaysia',
      () =>
        open(my, {
          ...malaysia,
          // On a later date the page works out whether this passport still does.
          targets: ['cit-naturalisation', 'pr-was'],
          passportExpiry: '2027-06-01',
          citizenship: { permanentResidentSince: '2015-01-01' },
          trips: [],
        }),
      ['my-whatif-date', 'my-whatif-pr-since'],
    ],
    [
      'New Zealand',
      () =>
        open(nz, {
          ...nz.createDraft(),
          ...done,
          goals: ['citizenship'],
          answers: {
            dateOfBirth: '1990-01-01',
            firstArrival: '2019-01-01',
            residentVisa: { granted: '2020-01-01', category: 'general' },
            trips: [{ departed: '2026-05-01', returned: '2026-10-15' }],
          },
        }),
      ['nz-whatif-date', 'nz-whatif-last-return'],
    ],
    ['Portugal', () => open(pt, portugal), ['pt-whatif-date']],
    ['Spain', () => open(es, spain), ['es-whatif-date']],
    [
      'the United States, a trip',
      () => open(us, travel),
      ['us-whatif-date', 'us-whatif-return'],
    ],
    [
      'the United States, a visa',
      () =>
        open(us, {
          ...travel,
          pathway: 'US-FAMILY',
          scope: ['US-FAMILY'],
          permanentResident: undefined,
          trips: [],
          family: { petitioner: 'citizen', relationship: 'spouse' },
          admission: { process: 'consular', visaDecisionOn: '2027-06-01' },
        }),
      ['us-whatif-date', 'us-whatif-decision'],
    ],
  ])(
    '%s: is said beside any date box, and the comparison waits until it is right',
    within10s((_, opened, ids) => {
      const page = opened();
      const tryIn = (boxes: string[]) => {
        expect(page.compares()).toBe(true);
        for (const { id, value } of page.dates()) {
          if (!boxes.includes(id)) continue;
          for (const typed of [
            '0019-05-05',
            '1899-12-31',
            '0001-01-01',
            '2101-01-01',
            '9999-12-31',
          ]) {
            page.answer(id, typed);
            expect(page.dates().find((box) => box.id === id)!.wrong).toBe(
              wrong,
            );
            expect(page.compares()).toBe(false);
          }
          page.answer(id, value);
          expect(page.dates().every((box) => box.wrong !== wrong)).toBe(true);
          expect(page.compares()).toBe(true);
        }
      };
      expect(page.dates().map(({ id }) => id)).toEqual(ids);
      tryIn(ids);
      // On a later date, what the page first works out without it has to wait
      // for the other boxes as well.
      const [, ...others] = ids;
      page.move('2027-12-24');
      tryIn(others);
    }),
  );

  test('is said beside a question asked again for the date', () => {
    const letter = 'ie-work-employerLetterOn';
    const page = open(ie, {
      ...ireland,
      pathways: ['IE-STAMP4-21'],
      employmentStart: '2025-08-20',
      work: { basis: 'csep', employerLetterOn: '2026-12-01' },
    });
    page.move('2027-05-27');
    expect(page.compares()).toBe(true);
    page.answer(letter, '0019-05-10');
    expect(page.asked(letter)?.error).toBe('error.year');
    expect(page.compares()).toBe(false);
    page.answer(letter, '2027-05-10');
    expect(page.asked(letter)?.error).toBeUndefined();
    expect(page.compares()).toBe(true);
  });

  test('with one among the answers there is nothing to compare: it leads back to the step to correct', () => {
    const held = {
      ...portugal,
      permits: [{ kind: 'temporary' as const, from, to: '9999-12-31' }],
    };
    const html = (hash?: string) =>
      renderToStaticMarkup(
        <WhatIfView country={pt} draft={held} resultHash={hash} />,
      );
    for (const hash of [undefined, '#s=link']) {
      expect(html(hash)).toContain(
        t('result.yearToCorrect')
          .replace('{step}', t('pt.form.step1'))
          .replace('{date}', '9999-12-31'),
      );
      expect(html(hash)).toContain(`href="/portugal/simulate${hash ?? ''}"`);
    }
  });
});
