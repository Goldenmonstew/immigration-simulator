import { ukStudentFunds as law } from '@uk-immigration/policy-data';
import { addMonths, daysBetween } from '../../dates';
import { textFor } from '../../rule';
import type {
  ImmigrationEpisode,
  Locale,
  RuleOutcome,
  UkStudentFundsAnswers,
} from '../../types';

export const usesUkStudentFunds = (episode: ImmigrationEpisode) =>
  episode.route === 'STUDENT' && episode.role === 'MAIN';

function exemption(answers: UkStudentFundsAnswers) {
  const { appliedOn, applicationKind, residenceFrom } = answers;
  if (applicationKind === 'sabbatical') return true;
  if (applicationKind === 'entry-clearance') return false;
  if (
    applicationKind === 'permission-to-stay' &&
    appliedOn &&
    residenceFrom &&
    residenceFrom <= appliedOn
  )
    return (
      addMonths(residenceFrom, law.exemptions.residenceMonths) <= appliedOn
    );
}

export function ukStudentFundsFields(answers: UkStudentFundsAnswers) {
  const evidence = exemption(answers) !== true;
  return {
    residence: answers.applicationKind === 'permission-to-stay',
    evidence,
    course:
      evidence &&
      (answers.studyType === 'london' ||
        answers.studyType === 'outside-london'),
    cashDates: evidence && (answers.cash ?? 0) > 0,
    loanDate: evidence && (answers.studentLoan ?? 0) > 0,
  };
}

export function activeUkStudentFunds(
  episode: ImmigrationEpisode,
): UkStudentFundsAnswers | undefined {
  if (!usesUkStudentFunds(episode) || !episode.studentFunds) return undefined;
  const {
    appliedOn,
    applicationKind,
    residenceFrom,
    studyType,
    courseMonths,
    outstandingFees,
    accommodationDeposit,
    cash,
    cashFrom,
    cashThrough,
    officialSponsorship,
    studentLoan,
    loanLetterOn,
  } = episode.studentFunds;
  const fields = ukStudentFundsFields(episode.studentFunds);
  return {
    appliedOn,
    applicationKind,
    ...(fields.residence && { residenceFrom }),
    ...(fields.evidence && {
      studyType,
      outstandingFees,
      accommodationDeposit,
      cash,
      officialSponsorship,
      studentLoan,
    }),
    ...(fields.course && { courseMonths }),
    ...(fields.cashDates && { cashFrom, cashThrough }),
    ...(fields.loanDate && { loanLetterOn }),
  };
}

export function evaluateUkStudentFunds(
  episodes: readonly ImmigrationEpisode[],
  locale: Locale = 'zh-CN',
): RuleOutcome[] {
  return episodes.flatMap((episode, index) =>
    usesUkStudentFunds(episode)
      ? [studentFundsCheck(episode, index, locale)]
      : [],
  );
}

