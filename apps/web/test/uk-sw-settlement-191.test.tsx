import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import type { ImmigrationEpisode, Locale } from '@uk-immigration/engine';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import type { FormKit } from '../app/uk/simulate/form-kit';
import { DateStep } from '../app/uk/simulate/steps/date';
import { EnglishStep } from '../app/uk/simulate/steps/english';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import { IncomeStep } from '../app/uk/simulate/steps/income';
import {
  SkilledWorkerChildBirthFields,
  SkilledWorkerRowEFields,
} from '../app/uk/simulate/steps/skilled-worker-settlement';
import { t } from '../i18n';
import { punct } from '../i18n/punctuation';
import {
  activePersonDraft,
  activeUkAnswers,
  createDraft,
  currentEpisode,
  draftReducer,
  needsPrincipal,
  runPrincipalSimulation,
  screeningKeys,
  stepSequence,
  steps,
  validateStep,
} from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { readPageResult } from '../lib/page-result';
import { linkedResultDraft } from '../lib/share';
import { sourceLink } from '../lib/source-link';
import { ukModule } from '../lib/uk-module';
import {
  assessment,
  bothLocales,
  expectBaseline,
  mergeEqual,
} from './baseline';
import legacy from './fixtures/uk-task191-main-inputs.json';
import {
  decodeDraft,
  draftStorage,
  encodeDraft,
  runSimulation,
} from './uk-scenarios';

const date = '2026-11-30';
afterEach(() => vi.unstubAllGlobals());

function basic(): Draft {
  const draft = createDraft();
  draft.simulationDate = date;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.dateOfBirth = '2021-11-01';
  draft.timeline.nationality = 'IND';
  return draft;
}

function minor(): Draft {
  const draft = basic();
  draft.timeline.skilledWorkerSettledChild = true;
  draft.principal = {
    ...basic().timeline,
    dateOfBirth: '1980-11-01',
    settled: {
      route: 'SKILLED_WORKER',
      date: '2025-01-01',
    },
  };
  draft.principalScreening = draft.screening;
  draft.principalCompleted = true;
  draft.timeline.skilledWorkerChildBirth = {
    bornInUk: true,
    birthCertificate: true,
    filing: {
      date,
      care: true,
      notIndependent: true,
      otherParent: 'SETTLED_OR_BRITISH',
    },
  };
  return draft;
}

function worker(socCode = '2114'): Draft {
  const draft = basic();
  draft.timeline.dateOfBirth = '1981-11-01';
  draft.timeline.episodes.push(
    {
      role: 'MAIN',
      route: 'SKILLED_WORKER',
      validFrom: '2022-01-01',
      validTo: '2027-01-01',
      salary: 30000,
      socCode,
      // Off the earlier list, which this tool does not hold (task 221
      // follow-up finding 1).
      immigrationSalaryList: false,
      skilledWorkerRowE: {
        date,
        qualifying: true,
        transitionSoc: socCode === '2114' ? '2113' : undefined,
        weeklyHours: 37.5,
        eligiblePay: 30000,
        payPeriodsMet: true,
      },
    },
    {
      role: 'MAIN',
      route: 'SKILLED_WORKER',
      validFrom: '2020-11-15',
      validTo: '2021-12-31',
    },
  );
  return draft;
}

const getCheck = (draft: Draft, id: string) =>
  runSimulation(activeUkAnswers(draft), 'en').byRuleSet[
    'current-law-2026-11'
  ]!.rules.find((rule) => rule.id === id);

const readBack = (draft: Draft) => decodeDraft(encodeDraft(draft))!;

function form(
  draft: Draft,
  locale: Locale = 'en',
  dispatch: FormKit['dispatch'] = vi.fn(),
) {
  return {
    draft,
    active: draft,
    timeline: draft.timeline,
    current: currentEpisode(draft),
    locale,
    t: (key: Parameters<typeof t>[0]) => t(key, locale),
    p: punct(locale),
    dispatch,
    update: (patch) => dispatch({ type: 'timeline', patch }),
    updateEpisode: (index, patch) =>
      dispatch({ type: 'episode', index, patch }),
    amount: (value) => (value ? Number(value) : undefined),
    dateField: (id, _label, value, change) => (
      <input
        id={id}
        value={value}
        onChange={(event) => change(event.target.value)}
      />
    ),
    errors: {},
    remove: (label) => <button>{label}</button>,
    fieldProps: (id: string, hasHint = false) => ({
      id,
      'aria-invalid': undefined,
      'aria-describedby': hasHint ? `${id}-hint` : undefined,
    }),
  } satisfies Partial<FormKit> as unknown as FormKit;
}

const childFields = (draft: Draft) =>
  renderToStaticMarkup(<SkilledWorkerChildBirthFields form={form(draft)} />);
const salaryFields = (draft: Draft, index = 0) =>
  renderToStaticMarkup(
    <SkilledWorkerRowEFields
      form={form(draft)}
      episode={draft.timeline.episodes[index]}
      index={index}
    />,
  );

test('task 191 reopens dated UK-born child evidence and ignores it outside its branch', () => {
  const draft = minor();
  expect(needsPrincipal(draft)).toBe(true);
  expect(childFields(draft)).toContain('sw-child-birth-certificate');
  const shared = readBack(draft);
  expect(shared.timeline.skilledWorkerChildBirth).toEqual(
    draft.timeline.skilledWorkerChildBirth,
  );
  expect(getCheck(shared, 'CL-SW-CHILD')?.status).toBe('PASS');

  shared.simulationDate = '2026-12-01';
  const moved = readBack(shared);
  expect(moved.timeline.skilledWorkerChildBirth?.filing?.date).toBe(date);
  expect(getCheck(moved, 'CL-SW-CHILD')?.status).toBe('UNKNOWN');
  moved.simulationDate = date;
  expect(getCheck(moved, 'CL-SW-CHILD')?.status).toBe('PASS');

  draft.principal!.settled!.route = 'GLOBAL_TALENT';
  expect(childFields(draft)).not.toContain('sw-child-birth-certificate');
  expect(readBack(draft).timeline.skilledWorkerChildBirth).toBeUndefined();
  expect(getCheck(draft, 'CL-SW-CHILD')?.status).toBe('FAIL');
});

test('task 191 shares row E confirmations with their original dates across the cutoff', () => {
  const draft = worker();
  const shared = readBack(draft);
  expect(getCheck(shared, 'CL-SW-GOING-RATE')?.status).toBe('PASS');
  expect(salaryFields(shared)).toContain('episode-0-row-e-transition');

  shared.simulationDate = '2026-12-01';
  const moved = readBack(shared);
  expect(moved.timeline.episodes[0].skilledWorkerRowE).toEqual(
    draft.timeline.episodes[0].skilledWorkerRowE,
  );
  expect(salaryFields(moved)).not.toContain('episode-0-row-e-transition');
  expect(getCheck(moved, 'CL-SW-GOING-RATE')?.status).toBe('UNKNOWN');
  moved.simulationDate = date;
  expect(getCheck(moved, 'CL-SW-GOING-RATE')?.status).toBe('PASS');

  draft.timeline.episodes[0].route = 'GLOBAL_TALENT';
  expect(salaryFields(draft)).not.toContain('episode-0-row-e-qualifying');
  expect(
    readBack(draft).timeline.episodes[0].skilledWorkerRowE,
  ).toBeUndefined();
});

test('hours, and a fraction of full time, of 0 are refused in words that say so', () => {
  const draft = { ...worker('2314'), step: 2, completed: false };
  const data = draft.timeline.episodes[0].skilledWorkerRowE!;
  data.nationalPayRateId = 'teacher-qualified-7';
  for (const field of ['weeklyHours', 'nationalFte'] as const)
    for (const [value, errors] of [
      [0, { [`episode-0-row-e-${field}`]: 'error.positive' }],
      [-1, { [`episode-0-row-e-${field}`]: 'error.positive' }],
      [0.5, {}],
      [undefined, {}],
    ] as const) {
      const before = data[field];
      data[field] = value;
      expect(validateStep(draft), `${field} ${value}`).toEqual(errors);
      data[field] = before;
    }
  expect(t('error.positive', 'zh-CN')).toContain('大于 0');
  expect(t('error.positive', 'en')).toContain('greater than 0');
});

