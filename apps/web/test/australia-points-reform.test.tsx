// The points test reform (F2026L01742) on the site: the changes in force from
// 16 December 2026 and the test for applications lodged from 1 July 2027.
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { AuFullPathId } from '@uk-immigration/engine/australia';
import { australiaSkilledParameters } from '@uk-immigration/policy-data/australia';
import AustraliaPolicyPage from '../app/australia/policy/page';
import { AustraliaWhatIfControls } from '../app/australia/whatif/controls';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import {
  checkAustraliaStep,
  type AustraliaDraft,
} from '../lib/australia-draft';
import { australiaMachine as machine } from '../lib/australia-machine';
import { australiaModule as au } from '../lib/australia-module';
import { firstSentence } from '../lib/gap-summary';
import type { Question } from '../lib/machine';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { readWhatIfDraft } from '../lib/whatif';

const today = '2026-12-22';
// The last day of the current test and the first of the new one.
const [lastDay, firstDay] = ['2027-06-30', '2027-07-01'];
const render = (node: React.ReactNode, locale: 'zh-CN' | 'en') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const walk = (questions: Question[]): Question[] =>
  questions.flatMap((question) => [
    question,
    ...walk(
      question.type === 'group' || question.type === 'set'
        ? question.children
        : question.type === 'list'
          ? question.rows
          : [],
    ),
  ]);
const skillsQuestions = (
  draft: AustraliaDraft,
  locale: 'en' | 'zh-CN' = 'en',
) =>
  walk(
    machine
      .getQuestions(draft, 3, locale, today)
      .flatMap(({ questions }) => questions),
  );
const find = (draft: AustraliaDraft, id: string, locale?: 'zh-CN') =>
  skillsQuestions(draft, locale).find((question) => question.id === id);
const set = (draft: AustraliaDraft, id: string, value: string | null) =>
  machine.applyEdit(draft, { type: 'set', id, value }, today);
const switchTo = (draft: AustraliaDraft, id: string, option: string) =>
  machine.applyEdit(draft, { type: 'switchGroup', id, option }, today);
const check = (draft: AustraliaDraft, id: string) =>
  au
    .run(draft, 'en')
    .columns[0].pathways.flatMap(({ checks }) => checks)
    .find((item) => item.id === id)!;
const invitedScore = (draft: AustraliaDraft) =>
  check(draft, 'AU-189-PT-invited-score');

test('the relationship question belongs to a written points invitation', () => {
  const id = 'au-skills-invitations-AU-189-PT';
  const question = `${id}-partnerPointsLost`;
  const draft: AustraliaDraft = {
    ...machine.createDraft({ today }),
    pathway: 'AU-189-PT',
    step: 3,
  };
  expect(find(draft, question)).toBeUndefined();
  expect(find(switchTo(draft, id, 'awaiting'), question)).toBeUndefined();
  const invited = switchTo(draft, id, 'details');
  for (const locale of [undefined, 'zh-CN'] as const)
    expect(find(invited, question, locale)).toMatchObject({
      type: 'boolean',
      label: t('au.field.partnerPointsLost', locale ?? 'en'),
      hint: t('au.form.partnerPointsLostHint', locale ?? 'en'),
      state: 'unanswered',
    });
  expect(
    machine.applyEdit(
      invited,
      { type: 'set', id: question, value: 'yes' },
      today,
    ).skills?.invitations,
  ).toEqual({ 'AU-189-PT': { partnerPointsLost: true } });
  // The National Innovation visa has no points test.
  const innovation = switchTo(
    { ...draft, pathway: 'AU-858' },
    'au-innovation-invitation',
    'details',
  );
  expect(find(innovation, 'au-innovation-invitation-deadline')).toBeDefined();
  expect(
    find(innovation, 'au-innovation-invitation-partnerPointsLost'),
  ).toBeUndefined();
});

