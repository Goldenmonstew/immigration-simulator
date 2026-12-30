import {
  japanTripReturnOn,
  type JpFullReentryRequest,
} from '@uk-immigration/engine/japan';
import { JapanQuestions } from '../app/japan/simulate/questions';
import { JapanWhatIfControls } from '../app/japan/whatif/controls';
import type { TranslationKey } from '../i18n';
import {
  activeJapanAnswers,
  japanSteps,
  validateJapanStep,
  withJapanFilingDate,
  type JapanDraft,
} from './japan-draft';
import { today, validDate } from './dates';
import { japanMachine } from './japan-machine';
import type { CountryWhatIf } from './whatif';

type ReentryRoute = JpFullReentryRequest['route'];
export interface JapanWhatIf {
  applicationDate: string;
  noTrips: boolean;
  prJapaneseB1?: boolean;
  prIncome?: number;
  prHousehold?: boolean;
  natJapanese?: boolean;
  natLivelihood?: boolean;
  interview?: boolean;
  returns: Partial<Record<ReentryRoute, string>>;
}

export const japanFocusControls = {
  date: 'jp-whatif-date',
  trips: 'jp-whatif-trips',
  prJapanese: 'jp-whatif-pr-japanese',
  income: 'jp-whatif-income',
  household: 'jp-whatif-household',
  natJapanese: 'jp-whatif-nat-japanese',
  livelihood: 'jp-whatif-livelihood',
  interview: 'jp-whatif-interview',
  ordinary: 'jp-whatif-ordinary',
  deemed: 'jp-whatif-deemed',
  'refugee-travel-document': 'jp-whatif-refugee-travel-document',
};

const focusByCondition: Record<string, keyof typeof japanFocusControls> = {
  'jp.family-stay.sponsor-status': 'date',
  'jp.family-stay.pending-transition': 'date',
  'jp.pr.continuous-stay': 'date',
  'jp.pr.qualifying-status-stay': 'date',
  'jp.pr.married-life': 'date',
  'jp.pr.birth-filing-window': 'date',
  'jp.pr.old-guideline-absences': 'trips',
  'jp.pr.single-absence': 'trips',
  'jp.pr.total-absence': 'trips',
  'jp.pr.household-income': 'household',
  'jp.pr.japanese-language': 'prJapanese',
  'jp.nat.domicile-years': 'date',
  'jp.nat.residence-practice': 'date',
  'jp.nat.spouse-article-7': 'date',
  'jp.nat.japanese-language': 'natJapanese',
  'jp.nat.interview-and-assessment': 'interview',
  'jp.nat.livelihood': 'livelihood',
  'jp.reentry.ordinary-eligibility': 'date',
  'jp.reentry.deemed-validity': 'deemed',
};

const returnFocusByPath: Record<string, ReentryRoute> = {
  'jp.reentry.ordinary': 'ordinary',
  'jp.reentry.deemed': 'deemed',
  'jp.reentry.refugee-travel-document': 'refugee-travel-document',
};