test('task 191 filters national pay inputs by the active pay table and honours explicit no', () => {
  const draft = worker('2314');
  const data = draft.timeline.episodes[0].skilledWorkerRowE!;
  data.nationalPayRateId = 'teacher-qualified-7';
  data.nationalFte = 0.75;
  expect(salaryFields(draft)).toContain('episode-0-row-e-nationalFte');
  expect(getCheck(readBack(draft), 'CL-SW-GOING-RATE')?.status).toBe('PASS');
  data.qualifying = false;
  expect(salaryFields(draft)).not.toContain('episode-0-row-e-nationalFte');
  expect(readBack(draft).timeline.episodes[0].skilledWorkerRowE).toEqual({
    date,
    qualifying: false,
  });

  const child = minor();
  child.timeline.skilledWorkerChildBirth!.bornInUk = false;
  expect(childFields(child)).not.toContain('sw-child-birth-certificate');
  expect(readBack(child).timeline.skilledWorkerChildBirth).toEqual({
    bornInUk: false,
  });
  expect(getCheck(readBack(child), 'CL-SW-CHILD')?.status).toBe('FAIL');
});

test('task 191 rejects malformed enums and accepts legacy UK links with absent evidence', () => {
  const child = minor();
  const filing = child.timeline.skilledWorkerChildBirth!.filing!;
  for (const otherParent of ['', 'yes']) {
    expect(
      ukModule.decodeDraft({
        ...child,
        timeline: {
          ...child.timeline,
          skilledWorkerChildBirth: { filing: { ...filing, otherParent } },
        },
      }),
    ).toBeUndefined();
  }
  const draft = worker();
  const episode = draft.timeline.episodes[0];
  for (const invalid of [
    { transitionSoc: '' },
    { transitionSoc: '9999' },
    { nationalPayRateId: '' },
    { nationalPayRateId: 'unpublished' },
    { qualifying: 'unknown' },
  ]) {
    expect(
      ukModule.decodeDraft({
        ...draft,
        timeline: {
          ...draft.timeline,
          episodes: [
            {
              ...episode,
              skilledWorkerRowE: { ...episode.skilledWorkerRowE, ...invalid },
            },
          ],
        },
      }),
    ).toBeUndefined();
  }
  delete episode.skilledWorkerRowE;
  const result = getCheck(readBack(draft), 'CL-SW-SALARY');
  expect(result).toMatchObject({
    status: 'UNKNOWN',
    explanation: expect.stringContaining('Tier 2 (General)'),
  });
  const closure = result?.sources.find(({ srcId }) => srcId === 'SRC-792');
  expect(closure).toBeDefined();
  expect(sourceLink(closure!, ukModule.policy.sourceUrls)).toMatch(
    /Statement_of_changes_in_Immigration_Rules__HC_813_Web_Accessible__1_\.pdf#page=4$/,
  );
  delete child.timeline.skilledWorkerChildBirth;
  expect(getCheck(readBack(child), 'CL-SW-CHILD')?.status).toBe('UNKNOWN');
});

function changeField(node: ReactNode, id: string, value: string): boolean {
  type Props = {
    id?: string;
    children?: ReactNode;
    onChange?: (event: { target: { value: string } }) => void;
  };
  for (const child of Children.toArray(node)) {
    if (!isValidElement<Props>(child)) continue;
    if (child.props.id === id && child.props.onChange) {
      child.props.onChange({ target: { value } });
      return true;
    }
    if (changeField(child.props.children, id, value)) return true;
  }
  return false;
}

test('G-SW-5Y-ON-DAY completes the questionnaire without Row E answers', () => {
  let draft = createDraft();
  const dispatch: FormKit['dispatch'] = (action) => {
    draft = draftReducer(draft, action);
  };
  dispatch({ type: 'date', date: '2026-12-04' });
  const kit = () => form(draft, 'zh-CN', dispatch);
  const next = (step: number) => {
    expect(validateStep(draft)).toEqual({});
    expect(stepSequence(draft)[draft.step + 1]).toBe(step);
    dispatch({ type: 'step', step });
  };
  dispatch({
    type: 'timeline',
    patch: { dateOfBirth: '1992-04-10', nationality: 'IND' },
  });
  next(1);
  for (const key of screeningKeys)
    dispatch({ type: 'screening', key, answer: 'no' });
  next(2);
  const episodes = () => EpisodesStep({ form: kit() });
  const add = Children.toArray(episodes().props.children).at(-1);
  expect(isValidElement<{ onClick: () => void }>(add)).toBe(true);
  if (isValidElement<{ onClick: () => void }>(add)) add.props.onClick();
  for (const [id, value] of [
    ['route', 'SKILLED_WORKER'],
    ['from', '2021-06-01'],
    ['to', '2027-05-31'],
    ['soc', '2136'],
    ['salary', '52000'],
  ])
    expect(changeField(episodes(), `episode-0-${id}`, value)).toBe(true);
  expect(renderToStaticMarkup(<EpisodesStep form={kit()} />)).not.toContain(
    'id="episode-0-row-e-qualifying"',
  );
  next(3);
  next(4);
  // The step has state of its own, so a page has to show it.
  let income: ReactNode;
  const Income = () => {
    income = IncomeStep({ form: kit() });
    return null;
  };
  for (const year of ['2021-22', '2022-23', '2023-24', '2024-25', '2025-26']) {
    renderToStaticMarkup(<Income />);
    expect(changeField(income, `${year}-earnings`, '52000')).toBe(true);
  }
  next(5);
  next(6);
  next(7);
  for (const [id, value] of [
    ['english', 'B2'],
    ['life', 'passed'],
  ])
    expect(changeField(EnglishStep({ form: kit() }), id, value)).toBe(true);
  next(8);
  expect(
    changeField(DateStep({ form: kit() }), 'simulationDate', '2026-06-01'),
  ).toBe(true);
  expect(renderToStaticMarkup(<DateStep form={kit()} />)).not.toContain(
    'id="episode-0-row-e-qualifying"',
  );
  expect(validateStep(draft)).toEqual({});
  for (const { pathways } of ukModule.run(draft, 'zh-CN').columns)
    expect(pathways[0]).toMatchObject({
      status: 'LIKELY_ELIGIBLE',
      earliestDate: '2026-06-01',
    });
  expect(draft.timeline.episodes[0].retainedTier2Application).toBeUndefined();
  expect(draft.timeline.episodes[0].skilledWorkerRowE).toBeUndefined();
});

// Add a permission through the same controls used in the blank questionnaire.
function enterPermission(
  kit: () => FormKit,
  index: number,
  answers: string[][],
) {
  const step = () => EpisodesStep({ form: kit() });
  const add = Children.toArray(step().props.children).at(-1);
  if (!isValidElement<{ onClick: () => void }>(add))
    throw new Error('Permission add button missing');
  add.props.onClick();
  for (const [field, value] of answers)
    expect(changeField(step(), `episode-${index}-${field}`, value)).toBe(true);
}

