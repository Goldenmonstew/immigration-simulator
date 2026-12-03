import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import type { FormKit } from '../app/uk/simulate/form-kit';
import { DateStep } from '../app/uk/simulate/steps/date';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import {
  SkilledWorkerChildBirthFields,
  SkilledWorkerRowEFields,
} from '../app/uk/simulate/steps/skilled-worker-settlement';
import { t } from '../i18n';
import { punct } from '../i18n/punctuation';
import {
  activeUkAnswers,
  createDraft,
  currentEpisode,
  draftReducer,
  needsPrincipal,
  stepSequence,
  steps,
  validateStep,
} from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { sourceLink } from '../lib/source-link';
import { ukModule } from '../lib/uk-module';
import { fingerprint } from './baseline';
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
              'error.number',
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

test.each(legacy.cases)(
  'matches origin/main old drafts and links except for material Row E uncertainty ($name)',
  ({ name, raw, link, expected }) => {
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(raw) });
    const local = draftStorage().draft!;
    const shared = decodeDraft(link)!;
    expect(local.completed).toBe(true);
    expect(shared.completed).toBe(true);

    const possible =
      name === 'tier2-still-in-window' || name === 'later-grant-with-old-cos';
    for (const locale of ['en', 'zh-CN'] as const) {
      for (const draft of [local, shared]) {
        const index = draft.timeline.episodes.length - 1;
        expect(
          salaryFields(draft, index).includes(
            `episode-${index}-row-e-qualifying`,
          ),
        ).toBe(possible);
        if (possible) {
          for (const id of ['CL-SW-SALARY', 'CL-SW-GOING-RATE'])
            expect(getCheck(draft, id)?.status).toBe('UNKNOWN');
        } else {
          expect(fingerprint(ukModule.run(draft, locale))).toBe(
            expected[locale].fingerprint,
          );
        }
      }
    }
  },
);