test('an old link opens as before, and the new answer travels in links', () => {
  // The payload a link held before the question: 55 points, 65 invited.
  const old = {
    version: 1,
    step: 6,
    completed: true,
    simulationDate: '2026-12-16',
    pathway: 'AU-189-PT',
    dateOfBirth: '1995-01-01',
    english: { passport: 'GB', test: 'none' },
    skills: {
      invitations: {
        'AU-189-PT': {
          issued: '2026-12-01',
          deadline: '2027-01-30',
          score: 65,
        },
      },
      points: {
        overseasMonths: 60,
        australianMonths: 0,
        professionalMonths: 0,
        education: 'bachelor',
        specialistStudyYears: 0,
        australianStudy: { qualifying: false },
        communityLanguageCredential: false,
        partner: 'none',
      },
    },
  } satisfies AustraliaDraft;
  const link = Buffer.from(
    JSON.stringify({ country: 'au', v: 1, draft: old }),
  ).toString('base64url');
  const opened = linkedResultDraft(au, '#s=' + link)!.draft!;
  expect(opened).toEqual(old);
  expect(invitedScore(opened).status).toBe('NOT_MET');
  const answered: AustraliaDraft = {
    ...old,
    skills: {
      ...old.skills,
      invitations: {
        'AU-189-PT': {
          ...old.skills.invitations['AU-189-PT'],
          partnerPointsLost: true,
        },
      },
    },
  };
  const shared = linkedResultDraft(au, '#s=' + encodeDraft(au, answered))!;
  expect(shared.draft).toEqual(answered);
  expect(invitedScore(shared.draft!)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-669'],
  });
});

test('an earlier invitation lodged from 1 July 2027 tells the gap list why the waiver is uncertain', () => {
  const draft: AustraliaDraft = {
    ...before,
    simulationDate: firstDay,
    skills: {
      invitations: {
        'AU-189-PT': {
          issued: '2027-06-15',
          deadline: '2027-08-14',
          score: 80,
          partnerPointsLost: true,
        },
      },
      points: {
        ...before.skills.points,
        skillLevel1Months: 0,
        skillLevel2Months: 0,
        priorityOccupation: false,
        partnerAtInvitation: 'notIncluded',
      },
    },
  };
  for (const locale of ['en', 'zh-CN'] as const) {
    const { status, explanation } = au
      .run(draft, locale)
      .columns[0].pathways[0].checks.find(
        ({ id }) => id === 'AU-189-PT-invited-score',
      )!;
    expect(status).toBe('UNKNOWN');
    const first = firstSentence(explanation, locale);
    for (const part of ['189.224(1A)(a)', 'Part 6D.11', 'Part 6D.8', firstDay])
      expect(first).toContain(part);
  }
});

test('the policy page dates the change and lists its pending details', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(<AustraliaPolicyPage />, locale);
    const [change] = html
      .split('data-policy-change="2026-12-16"')[1]
      .split('</li><li data-');
    expect(change).toContain(t('au.policy.invitationDayChange', locale));
    expect(change).toContain('F2026L01742');
    expect(change).not.toContain('{');
    expect(html.split('data-parameter="skilledPointsReform"')[1]).toMatch(
      /^[^]*?2026-12-16/,
    );
  }
  const rules = Object.values(au.policy.rules).flat();
  for (const id of ['AU-189-PT', 'AU-190']) {
    const rule = (suffix: string) =>
      rules.find((item) => item.id === `${id}-${suffix}`)!;
    expect(rule('invited-score').pendingDetails).toContain('PD-669');
    expect(
      rule('invited-score').sources.some(({ locator }) =>
        locator.includes('Part 6D.8 in place of Part 6D.11'),
      ),
    ).toBe(true);
    expect(
      rule('assessment').sources.some(({ locator }) =>
        locator.includes('reg 2.31'),
      ),
    ).toBe(true);
  }
});

// ---------- Applications lodged from 1 July 2027 ----------

const skilled = (
  simulationDate: string,
  scope?: AuFullPathId[],
): AustraliaDraft => ({
  ...machine.createDraft({ today: simulationDate, scope }),
  ...(!scope && { pathway: 'AU-190' }),
  step: 3,
});
// A finished questionnaire from before the new test: 32 years old (30),
// proficient English (10), bachelor (15) and single (10).
const before = {
  version: 1,
  step: 6,
  completed: true,
  pathway: 'AU-189-PT',
  dateOfBirth: '1995-01-01',
  english: {
    passport: 'other',
    test: {
      name: 'ielts',
      date: '2026-09-01',
      format: 'approved',
      components: [7, 7, 7, 7],
    },
  },
  skills: {
    invitations: {
      'AU-189-PT': { issued: '2027-06-15', deadline: '2027-08-14', score: 65 },
    },
    points: {
      overseasMonths: 30,
      australianMonths: 0,
      professionalMonths: 0,
      education: 'bachelor',
      specialistStudyYears: 0,
      australianStudy: { qualifying: false },
      communityLanguageCredential: false,
      partner: 'singleOrAustralian',
    },
  },
} satisfies Partial<AustraliaDraft>;