test.each([
  {
    start: '2020-11-30',
    soc: '2114',
    pay: 30000,
    hours: 25,
    ordinary: 'FAIL',
    rowEGoing: 'PASS',
    rate: 41500,
  },
  {
    start: '2020-11-30',
    soc: '2114',
    pay: 54000,
    hours: 50,
    ordinary: 'PASS',
    rowEGoing: 'FAIL',
    rate: 41500,
  },
  {
    start: '2021-01-15',
    soc: '2114',
    pay: 30000,
    hours: 25,
    ordinary: 'FAIL',
    rowEGoing: 'PASS',
    rate: 41500,
  },
  {
    start: '2021-01-15',
    soc: '2162',
    pay: 30000,
    hours: 27,
    ordinary: 'FAIL',
    rowEGoing: 'PASS',
    rate: 37400,
  },
  {
    // SRC-017 Table 2 maps the same R&D manager role from SOC 2010 2150.
    start: '2021-01-15',
    soc: '2161',
    historicalSoc: '2150',
    pay: 30000,
    hours: 25,
    ordinary: 'FAIL',
    rowEGoing: 'PASS',
    rate: 40000,
  },
  {
    start: '2021-01-15',
    soc: '2161',
    historicalSoc: '2150',
    pay: 24000,
    hours: 20,
    ordinary: 'FAIL',
    rowEGoing: 'PASS',
    rate: 40000,
  },
  {
    start: '2021-01-15',
    soc: '2114',
    pay: 43000,
    hours: 40,
    ordinary: 'PASS',
    rowEGoing: 'FAIL',
    rate: 41500,
  },
])(
  'a blank questionnaire uses known or confirmed Tier 2 history ($start, SOC $soc, $hours hours)',
  ({ start, soc, historicalSoc, pay, hours, ordinary, rowEGoing, rate }) => {
    let draft = createDraft();
    const filing = '2026-12-03';
    const dispatch: FormKit['dispatch'] = (action) => {
      draft = draftReducer(draft, action);
    };
    dispatch({ type: 'date', date: filing });
    dispatch({
      type: 'timeline',
      patch: { dateOfBirth: '1981-11-01', nationality: 'IND' },
    });
    const kit = () => form(draft, 'en', dispatch);
    const closure = cl.values.skilledWorkerTier2ClosureDate.value;
    const knownTier2 = start < closure;
    enterPermission(kit, 0, [
      ['from', start],
      ['to', '2021-12-31'],
    ]);
    enterPermission(kit, 1, [
      ['from', '2022-01-01'],
      ['to', '2027-01-01'],
      ['soc', soc],
      ['salary', String(pay)],
      // Off the earlier list, which this tool does not hold (task 221
      // follow-up finding 1).
      ['isl', 'no'],
    ]);

    const fields = (index: number) =>
      SkilledWorkerRowEFields({
        form: kit(),
        episode: draft.timeline.episodes[index],
        index,
      });
    const prefix = 'episode-1-row-e';
    const retained = 'episode-0-row-e-retained-application';
    for (const step of [
      <EpisodesStep form={kit()} />,
      <DateStep form={kit()} />,
    ]) {
      const markup = renderToStaticMarkup(step);
      expect(markup.includes(`id="${retained}"`)).toBe(!knownTier2);
      // Task 194: every post-closure grant in the window is asked, not only
      // the first, so the 2022 grant is asked in both histories.
      expect(markup).toContain(`id="${prefix}-retained-application"`);
      expect(markup.includes(`id="${prefix}-qualifying"`)).toBe(knownTier2);
      if (!knownTier2)
        expect(markup).toContain(
          `before ${cl.values.skilledWorkerTier2ClosureTime.value} UK time on ${closure}`,
        );
    }
    const checks = (input = draft) =>
      ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map((id) => getCheck(input, id));
    const statuses = () => checks().map((check) => check?.status);
    const belowFloor = pay < cl.values.skilledWorkerSettlementSalaryRowE.value;
    const beforeEvidence = [belowFloor ? 'FAIL' : 'UNKNOWN', 'UNKNOWN'];
    // Known to fail on the filing date, the going rate leaves a later one
    // (task 288): the checks are for that day, and say what is short on this.
    const later = rowEGoing === 'FAIL';
    const confirmed = later
      ? ['PASS', 'PASS']
      : [belowFloor ? 'FAIL' : 'PASS', rowEGoing];
    const notYet = `Not yet met or confirmed on ${filing}:`;
    expect(getCheck(draft, 'CL-SW-RESIDENCE-5Y')?.status).toBe('PASS');
    if (!knownTier2) {
      const blank = checks();
      expect(statuses()).toEqual([ordinary, ordinary]);
      expect(checks(readBack(draft))).toEqual(blank);
      expect(changeField(fields(0), retained, 'no')).toBe(true);
      expect(checks()).toEqual(blank);
      const decodedNo = readBack(draft);
      expect(decodedNo.timeline.episodes[0].retainedTier2Application).toBe(
        false,
      );
      expect(checks(decodedNo)).toEqual(blank);
      expect(changeField(fields(0), retained, '')).toBe(true);
      expect(checks()).toEqual(blank);
      expect(changeField(fields(0), retained, 'yes')).toBe(true);
    }
    expect(draft.timeline.episodes[1].skilledWorkerRowE).toBeUndefined();
    expect(statuses()).toEqual(beforeEvidence);
    expect(checks(readBack(draft))).toEqual(checks());
    expect(checks()[1]?.sources).toContainEqual({
      srcId: 'SRC-792',
      locator: 'Implementation, PDF pp. 4–5',
    });
    for (const locale of ['en', 'zh-CN'] as const) {
      const html = renderToStaticMarkup(
        <EpisodesStep form={form(draft, locale)} />,
      );
      expect(html).toContain(
        locale === 'en' ? 'historical SOC 2010 code' : '当时的 SOC 2010 代码',
      );
      if (historicalSoc) expect(html).toContain(historicalSoc);
      expect(html).not.toContain(`id="${prefix}-transition"`);
    }
    expect(changeField(fields(1), `${prefix}-qualifying`, 'yes')).toBe(true);
    expect(changeField(fields(1), `${prefix}-eligiblePay`, String(pay))).toBe(
      true,
    );
    expect(changeField(fields(1), `${prefix}-periods`, 'yes')).toBe(true);
    expect(statuses()).toEqual(beforeEvidence);
    expect(checks(readBack(draft))).toEqual(checks());

    expect(changeField(fields(1), `${prefix}-weeklyHours`, String(hours))).toBe(
      true,
    );
    const generalHours = cl.values.skilledWorkerGeneralSalaryWeeklyHours.value;
    if (hours > generalHours) {
      expect(statuses()).toEqual(later ? confirmed : ['UNKNOWN', rowEGoing]);
      if (later)
        for (const check of checks())
          expect(check?.explanation).toContain(notYet);
      expect(checks(readBack(draft))).toEqual(checks());
      expect(
        changeField(
          fields(1),
          `${prefix}-cappedPay`,
          String((pay * generalHours) / hours),
        ),
      ).toBe(true);
    }
    expect(statuses()).toEqual(confirmed);
    if (!later) expect(checks()[0]?.explanation).toContain('SW 24.3 row E');
    expect(checks()[0]?.explanation).toContain('£25,000');
    expect(checks()[1]?.explanation.includes(notYet)).toBe(later);
    const prorated = rate * (hours / cl.values.goingRateWeeklyHours.value);
    expect(checks()[1]?.explanation).toContain(
      `£${prorated.toLocaleString('en-GB')}`,
    );
    const shared = readBack(draft);
    expect(shared.timeline.episodes[0].retainedTier2Application).toBe(
      knownTier2 ? undefined : true,
    );
    expect(shared.timeline.episodes[1].skilledWorkerRowE?.weeklyHours).toBe(
      hours,
    );
    expect(checks(shared)).toEqual(checks());

    dispatch({ type: 'date', date: '2026-12-15' });
    expect(statuses()).toEqual(beforeEvidence);
    expect(draft.timeline.episodes[1].skilledWorkerRowE?.date).toBe(filing);
    const movedFromLink = readBack(draft);
    expect(checks(movedFromLink)).toEqual(checks());
    movedFromLink.simulationDate = filing;
    expect(checks(movedFromLink).map((check) => check?.status)).toEqual(
      confirmed,
    );
    dispatch({ type: 'date', date: filing });
    expect(statuses()).toEqual(confirmed);

    expect(changeField(fields(1), `${prefix}-qualifying`, 'no')).toBe(true);
    expect(statuses()).toEqual([ordinary, ordinary]);
    expect(
      renderToStaticMarkup(<EpisodesStep form={kit()} />).includes(
        `id="${retained}"`,
      ),
    ).toBe(!knownTier2);
    expect(checks(readBack(draft))).toEqual(checks());
  },
);