export const japanWhatIf: CountryWhatIf<JapanDraft, JapanWhatIf> = {
  focusControls: japanFocusControls,
  focusForRule: (id, pathwayId) =>
    id === 'jp.reentry.return-continuity'
      ? returnFocusByPath[pathwayId]
      : focusByCondition[id],
  dateKnob: 'applicationDate',
  cardDatePassed: 'jp.whatif.stayDatePassed',
  initial(stored) {
    const draft = activeJapanAnswers(stored);
    const pr = draft.permanentResidence.evidence;
    const nat = draft.naturalisation.evidence;
    return {
      applicationDate: draft.applicationDate ?? draft.simulationDate,
      noTrips: draft.tripsForReentryOnly === true,
      prJapaneseB1: pr.japaneseB1Confirmed,
      prIncome: pr.applicantAnnualIncomeYen,
      prHousehold: pr.householdIncomeConfirmed,
      natJapanese: nat.japaneseLanguage?.authorityConfirmed,
      natLivelihood: nat.livelihoodConfirmed,
      interview: nat.requiredInterviewAndAssessmentComplete,
      returns: Object.fromEntries(
        draft.reentry.map((item) => [item.route, item.returnOn]),
      ),
    };
  },
  apply(draft, knobs, renewed = []) {
    const active = activeJapanAnswers(draft);
    const compared = withJapanFilingDate(
      active,
      !draft.applicationDate && knobs.applicationDate === draft.simulationDate
        ? undefined
        : knobs.applicationDate,
      active.simulationDate,
      today(),
    );
    const pr = compared.permanentResidence;
    const nat = compared.naturalisation;
    return activeJapanAnswers({
      ...compared,
      hypotheticalFiling:
        knobs.applicationDate !==
        (draft.applicationDate ?? draft.simulationDate)
          ? true
          : compared.hypotheticalFiling,
      tripsForReentryOnly: knobs.noTrips || undefined,
      permanentResidence: {
        ...pr,
        evidence: {
          ...pr.evidence,
          // Renewed on time, the status no longer ends on the date entered.
          ...(renewed.length &&
            pr.evidence.status && {
              status: { ...pr.evidence.status, expiresOn: undefined },
            }),
          japaneseB1Confirmed: knobs.prJapaneseB1,
          applicantAnnualIncomeYen: knobs.prIncome,
          householdIncomeConfirmed: knobs.prHousehold,
        },
      },
      naturalisation: {
        ...nat,
        evidence: {
          ...nat.evidence,
          japaneseLanguage:
            nat.evidence.japaneseLanguage?.authorityConfirmed ===
            knobs.natJapanese
              ? nat.evidence.japaneseLanguage
              : {
                  ...nat.evidence.japaneseLanguage,
                  authorityConfirmed: knobs.natJapanese,
                },
          livelihoodConfirmed: knobs.natLivelihood,
          requiredInterviewAndAssessmentComplete: knobs.interview,
        },
      },
      reentry: compared.reentry.map((item) => {
        const returnOn = knobs.returns[item.route] || undefined;
        if (item.returnOn === returnOn) return item;
        return {
          ...item,
          returnOn,
          hypotheticalReturn: undefined,
          comparisonHistoryReturnOn: japanTripReturnOn(item) ?? '',
        };
      }),
    });
  },
  validate(draft, knobs) {
    const errors: Record<string, TranslationKey> = {};
    if (!validDate(knobs.applicationDate)) errors.date = 'jp.error.date';
    const income = draft.permanentResidence.evidence.applicantAnnualIncomeYen;
    if (income !== undefined && (!Number.isSafeInteger(income) || income < 0))
      errors.income = 'jp.whatif.invalidIncome';
    for (const item of draft.reentry) {
      if (
        item.returnOn &&
        (!validDate(item.returnOn) ||
          (item.departureOn && item.returnOn < item.departureOn))
      )
        errors[item.route] = 'jp.whatif.invalidDates';
    }
    if (!Object.keys(errors).length) {
      for (const { step } of japanSteps(draft)) {
        const issues = validateJapanStep({ ...draft, step }, today());
        if (Object.keys(issues).length) {
          errors.date =
            issues['jp-applicationDate'] ?? 'jp.whatif.invalidDates';
          break;
        }
      }
    }
    return errors;
  },
  dates: ({ returns }) => Object.entries(returns),
  Controls: JapanWhatIfControls,
  dated: {
    machine: japanMachine,
    Questions: JapanQuestions,
    asks(id, blank, { applicationDate, permanentResidence }) {
      // The points on a day are for the questionnaire: some thirty questions.
      if (!blank)
        return !/^jp-pr-(hsp70|hsp80|j-skip)-(current|historical)/.test(id);
      // Blank there with the day the status ends given. Once that has passed,
      // renewed or not, only this answer tells whether it is valid.
      const ends = permanentResidence.evidence.status?.expiresOn;
      return (
        id === 'jp-pr-status-valid' &&
        !!ends &&
        !!applicationDate &&
        ends < applicationDate
      );
    },
  },
};