const shared = ['education', 'australianStudy', 'communityLanguageCredential'];
const currentOnly = [
  'overseasMonths',
  'australianMonths',
  'professionalMonths',
  'specialistStudyYears',
  'regionalCampusAndResidenceNoDistanceStudy',
  'partner',
];
const newOnly = [
  'skillLevel1Months',
  'skillLevel2Months',
  'priorityOccupation',
  'regionalCampusAndResidence',
  'partnerAtInvitation',
];

test('the points questions follow the lodgement date', () => {
  const asked = (draft: AustraliaDraft) => {
    const points = skillsQuestions(draft).find(
      ({ id }) => id === 'au-skills-points',
    );
    return points?.type === 'group'
      ? points.children.map(({ id }) => id.replace('au-skills-points-', ''))
      : [];
  };
  for (const scope of [undefined, ['AU-189-PT', 'AU-190'] as AuFullPathId[]]) {
    expect(asked(skilled(lastDay, scope)).sort()).toEqual(
      [...shared, ...currentOnly].sort(),
    );
    expect(asked(skilled(firstDay, scope)).sort()).toEqual(
      [...shared, ...newOnly].sort(),
    );
  }
  // A blank date asks for the current test. Regional study counts for state
  // nominees only, so a 189 draft does not ask for it.
  expect(asked({ ...skilled(lastDay), simulationDate: '' })).toContain(
    'overseasMonths',
  );
  expect(asked(skilled(firstDay, ['AU-189-PT']))).not.toContain(
    'regionalCampusAndResidence',
  );
});

test('the new questions give their dates, months, age and points from the parameters', () => {
  const { points2027, pointsReform } = australiaSkilledParameters;
  for (const locale of ['en', 'zh-CN'] as const) {
    let draft = skilled(firstDay);
    draft = switchTo(draft, 'au-skills-invitations-AU-190', 'details');
    draft = switchTo(draft, 'au-skills-points-partnerAtInvitation', 'details');
    const questions = skillsQuestions(draft, locale);
    const find = (id: string) => questions.find((item) => item.id === id)!;
    const labels = (id: string) => {
      const question = find(id);
      return 'options' in question
        ? question.options?.map(({ label }) => label)
        : undefined;
    };
    const points = (count: number) =>
      t('au.form.optionPoints', locale).replace('{points}', `${count}`);
    expect(find('au-skills-points').hint).toContain(
      pointsReform.value.newTestFrom,
    );
    expect(find('au-skills-points-skillLevel1Months').hint).toContain(
      String(points2027.value.workMonths),
    );
    expect(
      find('au-skills-points-partnerAtInvitation-under45').label,
    ).toContain(String(points2027.value.partner.maxAge));
    expect(labels('au-skills-points-education')).toEqual([
      t('au.option.none', locale),
      t('au.option.diplomaOrTrade', locale) + points(10),
      t('au.option.bachelorDegree', locale) + points(20),
      t('au.option.doctorateDegree', locale) + points(50),
    ]);
    expect(labels('au-skills-points-partnerAtInvitation')).toEqual([
      t('au.option.singleOrAustralianPartner', locale) + points(20),
      t('au.option.notIncluded', locale),
      t('au.option.partnerIncluded', locale),
    ]);
    for (const { label, hint = '' } of questions) {
      expect(label + hint).not.toMatch(/\{\w+\}|undefined/);
      if (locale === 'en') expect(label + hint).not.toMatch(/[一-鿿]/);
    }
    // The current test keeps its own option texts.
    expect(
      skillsQuestions(skilled(lastDay), locale).find(
        ({ id }) => id === 'au-skills-points-education',
      ),
    ).toMatchObject({
      options: expect.arrayContaining([
        { value: 'bachelor', label: t('au.option.bachelor', locale) },
      ]),
    });
  }
});