test.each([
  { start: '2021-01-15', cos: '2020-11-30' },
  { start: '2020-12-01', cos: undefined },
])(
  'a grant starting $start uses Row E only after the retained application is confirmed',
  ({ start, cos }) => {
    let draft = basic();
    const filing = '2026-12-03';
    draft.simulationDate = filing;
    draft.timeline.dateOfBirth = '1981-11-01';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: start,
        validTo: '2027-01-01',
        sponsorshipCertificateDate: cos,
        socCode: '2114',
        salary: 54000,
      },
    ];
    const dispatch: FormKit['dispatch'] = (action) => {
      draft = draftReducer(draft, action);
    };
    const fields = () =>
      SkilledWorkerRowEFields({
        form: form(draft, 'en', dispatch),
        episode: draft.timeline.episodes[0],
        index: 0,
      });
    const prefix = 'episode-0-row-e';
    const retained = `${prefix}-retained-application`;
    const statuses = (input = draft) =>
      ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map(
        (id) => getCheck(input, id)?.status,
      );
    const validate = () =>
      [2, 8].map((step) => validateStep({ ...draft, step }));
    for (const locale of ['en', 'zh-CN'] as const) {
      const kit = form(draft, locale);
      for (const step of [
        <EpisodesStep form={kit} />,
        <DateStep form={kit} />,
      ]) {
        const markup = renderToStaticMarkup(step);
        expect(markup).toContain(`id="${retained}"`);
        expect(markup).not.toContain(`id="${prefix}-qualifying"`);
        expect(markup).toContain(
          locale === 'en'
            ? 'CoS) issued before closure does not by itself show that the earlier rules applied.'
            : '关闭前签发的担保证明（CoS）本身不能证明申请适用旧规。',
        );
      }
    }
    expect(statuses()).toEqual(['PASS', 'PASS']);
    expect(validate()).toEqual([{}, {}]);
    expect(
      readBack(draft).timeline.episodes[0].retainedTier2Application,
    ).toBeUndefined();
    expect(changeField(fields(), retained, 'no')).toBe(true);
    expect(statuses()).toEqual(['PASS', 'PASS']);
    expect(validate()).toEqual([{}, {}]);
    for (const key of ['s', 'draft']) {
      const linked = linkedResultDraft(
        ukModule,
        `#${key}=${encodeDraft(draft)}`,
      )?.draft;
      expect(linked?.timeline.episodes[0].retainedTier2Application).toBe(false);
      expect(statuses(linked)).toEqual(['PASS', 'PASS']);
    }

    expect(changeField(fields(), retained, 'yes')).toBe(true);
    expect(statuses()).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(changeField(fields(), `${prefix}-qualifying`, 'yes')).toBe(true);
    expect(changeField(fields(), `${prefix}-eligiblePay`, '54000')).toBe(true);
    expect(changeField(fields(), `${prefix}-weeklyHours`, '0')).toBe(true);
    for (const errors of validate())
      expect(errors[`${prefix}-weeklyHours`]).toBe('error.positive');
    expect(changeField(fields(), `${prefix}-weeklyHours`, '50')).toBe(true);
    expect(changeField(fields(), `${prefix}-cappedPay`, '51840')).toBe(true);
    expect(changeField(fields(), `${prefix}-periods`, 'yes')).toBe(true);
    expect(validate()).toEqual([{}, {}]);
    // Known to fail on this date, the going rate leaves a later one, for which
    // row E would have to be confirmed again.
    expect(statuses(readBack(draft))).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(getCheck(readBack(draft), 'CL-SW-GOING-RATE')?.explanation).toMatch(
      new RegExp(`Not yet met or confirmed on ${filing}: .*£55,333\\.333`),
    );

    expect(changeField(fields(), retained, 'no')).toBe(true);
    expect(statuses()).toEqual(['PASS', 'PASS']);
    expect(draft.timeline.episodes[0].skilledWorkerRowE?.date).toBe(filing);
    expect(
      readBack(draft).timeline.episodes[0].skilledWorkerRowE,
    ).toBeUndefined();
  },
);

test('a blank questionnaire keeps ordinary Skilled Worker checks through renewals without a CoS date', () => {
  let draft = createDraft();
  const dispatch: FormKit['dispatch'] = (action) => {
    draft = draftReducer(draft, action);
  };
  dispatch({ type: 'date', date: '2027-02-01' });
  dispatch({
    type: 'timeline',
    patch: { dateOfBirth: '1981-11-01', nationality: 'IND' },
  });
  const kit = () => form(draft, 'en', dispatch);
  for (const [index, [from, to]] of [
    ['2022-01-01', '2024-12-31'],
    ['2025-01-01', '2026-12-31'],
    ['2027-01-01', '2029-12-31'],
  ].entries())
    enterPermission(kit, index, [
      ['from', from],
      ['to', to],
      ['soc', '2134'],
      ['salary', '41500'],
    ]);
  for (const step of [
    <EpisodesStep form={kit()} />,
    <DateStep form={kit()} />,
  ]) {
    const markup = renderToStaticMarkup(step);
    // Task 194: each renewal is a separate candidate and stays optional.
    expect(markup.match(/id="episode-\d-row-e-retained-application"/g)).toEqual(
      [0, 1, 2].map(
        (index) => `id="episode-${index}-row-e-retained-application"`,
      ),
    );
    expect(markup).not.toContain('row-e-qualifying');
  }
  for (const input of [draft, readBack(draft)]) {
    expect(getCheck(input, 'CL-SW-RESIDENCE-5Y')?.status).toBe('PASS');
    for (const id of ['CL-SW-SALARY', 'CL-SW-GOING-RATE'])
      expect(getCheck(input, id)?.status).toBe('PASS');
    for (const episode of input.timeline.episodes) {
      expect(episode.sponsorshipCertificateDate).toBeUndefined();
      expect(episode.retainedTier2Application).toBeUndefined();
      expect(episode.skilledWorkerRowE).toBeUndefined();
    }
  }
});