function studentFundsCheck(
  episode: ImmigrationEpisode,
  index: number,
  locale: Locale,
): RuleOutcome {
  const L = textFor({ locale });
  const a = activeUkStudentFunds(episode) ?? {};
  const { appliedOn } = a;
  const old = appliedOn !== undefined && appliedOn < law.current.from;
  const rates = old ? law.previous : law.current;
  const base = {
    id: 'UK-STUDENT-FUNDS-' + (index + 1),
    title: L(
      `Student 申请资金证明（居留记录 ${index + 1}）`,
      `Student application funds (permission record ${index + 1})`,
    ),
    sources: [
      ...rates.sources,
      ...law.exemptions.sources,
      ...law.course.sources,
      ...law.cash.sources,
      ...law.loan.sources,
    ],
  };
  const result = (
    status: RuleOutcome['status'],
    explanation: string,
    pending?: string,
  ): RuleOutcome => ({
    ...base,
    status,
    explanation,
    ...(pending && { pendingDetails: [pending] }),
  });
  if (!appliedOn)
    return result(
      'UNKNOWN',
      L(
        '请填写本次 Student 申请的递交日，以核对适用金额和资金证据。',
        'Enter the filing date of this Student application to check the applicable amounts and evidence.',
      ),
    );
  if (appliedOn < law.previous.from)
    return result(
      'UNKNOWN',
      L(
        `此申请早于已核对的资金标准起始日 ${law.previous.from}。请查阅当时适用的 Appendix Student。`,
        `This application predates the verified rates starting ${law.previous.from}. Check the Appendix Student rules that applied at the time.`,
      ),
      'PD-573',
    );

  const exempt = exemption(a);
  if (exempt === true)
    return result(
      'PASS',
      L(
        '按所填资料，本次申请符合 ST 12.1 或 ST 12.2，达到资金要求且无需出示资金。',
        'On the facts entered, this application meets the financial requirement without showing funds under ST 12.1 or ST 12.2.',
      ),
    );
  if (exempt === undefined)
    return result(
      'UNKNOWN',
      L(
        '请确认申请类型。若为境内申请，请填写截至递交日持有效许可在英国居住的起始日期。',
        'Confirm the application type. For permission to stay, enter the start of the period you lived in the UK with permission up to the filing date.',
      ),
    );

  const {
    studyType,
    courseMonths,
    outstandingFees,
    accommodationDeposit,
    cash,
    cashFrom,
    cashThrough,
    officialSponsorship,
    studentLoan,
    loanLetterOn,
  } = a;
  const months = Math.min(law.course.maxMonths, Math.ceil(courseMonths ?? 0));
  if (
    !studyType ||
    outstandingFees === undefined ||
    accommodationDeposit === undefined ||
    (studyType !== 'boarding' && !months)
  )
    return result(
      'UNKNOWN',
      L(
        `此递交日的标准为伦敦每月 £${rates.london}、伦敦外每月 £${rates.outsideLondon}，合资格住宿订金最多抵扣 £${rates.depositCap}。请补齐就读类别、未付费用、订金和适用的课程月数。`,
        `The filing-date rates are £${rates.london} a month in London and £${rates.outsideLondon} outside London, with a qualifying deposit deduction of up to £${rates.depositCap}. Enter the study type, outstanding fees, deposit and, where applicable, course length.`,
      ),
    );

  const livingCosts =
    studyType === 'boarding'
      ? 0
      : months * (studyType === 'london' ? rates.london : rates.outsideLondon);
  const depositCredit = Math.min(
    accommodationDeposit,
    rates.depositCap,
    outstandingFees + livingCosts,
  );
  const required =
    Math.round((outstandingFees + livingCosts - depositCredit) * 100) / 100;
  const validCashDates =
    cashFrom && cashThrough
      ? daysBetween(cashFrom, cashThrough) + 1 >= law.cash.holdingDays &&
        cashThrough <= appliedOn &&
        daysBetween(cashThrough, appliedOn) <= law.cash.evidenceDays
      : undefined;
  const validLoanDate = loanLetterOn
    ? loanLetterOn <= appliedOn &&
      loanLetterOn >= addMonths(appliedOn, -law.loan.letterMonths)
    : undefined;
  const depositAndRequired = L(
    `住宿订金抵扣 £${depositCredit}（上限 £${rates.depositCap}），应证明 £${required}（未付费用 £${outstandingFees}、生活费 £${livingCosts}，扣除合资格订金）。`,
    `The accommodation deposit deduction is £${depositCredit} (cap £${rates.depositCap}). Funds to show: £${required} (£${outstandingFees} outstanding fees and £${livingCosts} living costs, less the qualifying deposit).`,
  );
  const datedCash =
    cash === 0
      ? 0
      : validCashDates === undefined
        ? undefined
        : validCashDates
          ? cash
          : 0;
  const datedLoan =
    studentLoan === 0
      ? 0
      : validLoanDate === undefined
        ? undefined
        : validLoanDate
          ? studentLoan
          : 0;
  const confirmed =
    Math.round(
      ((datedCash ?? 0) + (datedLoan ?? 0) + (officialSponsorship ?? 0)) * 100,
    ) / 100;

  if (confirmed >= required)
    return result(
      'PASS',
      depositAndRequired +
        ' ' +
        L(
          '所填合资格资金达到递交日所需金额。',
          'The eligible funds entered cover the amount required at filing.',
        ),
    );
  const missing =
    datedCash === undefined ||
    datedLoan === undefined ||
    officialSponsorship === undefined;
  const evidence = L(
    `账户资金须连续持有至少 ${law.cash.holdingDays} 天，截止余额日应在递交前 ${law.cash.evidenceDays} 天内；贷款信的日期须在递交前 ${law.loan.letterMonths} 个月内。`,
    `Cash must cover at least ${law.cash.holdingDays} consecutive days ending within ${law.cash.evidenceDays} days of filing. A loan letter must be dated within ${law.loan.letterMonths} months before filing.`,
  );
  return result(
    missing ? 'UNKNOWN' : 'FAIL',
    [
      depositAndRequired,
      missing
        ? L(
            '已确认的金额不足以覆盖要求，请补齐其他资金金额或证明日期。',
            'Confirmed funds do not yet cover the requirement. Enter any remaining amounts or evidence dates.',
          )
        : L(
            `所填证据中符合要求的资金为 £${confirmed}，低于所需金额。`,
            `The entered evidence shows £${confirmed} in eligible funds, below the amount required.`,
          ),
      evidence,
    ].join(' '),
    missing ? 'PD-574' : undefined,
  );
}