// Item 6D81 of the new test reads "at the time of invitation"; the current
// test's item 6D112 reads whether the applicant has a partner now.
test('the relationship question tells applicants under the new test to keep the partner answer of the invitation', () => {
  const hints = (simulationDate: string, locale: 'en' | 'zh-CN') =>
    ['AU-189-PT', 'AU-190'].map((id) => {
      const invitation = `au-skills-invitations-${id}`;
      return skillsQuestions(
        switchTo(
          skilled(simulationDate, ['AU-189-PT', 'AU-190']),
          invitation,
          'details',
        ),
        locale,
      ).find((item) => item.id === `${invitation}-partnerPointsLost`)?.hint;
    });
  for (const [locale, now, atInvitation, unchanged] of [
    [
      'zh-CN',
      '填现在仍能计分的情况',
      '仍按获邀时的情况填',
      '获邀后结婚，或与当时是澳大利亚公民或永居的伴侣分开，都不影响加分',
    ],
    [
      'en',
      'with what still counts now',
      'still answer the partner question below for that time',
      'Marrying since then, or separating from a partner who was an Australian citizen or permanent resident, does not change them',
    ],
  ] as const) {
    for (const hint of hints(lastDay, locale)) {
      expect(hint).toContain(now);
      expect(hint).not.toContain(unchanged);
    }
    for (const hint of hints(firstDay, locale)) {
      expect(hint).toContain(atInvitation);
      expect(hint).toContain(unchanged);
      expect(hint).toContain(t('au.option.notIncluded', locale));
      expect(hint).not.toContain(now);
    }
  }
  // Invited at 92 while single and married since, or with a partner who was a
  // citizen and separated since: the answers the hints ask for still give 92,
  // "Partner not applying with me" gives 72.
  const married = (
    partnerPointsLost: boolean,
    partnerAtInvitation: 'singleOrAustralian' | 'notIncluded',
  ): AustraliaDraft => ({
    ...before,
    simulationDate: '2027-08-01',
    skills: {
      invitations: {
        'AU-189-PT': {
          issued: '2027-07-10',
          deadline: '2027-09-08',
          score: 92,
          partnerPointsLost,
        },
      },
      points: {
        ...before.skills.points,
        skillLevel1Months: 0,
        skillLevel2Months: 0,
        priorityOccupation: false,
        partnerAtInvitation,
      },
    },
  });
  expect(invitedScore(married(false, 'singleOrAustralian'))).toMatchObject({
    status: 'MET',
    explanation: expect.stringContaining('confirms 92 points'),
  });
  expect(invitedScore(married(true, 'notIncluded')).explanation).toContain(
    'confirms 72 points',
  );
});

// Item 6D81(b) reads the partner of the invitation day, so a separation since
// then does not turn a citizen or permanent resident into 0 points.
test('the new partner question keeps a citizen or permanent resident partner of the invitation day', () => {
  for (const [locale, unaffected, neither] of [
    ['zh-CN', '之后结婚或分开都不影响', '伴侣不是公民或永居'],
    [
      'en',
      'marrying or separating since does not matter',
      'If your partner was neither',
    ],
  ] as const) {
    const hint = skillsQuestions(skilled(firstDay), locale).find(
      ({ id }) => id === 'au-skills-points-partnerAtInvitation',
    )?.hint;
    for (const text of [
      t('au.option.singleOrAustralianPartner', locale),
      unaffected,
      neither,
      t('au.option.notIncluded', locale),
    ])
      expect(hint).toContain(text);
  }
});

// Part 6D.11 of the current test (SRC-200 vol 3): 6D112 gives a single
// applicant 10 points, 6D111 and 6D113 need the partner in the application.
test('the current partner options put being single first and keep 0 points for a partner', () => {
  const id = 'au-skills-points-partner';
  for (const [locale, options] of [
    [
      'zh-CN',
      [
        ['singleOrAustralian', '单身，或伴侣为澳大利亚公民 / 永居（10 分）'],
        [
          'skilled',
          '伴侣一起申请，具 Competent English、职评与适龄条件（10 分）',
        ],
        ['competent', '伴侣一起申请，具 Competent English（5 分）'],
        ['none', '伴侣不符合加分条件（0 分）'],
      ],
    ],
    [
      'en',
      [
        [
          'singleOrAustralian',
          'Single, or partner is an Australian citizen or permanent resident (10 points)',
        ],
        [
          'skilled',
          'Partner applying with me meets the age, Competent English and skills assessment criteria (10 points)',
        ],
        [
          'competent',
          'Partner applying with me has Competent English (5 points)',
        ],
        ['none', 'Partner does not qualify for points (0)'],
      ],
    ],
  ] as const)
    expect(
      skillsQuestions(skilled(lastDay), locale).find((item) => item.id === id),
    ).toMatchObject({
      options: options.map(([value, label]) => ({ value, label })),
    });
  // Single at 65 points: the option for a partner costs 10 of them.
  const single: AustraliaDraft = { ...before, simulationDate: lastDay };
  expect(invitedScore(single).status).toBe('MET');
  expect(invitedScore(set(single, id, 'none')).status).toBe('NOT_MET');
});