test.each([
  {
    name: 'ordinary going rate alone can fail',
    date: '2026-12-03',
    salary: 31500,
    visible: true,
  },
  {
    name: 'the entered pay clears both ordinary checks',
    date: '2026-12-03',
    salary: 55000,
    visible: true,
  },
  {
    name: 'pay reaches the rate at 48 hours for SOC 2114',
    date: '2026-12-03',
    salary: 53120,
    visible: true,
  },
  {
    name: 'pay is one pound below the rate at 48 hours for SOC 2114',
    date: '2026-12-03',
    salary: 53119,
    visible: true,
  },
  {
    name: 'pay is below the Row E floor but going rate can pass at part-time hours',
    date: '2026-12-03',
    salary: 24999,
    visible: true,
  },
  {
    name: 'eligible allowances are still possible',
    date: '2026-11-30',
    salary: 24999,
    visible: true,
  },
  {
    name: 'ordinary salary is absent',
    date: '2026-12-03',
    salary: undefined,
    visible: true,
  },
  { name: 'SOC is absent', date: '2026-12-03', soc: '', visible: true },
  {
    name: 'current SOC maps to a historical code on the list',
    date: '2026-12-03',
    soc: '2162',
    visible: true,
  },
  {
    name: 'current SOC is neither listed nor mapped',
    date: '2026-12-03',
    soc: '2134',
    visible: true,
  },
  {
    name: 'grant has left the five-year window',
    date: '2026-12-03',
    end: '2021-12-02',
    visible: false,
  },
  {
    name: 'grant ends on the first day of the window',
    date: '2026-12-03',
    end: '2021-12-03',
    visible: true,
  },
  {
    name: 'no renewal after the grant ended',
    date: '2027-02-01',
    visible: false,
  },
  {
    name: 'grant has a known post-closure CoS',
    date: '2026-12-03',
    cos: '2020-12-02',
    visible: false,
  },
  {
    name: 'grant has a known pre-closure CoS',
    date: '2026-12-03',
    cos: '2020-11-30',
    visible: true,
  },
  {
    name: 'grant has a CoS issued on the closure day',
    date: '2026-12-03',
    cos: '2020-12-01',
    visible: true,
  },
  {
    name: 'grant was as a dependant',
    date: '2026-12-03',
    dependant: true,
    visible: false,
  },
])(
  'filters the retained-grant answer by the shared rule ($name)',
  (scenario) => {
    const draft = basic();
    draft.simulationDate = scenario.date;
    const earlier = {
      route: 'SKILLED_WORKER' as const,
      role: scenario.dependant ? ('DEPENDANT' as const) : ('MAIN' as const),
      validFrom: '2021-01-15',
      validTo: scenario.end ?? '2022-12-31',
      retainedTier2Application: true,
      sponsorshipCertificateDate: scenario.cos,
    };
    const current = {
      route: 'SKILLED_WORKER' as const,
      role: 'MAIN' as const,
      validFrom:
        scenario.end === '2021-12-02'
          ? '2021-12-03'
          : scenario.end === '2021-12-03'
            ? '2021-12-04'
            : '2023-01-01',
      validTo: '2027-01-01',
      socCode: scenario.soc === undefined ? '2114' : scenario.soc || undefined,
      salary: 'salary' in scenario ? scenario.salary : 30000,
    };
    draft.timeline.episodes = [earlier, current];
    const id = 'episode-0-row-e-retained-application';
    expect(salaryFields(draft).includes(id)).toBe(scenario.visible);
    expect(
      renderToStaticMarkup(<DateStep form={form(draft)} />).includes(id),
    ).toBe(scenario.visible);
    const shared = readBack(draft);
    expect(shared.timeline.episodes[0].retainedTier2Application).toBe(
      scenario.visible ? true : undefined,
    );
    expect(draft.timeline.episodes[0].retainedTier2Application).toBe(true);
    expect(
      ukModule.decodeDraft({
        ...draft,
        timeline: {
          ...draft.timeline,
          episodes: [{ ...earlier, retainedTier2Application: 'yes' }],
        },
      }),
    ).toBeUndefined();
  },
);

test.each([
  {
    salary: 43000,
    eligiblePay: 43000,
    hours: 37.5,
    expected: ['PASS', 'PASS'],
  },
  {
    salary: 30000,
    eligiblePay: 24000,
    hours: 37.5,
    expected: ['FAIL', 'FAIL'],
  },
  {
    salary: 43000,
    eligiblePay: 43000,
    hours: 40,
    expected: ['PASS', 'PASS'],
  },
  {
    salary: 30000,
    eligiblePay: 30000,
    hours: 37.5,
    expected: ['FAIL', 'FAIL'],
  },
])(
  'unanswered retained application ignores prefilled Row E evidence ($salary, $eligiblePay, $hours)',
  ({ salary, eligiblePay, hours, expected }) => {
    const draft = basic();
    draft.simulationDate = '2026-12-03';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-01-15',
        validTo: '2027-01-01',
        socCode: '2114',
        salary,
        // Off the earlier list, which this tool does not hold (task 221
        // follow-up finding 1).
        immigrationSalaryList: false,
        skilledWorkerRowE: {
          date: draft.simulationDate,
          qualifying: true,
          eligiblePay,
          weeklyHours: hours,
          payPeriodsMet: true,
        },
      },
    ];
    expect(salaryFields(draft)).toContain(
      'episode-0-row-e-retained-application',
    );
    expect(salaryFields(draft)).not.toContain('episode-0-row-e-weeklyHours');
    expect(
      readBack(draft).timeline.episodes[0].skilledWorkerRowE,
    ).toBeUndefined();
    expect(draft.timeline.episodes[0].skilledWorkerRowE?.weeklyHours).toBe(
      hours,
    );
    const shared = readBack(draft);
    for (const input of [draft, shared]) {
      expect(
        ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map(
          (id) => getCheck(input, id)?.status,
        ),
      ).toEqual(expected);
    }
  },
);

// Task 194 rewrote the task 191 "only the first post-closure grant" case:
// SRC-792 sets no latest grant date, so the later grant's answer is read too.
test.each([true, false, undefined])(
  'a later post-closure grant keeps its own retained application answer (%s)',
  (priorAnswer) => {
    const draft = basic();
    draft.simulationDate = '2026-12-03';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-01-15',
        validTo: '2022-12-31',
        retainedTier2Application: priorAnswer,
      },
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2023-01-01',
        validTo: '2027-01-01',
        socCode: '2114',
        salary: 31500,
        retainedTier2Application: true,
        skilledWorkerRowE: {
          date: draft.simulationDate,
          qualifying: true,
          eligiblePay: 31500,
          weeklyHours: 25,
          payPeriodsMet: true,
        },
      },
    ];
    const shared = readBack(draft);
    expect(getCheck(shared, 'CL-SW-SALARY')?.status).toBe('PASS');
    expect(getCheck(shared, 'CL-SW-GOING-RATE')?.status).toBe('PASS');
    expect(
      shared.timeline.episodes.map((e) => e.retainedTier2Application),
    ).toEqual([priorAnswer, true]);

    const child = minor();
    child.simulationDate = draft.simulationDate;
    child.principal!.episodes = draft.timeline.episodes;
    const markup = renderToStaticMarkup(<DateStep form={form(child)} />);
    for (const index of [0, 1])
      expect(markup).toContain(
        `id="principal-episode-${index}-row-e-retained-application"`,
      );
    expect(
      readBack(child).principal?.episodes.map(
        (e) => e.retainedTier2Application,
      ),
    ).toEqual([priorAnswer, true]);
  },
);

