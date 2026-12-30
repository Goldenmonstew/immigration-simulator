import type { Locale } from '@uk-immigration/engine';
import type { CountryDraft } from './country-module';
import { today } from './dates';
import type { EditAction, Question, QuestionnaireMachine } from './machine';

/** The questionnaire a comparison asks from and writes its answers to. */
export type DatedMachine<D> = Pick<
  QuestionnaireMachine<D>,
  'steps' | 'getQuestions' | 'applyEdit'
>;

const questionsByStep = <D>(
  machine: DatedMachine<D>,
  draft: D,
  locale: Locale,
) =>
  machine.steps(draft, locale, today()).map(({ step, title }) => ({
    step,
    title,
    questions: machine
      .getQuestions(draft, step, locale, today())
      .flatMap(({ questions }) => questions),
  }));

/** The questions that take an answer themselves, however deep they are. */
export const answerable = (questions: readonly Question[]): Question[] =>
  questions.flatMap((question) => {
    if (question.type === 'note') return [];
    if (question.type === 'group' || question.type === 'set')
      return answerable(question.children);
    return question.type === 'list'
      ? [question, ...answerable(question.rows)]
      : [question];
  });

// A row without its other questions is told by the first choice and date
// answered there, such as the kind of a permit and its start.
function rowLabel(row: Question): string {
  const children = row.type === 'group' ? row.children : [];
  const [kind] = children.flatMap((child) =>
    child.type === 'choice'
      ? child.options.filter(({ value }) => value === child.value)
      : [],
  );
  const date = children.find((child) => child.type === 'date');
  return [row.label, kind?.label, date?.value].filter(Boolean).join(' · ');
}

/** Those among them with one of `ids`, in the groups and rows they are in. */
const only = (
  questions: readonly Question[],
  ids: ReadonlySet<string>,
): Question[] =>
  questions.flatMap((question): Question[] => {
    if (ids.has(question.id)) return [question];
    if (question.type === 'list')
      return only(
        question.rows.map((row) => ({ ...row, label: rowLabel(row) })),
        ids,
      );
    if (question.type !== 'group' && question.type !== 'set') return [];
    const children = only(question.children, ids);
    if (!children.length) return [];
    // What it says of the whole group does not hold for a few of its questions.
    return question.type === 'group'
      ? [{ ...question, hint: undefined, requiredHint: undefined, children }]
      : [{ ...question, hint: undefined, children }];
  });

/**
 * The questions the date of a comparison asks again (contracts §24), as they
 * stand in `after`, under the step they are on: `moved`, the answers with
 * nothing but the date changed, leaves them unanswered, or `answered`, the
 * same with those given for the date, brings them up. Those already left
 * blank in `draft`, where they were shown, are not among them unless `asks`
 * takes them.
 */
export function askedAgain<D>(
  machine: DatedMachine<D>,
  {
    draft,
    moved,
    answered,
    after,
  }: Record<'draft' | 'moved' | 'answered' | 'after', D>,
  locale: Locale,
  asks: (id: string, blank: boolean, moved: D) => boolean = (_, blank) =>
    !blank,
): Question[] {
  const states = (of: D) =>
    new Map(
      answerable(
        questionsByStep(machine, of, locale).flatMap((step) => step.questions),
      ).map(({ id, state }) => [id, state]),
    );
  const before = states(draft);
  const open = states(moved);
  const ids = new Set(
    [...states(answered).keys()].filter(
      (id) =>
        (open.get(id) ?? 'unanswered') === 'unanswered' &&
        asks(id, before.get(id) === 'unanswered', moved),
    ),
  );
  if (!ids.size) return [];
  return questionsByStep(machine, after, locale).flatMap(
    ({ step, title, questions }): Question[] => {
      const children = only(questions, ids);
      return children.length
        ? [
            {
              id: `asked-${step}`,
              type: 'group',
              label: title,
              required: false,
              state: 'unanswered',
              children,
            },
          ]
        : [];
    },
  );
}

/** An answer given in a comparison, for the date it was given on. */
export interface DatedAnswer {
  date: string;
  action: EditAction;
}

/** `draft` with the answers given for `date`, still finished. */
export const withDatedAnswers = <D extends CountryDraft>(
  machine: DatedMachine<D>,
  draft: D,
  answers: readonly DatedAnswer[],
  date: string,
): D => ({
  ...answers
    .filter((answer) => answer.date === date)
    .reduce(
      (next, { action }) => machine.applyEdit(next, action, today()),
      draft,
    ),
  completed: draft.completed,
});