// SRC-200 vol 1 reg 2.26AC(6): "employed" in Schedule 6D, both tests.
test('the work questions say how many paid hours a week count as employment', () => {
  for (const [date, ids] of [
    [lastDay, ['overseasMonths', 'australianMonths']],
    [firstDay, ['skillLevel1Months']],
  ] as const)
    for (const [locale, text] of [
      ['zh-CN', '每周有偿工作至少 20 小时才算受雇'],
      ['en', 'at least 20 hours a week'],
    ] as const)
      for (const id of ids)
        expect(
          skillsQuestions(skilled(date), locale).find(
            (question) => question.id === `au-skills-points-${id}`,
          )?.hint,
          `${id} ${locale}`,
        ).toContain(text);
});

test('answers to the other points test stay in the draft without being checked or assessed', () => {
  const old: AustraliaDraft = {
    ...skilled(lastDay),
    skills: {
      points: {
        ...before.skills.points,
        // Invalid, and out of sight once the date moves.
        overseasMonths: -1,
      },
    },
  };
  const error = { 'au-skills-points-overseasMonths': 'au.form.numberError' };
  expect(checkAustraliaStep(old, 3, true)).toEqual(error);
  const moved = set(old, 'au-simulationDate', firstDay);
  expect(moved.skills).toEqual(old.skills);
  expect(checkAustraliaStep(moved, 3, true)).toEqual({});
  expect(machine.activeAnswers(moved)).toMatchObject({
    skills: {
      points: {
        education: 'bachelor',
        australianStudy: { qualifying: false },
        communityLanguageCredential: false,
      },
    },
  });
  for (const name of currentOnly)
    expect(machine.activeAnswers(moved)).not.toHaveProperty(
      `skills.points.${name}`,
    );
  // Moving back shows them again.
  expect(
    skillsQuestions(set(moved, 'au-simulationDate', lastDay)).find(
      ({ id }) => id === 'au-skills-points-overseasMonths',
    ),
  ).toMatchObject({ value: -1 });

  // The other way round, and with nothing else left in the record.
  let answered = skilled(firstDay);
  answered = set(answered, 'au-skills-points-skillLevel2Months', '24');
  answered = set(answered, 'au-skills-points-priorityOccupation', 'no');
  expect(answered.skills?.points).toEqual({
    skillLevel2Months: 24,
    priorityOccupation: false,
  });
  expect(
    machine.activeAnswers({ ...answered, simulationDate: lastDay }),
  ).not.toHaveProperty('skills');
});

// The payload an older version of the site wrote into a link.
const oldLink = (draft: object) =>
  Buffer.from(JSON.stringify({ country: 'au', v: 1, draft })).toString(
    'base64url',
  );

test.each([
  [lastDay, 'MET', undefined, 'awards 65 points on 2027-06-15'],
  [
    firstDay,
    'UNKNOWN',
    ['PD-665'],
    'Some answers the new points test needs are missing',
  ],
])(
  'an old link and draft for %s still open and are assessed under that day’s test',
  (simulationDate, status, pendingDetails, text) => {
    const stored = { ...before, simulationDate };
    for (const draft of [
      linkedResultDraft(au, '#s=' + oldLink(stored))?.draft,
      linkedResultDraft(au, '#draft=' + oldLink(stored))?.draft,
      au.decodeDraft(stored),
    ]) {
      expect(draft?.completed).toBe(true);
      expect(draft?.skills).toEqual(before.skills);
      const points = check(draft!, 'AU-189-PT-points');
      expect(points.status).toBe(status);
      expect(points.pendingDetails).toEqual(pendingDetails);
      expect(points.explanation).toContain(text);
    }
    expect(
      machine.decodeStoredDraft({ country: 'au', draft: stored }, today),
    ).toEqual({ status: 'intact', draft: stored, dropped: [] });
  },
);