test.each(['en', 'zh-CN'] as const)(
  'each post-closure grant asks its own retained application question (%s)',
  (locale) => {
    let draft = basic();
    draft.simulationDate = '2026-12-03';
    draft.timeline.dateOfBirth = '1981-11-01';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-01-15',
        validTo: '2022-12-31',
      },
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2023-01-01',
        validTo: '2027-01-01',
        socCode: '2114',
        salary: 31500,
      },
    ];
    const dispatch: FormKit['dispatch'] = (action) => {
      draft = draftReducer(draft, action);
    };
    const kit = () => form(draft, locale, dispatch);
    const fields = (index: number) =>
      SkilledWorkerRowEFields({
        form: kit(),
        episode: draft.timeline.episodes[index],
        index,
      });
    const retained = (index: number) =>
      `episode-${index}-row-e-retained-application`;
    const prefix = 'episode-1-row-e';
    const asked = () =>
      [<EpisodesStep form={kit()} />, <DateStep form={kit()} />].map((step) => {
        const markup = renderToStaticMarkup(step);
        return [0, 1].filter((index) =>
          markup.includes(`id="${retained(index)}"`),
        );
      });
    const results = (input: Draft) =>
      ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map((id) =>
        runSimulation(activeUkAnswers(input), locale).byRuleSet[
          'current-law-2026-11'
        ]!.rules.find((rule) => rule.id === id)!,
      );
    const statuses = () => results(draft).map(({ status }) => status);
    const linked = () =>
      ['s', 'draft'].map(
        (key) =>
          linkedResultDraft(ukModule, `#${key}=${encodeDraft(draft)}`)!.draft!,
      );
    const ordinary = ['PASS', 'FAIL'];

    expect(asked()).toEqual([
      [0, 1],
      [0, 1],
    ]);
    expect(statuses()).toEqual(ordinary);
    expect(changeField(fields(0), retained(0), 'no')).toBe(true);
    expect(changeField(fields(1), retained(1), 'no')).toBe(true);
    expect(statuses()).toEqual(ordinary);
    expect(changeField(fields(1), retained(1), 'yes')).toBe(true);
    expect(statuses()).toEqual(['UNKNOWN', 'UNKNOWN']);
    for (const [field, value] of [
      ['qualifying', 'yes'],
      ['eligiblePay', '31500'],
      ['weeklyHours', '25'],
      ['periods', 'yes'],
    ])
      expect(changeField(fields(1), `${prefix}-${field}`, value)).toBe(true);
    expect(validateStep({ ...draft, step: 8 })).toEqual({});
    expect(statuses()).toEqual(['PASS', 'PASS']);
    expect(results(draft)[0].explanation).toContain('SW 24.3 row E');
    expect(results(draft)[1].sources).toContainEqual(
      cl.values.skilledWorkerTier2ClosureDate.sources[0],
    );
    for (const shared of linked()) {
      expect(
        shared.timeline.episodes.map((e) => e.retainedTier2Application),
      ).toEqual([false, true]);
      expect(results(shared)).toEqual(results(draft));
    }

    // A CoS assigned after closure rules the later grant out, so its question
    // is hidden and its saved answer stays only in the local draft.
    dispatch({
      type: 'episode',
      index: 1,
      patch: { sponsorshipCertificateDate: '2020-12-02' },
    });
    expect(asked()).toEqual([[0], [0]]);
    expect(statuses()).toEqual(ordinary);
    expect(draft.timeline.episodes[1].retainedTier2Application).toBe(true);
    for (const shared of linked()) {
      expect(
        shared.timeline.episodes.map((e) => e.retainedTier2Application),
      ).toEqual([false, undefined]);
      expect(shared.timeline.episodes[1].skilledWorkerRowE).toBeUndefined();
      expect(results(shared)).toEqual(results(draft));
    }
  },
);

// Task 197 (review194-2 risk 1): two Skilled Worker permissions after closure,
// held by the applicant or by the principal applicant.
function retainedRow(person: 'applicant' | 'principal', locale: Locale) {
  const principal = person === 'principal';
  const episodes: ImmigrationEpisode[] = [
    {
      route: 'SKILLED_WORKER',
      role: 'MAIN',
      validFrom: '2021-01-15',
      validTo: '2022-12-31',
    },
    {
      route: 'SKILLED_WORKER',
      role: 'MAIN',
      validFrom: '2023-01-01',
      validTo: '2027-01-01',
      socCode: '2114',
      salary: 31500,
    },
  ];
  let draft = basic();
  draft.simulationDate = '2026-12-03';
  draft.timeline.dateOfBirth = '1981-11-01';
  if (principal) {
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'DEPENDANT',
        dependantOf: 'PARTNER',
        validFrom: '2023-01-01',
        validTo: '2027-01-01',
      },
    ];
    draft.principal = { ...basic().timeline, dateOfBirth: '1981-11-01' };
    draft.principal.episodes = episodes;
    draft.principalScreening = draft.screening;
    draft.principalCompleted = true;
  } else draft.timeline.episodes = episodes;
  const dispatch: FormKit['dispatch'] = (action) => {
    draft = draftReducer(draft, action);
  };
  const kit = () => form(draft, locale, dispatch);
  const owner = (input: Draft) =>
    principal ? input.principal! : input.timeline;
  const prefix = (index: number) =>
    `${principal ? 'principal-' : ''}episode-${index}-row-e`;
  // The settlement salary questions on the final step.
  const answer = (index: number, field: string, value: string) =>
    expect(
      changeField(
        SkilledWorkerRowEFields({
          form: kit(),
          episode: owner(draft).episodes[index],
          index,
          principal: principal ? draft.principal : undefined,
        }),
        `${prefix(index)}-${field}`,
        value,
      ),
    ).toBe(true);
  // The permission rows, edited where this person's permissions are entered.
  const edit = (index: number, answers: string[][]) => {
    if (principal) {
      dispatch({ type: 'principal-start' });
      dispatch({ type: 'step', step: 2 });
    }
    const step = () => {
      const active = activePersonDraft(draft);
      return EpisodesStep({
        form: {
          ...kit(),
          active,
          timeline: active.timeline,
          editingPrincipal: principal,
        },
      });
    };
    for (const [field, value] of answers)
      expect(changeField(step(), `episode-${index}-${field}`, value)).toBe(
        true,
      );
    if (principal) dispatch({ type: 'principal-return', completed: true });
  };
  const checks = (input: Draft) => {
    const active = activeUkAnswers(input);
    const result = principal
      ? runPrincipalSimulation(active, locale)!
      : runSimulation(active, locale);
    return ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map((id) =>
      result.byRuleSet['current-law-2026-11']!.rules.find(
        (rule) => rule.id === id,
      )!,
    );
  };
  const retained = (input: Draft) =>
    owner(input).episodes.map((e) => e.retainedTier2Application);
  // The local draft and both kinds of link, read back.
  const readBacks = () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    draftStorage(draft);
    return [
      draftStorage().draft!,
      ...['s', 'draft'].map(
        (key) =>
          linkedResultDraft(ukModule, `#${key}=${encodeDraft(draft)}`)!.draft!,
      ),
    ];
  };
  const asked = () =>
    renderToStaticMarkup(<DateStep form={kit()} />).match(
      /id="(?:principal-)?episode-\d-row-e-retained-application"/g,
    );
  return {
    draft: () => draft,
    dispatch,
    answer,
    edit,
    checks,
    statuses: (input = draft) => checks(input).map(({ status }) => status),
    retained,
    readBacks,
    asked,
    prefix,
  };
}

const retainedPeople = (['applicant', 'principal'] as const).flatMap((person) =>
  (['en', 'zh-CN'] as const).map(
    (locale): ['applicant' | 'principal', Locale] => [person, locale],
  ),
);

// Answer "yes" for the later permission and reuse its row through `reuse`:
// the same as clearing the answer by hand before the `refill` edits.
function expectRetainedDropped(
  person: 'applicant' | 'principal',
  locale: Locale,
  reuse: string[][],
  refill: string[][],
) {
  const reused = retainedRow(person, locale);
  const questions = [0, 1].map(
    (index) => `id="${reused.prefix(index)}-retained-application"`,
  );
  expect(reused.asked()).toEqual(questions);
  reused.answer(0, 'retained-application', 'no');
  reused.answer(1, 'retained-application', 'yes');
  expect(reused.statuses()).toEqual(['UNKNOWN', 'UNKNOWN']);

  reused.edit(1, [...reuse, ...refill]);
  const draft = reused.draft();
  expect(reused.retained(draft)).toEqual([false, undefined]);
  expect(reused.asked()).toEqual(questions);
  expect(reused.statuses()).toEqual(['PASS', 'FAIL']);

  const cleared = retainedRow(person, locale);
  cleared.answer(0, 'retained-application', 'no');
  cleared.answer(1, 'retained-application', 'yes');
  cleared.answer(1, 'retained-application', '');
  cleared.edit(1, refill);
  expect(cleared.draft()).toEqual(draft);
  expect(cleared.checks(cleared.draft())).toEqual(reused.checks(draft));

  for (const read of reused.readBacks()) {
    expect(reused.retained(read)).toEqual([false, undefined]);
    expect(reused.checks(read)).toEqual(reused.checks(draft));
  }
}