test('the new answers travel in links, and a comparison across the change keeps both sets', () => {
  const answered: AustraliaDraft = {
    ...before,
    simulationDate: firstDay,
    skills: {
      ...before.skills,
      points: {
        ...before.skills.points,
        skillLevel1Months: 30,
        skillLevel2Months: 0,
        priorityOccupation: false,
        partnerAtInvitation: {
          under45: true,
          education: 'bachelor',
          english: 'proficient',
        },
      },
    },
  };
  const link = encodeDraft(au, answered);
  const opened = linkedResultDraft(au, '#s=' + link)!.draft!;
  expect(opened.skills).toEqual(answered.skills);
  // 32 + 20 + 20 + 20 + 10.
  expect(check(opened, 'AU-189-PT-points')).toMatchObject({
    status: 'UNKNOWN',
    explanation: expect.stringContaining('confirms 102 points'),
  });
  const compared = readWhatIfDraft(au, '#s=' + link).draft!;
  const knobs = au.whatif.initial(compared);
  const back = au.whatif.apply(compared, { ...knobs, simulationDate: lastDay });
  expect(check(back, 'AU-189-PT-points')).toMatchObject({
    status: 'MET',
    explanation: expect.stringContaining('awards 65 points'),
  });
  // Sharing that comparison and returning gives the first result again.
  const reshared = readWhatIfDraft(au, '#s=' + encodeDraft(au, back)).draft!;
  expect(
    au.run(
      au.whatif.apply(reshared, { ...knobs, simulationDate: firstDay }),
      'en',
    ),
  ).toEqual(au.run(opened, 'en'));
});

test('the comparison names the English points of the lodgement date', () => {
  const controls = (simulationDate: string) => {
    const draft = { ...before, simulationDate } as AustraliaDraft;
    return render(
      <AustraliaWhatIfControls
        afterDraft={draft}
        knobs={au.whatif.initial(draft)}
        update={() => {}}
        errors={{}}
      />,
      'en',
    );
  };
  expect(controls(lastDay)).toContain('(Proficient English, +10 points)');
  expect(controls(lastDay)).toContain('(Superior English, +20 points)');
  expect(controls(firstDay)).toContain('(Proficient English, +20 points)');
  expect(controls(firstDay)).toContain('(Superior English, +40 points)');
});

test('the policy page shows both tables, the dates and the 1 July 2027 change', () => {
  for (const locale of ['en', 'zh-CN'] as const) {
    const html = render(<AustraliaPolicyPage />, locale);
    const row = (name: string) =>
      html.split(`data-parameter="${name}"`)[1].split('data-parameter=')[0];
    const lodged = (key: 'lodgedUntil' | 'lodgedFrom', date: string) =>
      t(`au.policy.${key}`, locale).replace('{date}', date);
    expect(row('skilledPoints')).toContain(lodged('lodgedUntil', lastDay));
    const table = row('skilledPoints2027');
    expect(table).toContain(lodged('lodgedFrom', firstDay));
    // The first age band, a partner row and the last state group.
    for (const cells of [
      ['18', '35'],
      ['doctorate', '20', '15', '10'],
      ['5', '25'],
    ])
      expect(table).toContain(
        `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`,
      );
    const dates = row('skilledPointsReform');
    for (const date of ['2026-12-16', '2027-04-02', lastDay, firstDay])
      expect(dates).toContain(`<time dateTime="${date}">`);

    const change = (date: string) =>
      html.split(`data-policy-change="${date}"`)[1].split('</li><li data-')[0];
    expect(change(firstDay)).toContain(t('au.policy.newTestChange', locale));
    for (const date of [firstDay, lastDay, '2027-04-02', '60'])
      expect(change(firstDay)).toContain(date);
    expect(change(firstDay)).toContain('SRC-819');
    expect(html).not.toMatch(/\{(?:\w+)(?:From|Until|Days)\}/);
  }
});

test('the policy catalogue lists the pending details of the new test', () => {
  const rules = Object.values(au.policy.rules).flat();
  const pending = (id: string) =>
    rules.find((rule) => rule.id === id)?.pendingDetails;
  expect(pending('AU-189-PT-points')).toEqual(
    expect.arrayContaining(['PD-665', 'PD-667']),
  );
  expect(pending('AU-190-points')).toEqual(
    expect.arrayContaining(['PD-665', 'PD-666', 'PD-667']),
  );
});