test.each(retainedPeople)(
  'the %s’s permission row switched to another route and back drops its retained application answer (%s)',
  (person, locale) =>
    // The review's steps: the row becomes Global Talent, then a Skilled
    // Worker row again for a different permission in the same run.
    expectRetainedDropped(
      person,
      locale,
      [
        ['route', 'GLOBAL_TALENT'],
        ['route', 'SKILLED_WORKER'],
      ],
      [
        ['from', '2023-01-01'],
        ['to', '2027-02-01'],
        ['soc', '2114'],
        ['salary', '31500'],
      ],
    ),
);

test.each(retainedPeople)(
  'the %s’s permission row switched to DEPENDANT and back to MAIN drops its retained application answer (%s)',
  (person, locale) =>
    expectRetainedDropped(
      person,
      locale,
      [
        ['role', 'DEPENDANT'],
        ['role', 'MAIN'],
      ],
      [],
    ),
);

test.each(retainedPeople)(
  'moving the filing date keeps the %s’s retained application answer (%s)',
  (person, locale) => {
    const kept = retainedRow(person, locale);
    kept.answer(0, 'retained-application', 'no');
    kept.answer(1, 'retained-application', 'yes');
    for (const [field, value] of [
      ['qualifying', 'yes'],
      ['eligiblePay', '31500'],
      ['weeklyHours', '25'],
      ['periods', 'yes'],
    ])
      kept.answer(1, field, value);
    expect(kept.statuses()).toEqual(['PASS', 'PASS']);

    kept.dispatch({ type: 'date', date: '2026-12-15' });
    // The route and role stay, so other fields of the same row keep the
    // answer too.
    kept.edit(1, [
      ['route', 'SKILLED_WORKER'],
      ['role', 'MAIN'],
      ['to', '2027-03-01'],
    ]);
    expect(kept.retained(kept.draft())).toEqual([false, true]);
    expect(kept.statuses()).toEqual(['UNKNOWN', 'UNKNOWN']);
    for (const read of kept.readBacks()) {
      expect(kept.retained(read)).toEqual([false, true]);
      expect(kept.checks(read)).toEqual(kept.checks(kept.draft()));
    }

    kept.dispatch({ type: 'date', date: '2026-12-03' });
    expect(kept.statuses()).toEqual(['PASS', 'PASS']);
    for (const read of kept.readBacks()) {
      expect(kept.retained(read)).toEqual([false, true]);
      expect(kept.checks(read)).toEqual(kept.checks(kept.draft()));
    }
  },
);

// Task 200 (review197-1 risk 2): the row keeps its route and role but is
// given the start date of another permission.
test.each(retainedPeople)(
  'the %s’s permission row given another start date drops its retained application answer (%s)',
  (person, locale) => {
    const from = '2022-12-15';
    expectRetainedDropped(person, locale, [], [['from', from]]);

    // The question asks about the permission the row now holds.
    const row = retainedRow(person, locale);
    row.edit(1, [['from', from]]);
    expect(
      renderToStaticMarkup(<DateStep form={form(row.draft(), locale)} />),
    ).toContain(
      t(
        person === 'principal'
          ? 'swRowE.principalRetainedHint'
          : 'swRowE.retainedHint',
        locale,
      )
        .replace('{from}', from)
        .replace('{to}', '2027-01-01')
        .replace('{date}', cl.values.skilledWorkerTier2ClosureDate.value)
        .replace('{time}', cl.values.skilledWorkerTier2ClosureTime.value),
    );

    // Task 204 (review200-1 suggestion 1): a "no" is dropped as well, and
    // changing back to the earlier start date does not bring either back.
    for (const answer of ['no', 'yes']) {
      const changed = retainedRow(person, locale);
      changed.answer(0, 'retained-application', 'no');
      changed.answer(1, 'retained-application', answer);
      expect(changed.retained(changed.draft())).toEqual([
        false,
        answer === 'yes',
      ]);
      changed.edit(1, [['from', from]]);
      expect(changed.retained(changed.draft())).toEqual([false, undefined]);
      changed.edit(1, [['from', '2023-01-01']]);
      const { episodes } =
        person === 'principal'
          ? changed.draft().principal!
          : changed.draft().timeline;
      expect(episodes[1].validFrom).toBe('2023-01-01');
      expect(changed.retained(changed.draft())).toEqual([false, undefined]);
      for (const read of changed.readBacks())
        expect(changed.retained(read)).toEqual([false, undefined]);
    }
  },
);

test.each(retainedPeople)(
  'a new end date keeps the %s’s retained application answer (%s)',
  (person, locale) => {
    const kept = retainedRow(person, locale);
    kept.answer(0, 'retained-application', 'no');
    kept.answer(1, 'retained-application', 'yes');
    for (const [field, value] of [
      ['qualifying', 'yes'],
      ['eligiblePay', '31500'],
      ['weeklyHours', '25'],
      ['periods', 'yes'],
    ])
      kept.answer(1, field, value);
    expect(kept.statuses()).toEqual(['PASS', 'PASS']);

    // The same start date entered again is not a new start date.
    kept.edit(1, [
      ['from', '2023-01-01'],
      ['to', '2027-03-01'],
    ]);
    expect(kept.retained(kept.draft())).toEqual([false, true]);
    expect(kept.statuses()).toEqual(['PASS', 'PASS']);
    for (const read of kept.readBacks()) {
      expect(kept.retained(read)).toEqual([false, true]);
      expect(kept.checks(read)).toEqual(kept.checks(kept.draft()));
    }
  },
);

test.each(['en', 'zh-CN'] as const)(
  'the date step offers in-place confirmation of dated settlement answers (%s)',
  (locale) => {
    const planned = '2026-12-15';
    for (const kind of ['worker', 'child', 'principal'] as const) {
      let draft = kind === 'worker' ? worker() : minor();
      if (kind === 'principal')
        draft.principal!.episodes = worker().timeline.episodes;
      draft.step = 8;
      const dispatch: FormKit['dispatch'] = (action) => {
        draft = draftReducer(draft, action);
      };
      const kit = () => form(draft, locale, dispatch);
      const step = () => renderToStaticMarkup(<DateStep form={kit()} />);
      const earlier =
        kind === 'child'
          ? draft.timeline.skilledWorkerChildBirth!.filing
          : (kind === 'principal' ? draft.principal! : draft.timeline)
              .episodes[0].skilledWorkerRowE;
      expect(earlier?.date).toBe(date);
      expect(steps[stepSequence(draft).at(-1)!]).toBe('date');
      expect(steps[9]).toBe('principal');
      expect(
        changeField(DateStep({ form: kit() }), 'simulationDate', planned),
      ).toBe(true);
      expect(earlier?.date).toBe(date);
      expect(step()).toContain(
        t('swSettlement.reviewDate', locale).replace('{date}', planned),
      );

      if (kind === 'child') {
        for (const [field, value] of [
          ['dependent-life', 'yes'],
          ['care', 'yes'],
          ['other-parent', 'SETTLED_OR_BRITISH'],
        ]) {
          expect(step()).toContain(`id="sw-child-${field}"`);
          expect(
            changeField(
              SkilledWorkerChildBirthFields({ form: kit() }),
              `sw-child-${field}`,
              value,
            ),
          ).toBe(true);
        }
        expect(getCheck(draft, 'CL-SW-CHILD')?.status).toBe('PASS');
        expect(draft.timeline.skilledWorkerChildBirth?.filing?.date).toBe(
          planned,
        );
      } else {
        const principal = kind === 'principal' ? draft.principal : undefined;
        const prefix = principal
          ? 'principal-episode-0-row-e'
          : 'episode-0-row-e';
        const fields = () =>
          SkilledWorkerRowEFields({
            form: kit(),
            episode: (kind === 'principal' ? draft.principal! : draft.timeline)
              .episodes[0],
            index: 0,
            principal: kind === 'principal' ? draft.principal : undefined,
          });
        expect(step()).toContain(`id="${prefix}-qualifying"`);
        for (const [field, value] of [
          ['qualifying', 'yes'],
          ['weeklyHours', '0'],
          ['weeklyHours', '25'],
          ['eligiblePay', '45000'],
          ['periods', 'yes'],
        ]) {
          expect(changeField(fields(), `${prefix}-${field}`, value)).toBe(true);
          if (value === '0')
            expect(validateStep(draft)[`${prefix}-weeklyHours`]).toBe(
              'error.positive',
            );
        }
        const person = kind === 'principal' ? draft.principal! : draft.timeline;
        expect(person.episodes[0].skilledWorkerRowE?.date).toBe(planned);
        expect(draft.principalCompleted).toBe(
          kind === 'principal' ? true : undefined,
        );
        expect(
          getCheck({ ...draft, timeline: person }, 'CL-SW-GOING-RATE')?.status,
        ).toBe('PASS');
      }
      expect(validateStep(draft)).toEqual({});
    }
  },
);

test.each(['en', 'zh-CN'] as const)(
  'pay-period guidance accounts for reduced or nil pay on a qualifying absence (%s)',
  (locale) => {
    const markup = renderToStaticMarkup(
      <EpisodesStep form={form(worker(), locale)} />,
    );
    const hint = markup.match(
      /id="episode-0-row-e-periods-hint"[^>]*>([^<]*)/,
    )?.[1];
    expect(hint).toMatch(
      locale === 'en'
        ? /qualifying absence under SW 24\.4\(b\).*month before applying.*return-to-work pay confirmed by your sponsor.*reduced or nil pay.*absence dates.*earlier PAYE records/
        : /SW 24\.4\(b\) 规定的休假.*递交前一个月内.*担保方确认的复工薪资.*薪资降低或为零.*核实休假日期.*更早的 PAYE 记录/,
    );
  },
);

test('Row E evidence stays in the local draft when known Tier 2 work leaves the window', () => {
  const original = worker();
  const moved = draftReducer(original, { type: 'date', date: '2027-01-01' });
  expect(salaryFields(moved)).not.toContain('episode-0-row-e-qualifying');
  expect(moved.timeline.episodes[0].skilledWorkerRowE).toEqual(
    original.timeline.episodes[0].skilledWorkerRowE,
  );
  expect(
    readBack(moved).timeline.episodes[0].skilledWorkerRowE,
  ).toBeUndefined();
  expect(getCheck(moved, 'CL-SW-GOING-RATE')?.status).toBe('FAIL');
  expect(
    getCheck(draftReducer(moved, { type: 'date', date }), 'CL-SW-GOING-RATE'),
  ).toEqual(getCheck(original, 'CL-SW-GOING-RATE'));
});

test('a saved Row E no remains confirmed on a later filing date', () => {
  const initial = worker();
  initial.timeline.episodes[0].skilledWorkerRowE!.qualifying = false;
  const moved = draftReducer(initial, { type: 'date', date: '2026-12-15' });
  const draft = readBack(moved);
  expect(draft.timeline.episodes[0].skilledWorkerRowE).toEqual({
    date,
    qualifying: false,
  });
  const markup = renderToStaticMarkup(<DateStep form={form(draft)} />);
  expect(markup).toContain('<option value="no" selected="">No</option>');
  expect(markup).not.toContain(
    'Your earlier answers were for a different date.',
  );
  expect(getCheck(draft, 'CL-SW-SALARY')?.status).toBe('FAIL');

  let edited = moved;
  const dispatch: FormKit['dispatch'] = (action) => {
    edited = draftReducer(edited, action);
  };
  expect(
    changeField(
      SkilledWorkerRowEFields({
        form: form(edited, 'en', dispatch),
        episode: moved.timeline.episodes[0],
        index: 0,
      }),
      'episode-0-row-e-qualifying',
      'yes',
    ),
  ).toBe(true);
  expect(edited.timeline.episodes[0].skilledWorkerRowE).toEqual({
    date: moved.simulationDate,
    qualifying: true,
  });
  expect(getCheck(edited, 'CL-SW-SALARY')?.status).toBe('UNKNOWN');
});

test.each(['en', 'zh-CN'] as const)(
  'salary hints state the return-to-work rule and local punctuation (%s)',
  (locale) => {
    const draft = worker();
    draft.timeline.episodes[0].skilledWorkerRowE!.weeklyHours = 50;
    const kit = form(draft, locale);
    const markup = renderToStaticMarkup(<EpisodesStep form={kit} />);
    const hint =
      locale === 'en'
        ? /returned from one in the month before applying for settlement.*salary on return to work as confirmed by your sponsor/
        : /递交前一个月内从该类休假复工，请填写担保方确认的复工薪资。/;
    for (const id of [
      'episode-0-salary-hint',
      'episode-0-row-e-eligiblePay-hint',
    ])
      expect(markup.match(new RegExp(`id="${id}"[^>]*>([^<]*)`))?.[1]).toMatch(
        hint,
      );
    expect(markup).toContain(
      locale === 'en' ? `For filing on ${date},` : `递交日 ${date} 核对`,
    );
    expect(markup).toContain(locale === 'en' ? '2111, 2112' : '2111、2112');
    expect(markup).toContain(
      locale === 'en' ? '48 hours per week count.' : '48 小时。',
    );
  },
);

// The assessment matches origin/main except for missing evidence with known
// Tier 2 history.
test.each(legacy.cases)(
  'baseline uk / task 191 old draft and link / $name',
  ({ name, raw, link }) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(raw) });
    const local = draftStorage().draft!;
    const shared = decodeDraft(link)!;
    expect(local.completed).toBe(true);
    expect(shared.completed).toBe(true);

    const knownTier2 = name === 'tier2-still-in-window';
    // Task 194 asks every post-closure grant in the window whose CoS is blank
    // or not after closure. Unlisted cases have one such grant, the first.
    const retained: Record<string, number[]> = {
      'tier2-outside-window': [1],
      'tier2-still-in-window': [1],
      'later-grant-with-old-cos': [0, 1],
      'later-grant-with-new-cos': [1],
      'confirmed-post-closure-cos': [],
      'every-grant-has-post-closure-cos': [],
      'ordinary-no-cos-renewals': [0, 1, 2],
    };
    const assess = (draft: Draft) => {
      const current = draft.timeline.episodes.length - 1;
      for (const index of draft.timeline.episodes.keys()) {
        const fields = salaryFields(draft, index);
        expect(fields.includes(`episode-${index}-row-e-qualifying`)).toBe(
          knownTier2 && index === current,
        );
        expect(
          fields.includes(`episode-${index}-row-e-retained-application`),
        ).toBe((retained[name] ?? [0]).includes(index));
      }
      const ordinary = structuredClone(draft);
      if (knownTier2) {
        for (const id of ['CL-SW-SALARY', 'CL-SW-GOING-RATE'])
          expect(getCheck(draft, id)?.status).toBe('UNKNOWN');
        ordinary.timeline.episodes[current].skilledWorkerRowE = {
          date: ordinary.simulationDate,
          qualifying: false,
        };
      }
      return bothLocales((locale) =>
        assessment(ukModule.run(ordinary, locale)),
      );
    };
    expectBaseline(
      mergeEqual({ saved: assess(local), shared: assess(shared) }),
    );
  },
);

test('baseline uk / task 191 Skilled Worker ending link', () => {
  expectBaseline(
    bothLocales((locale) => {
      const page = readPageResult(ukModule, locale, legacy.gameEnding.link);
      expect(page.kept).toBe(true);
      for (const episode of page.draft!.timeline.episodes)
        expect(episode.retainedTier2Application).toBeUndefined();
      for (const id of ['CL-SW-SALARY', 'CL-SW-GOING-RATE'])
        expect(getCheck(page.draft!, id)?.status).toBe('PASS');
      return assessment(page.result!);
    }),
  );
});
