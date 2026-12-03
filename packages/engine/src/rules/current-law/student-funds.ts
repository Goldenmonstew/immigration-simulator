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

function studentRates(appliedOn: UkStudentFundsAnswers['appliedOn']) {
  if (appliedOn && appliedOn >= law.previous.from)
    return appliedOn < law.current.from ? law.previous : law.current;
}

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

function studentCosts(
  answers: UkStudentFundsAnswers,
  rates: NonNullable<ReturnType<typeof studentRates>>,
) {
  const { studyType, outstandingFees, courseMonths, accommodationDeposit } =
    answers;
  if (!studyType || outstandingFees === undefined) return;
  if (studyType === 'boarding') {
    return { required: Math.round(outstandingFees * 100) / 100 };
  }
  if (!courseMonths || accommodationDeposit === undefined) return;
  const months = Math.min(law.course.maxMonths, Math.ceil(courseMonths));
  const livingCosts =
    months * (studyType === 'london' ? rates.london : rates.outsideLondon);
  // SRC-052, Partially paid course and accommodation fees.
  const depositCredit = Math.min(
    accommodationDeposit,
    rates.depositCap,
    livingCosts,
  );
  const required =
    Math.round((outstandingFees + livingCosts - depositCredit) * 100) / 100;
  return { livingCosts, depositCredit, required };
}

export function ukStudentFundsFields(answers: UkStudentFundsAnswers) {
  const rates = studentRates(answers.appliedOn);
  const study = !!rates && exemption(answers) === false;
  const fees = study && answers.studyType !== undefined;
  const costs = study ? studentCosts(answers, rates) : undefined;
  const funds = (costs?.required ?? 0) > 0;
  return {
    applicationKind: !!rates,
    residence: !!rates && answers.applicationKind === 'permission-to-stay',
    study,
    fees,
    course: fees && answers.studyType !== 'boarding',
    funds,
    cashDates: funds && (answers.cash ?? 0) > 0,
    loanDate: funds && (answers.studentLoan ?? 0) > 0,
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
    cashEvidenceOn,
    cashAmountBasis,
    cashAmountOn,
    officialSponsorship,
    studentLoan,
    loanLetterOn,
  } = episode.studentFunds;
  const fields = ukStudentFundsFields(episode.studentFunds);
  return {
    appliedOn,
    ...(fields.applicationKind && { applicationKind }),
    ...(fields.residence && { residenceFrom }),
    ...(fields.study && { studyType }),
    ...(fields.fees && { outstandingFees }),
    ...(fields.course && { courseMonths, accommodationDeposit }),
    ...(fields.funds && { cash, officialSponsorship, studentLoan }),
    ...(fields.cashDates && {
      cashFrom,
      cashThrough,
      cashEvidenceOn,
      cashAmountBasis,
      ...((cashAmountBasis === 'converted' ||
        cashAmountBasis === undefined) && {
        cashAmountOn,
      }),
    }),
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
  const rates = studentRates(appliedOn);
  const base = {
    id: 'UK-STUDENT-FUNDS-' + (index + 1),
    title: L(
      `Student 申请资金证明（居留记录 ${index + 1}）`,
      `Student application funds (permission record ${index + 1})`,
    ),
    sources: [
      ...(rates ?? (appliedOn ? law.previous : law.current)).sources,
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
  if (!rates)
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
    outstandingFees,
    cash,
    cashFrom,
    cashThrough,
    cashEvidenceOn,
    cashAmountBasis,
    cashAmountOn,
    officialSponsorship,
    studentLoan,
    loanLetterOn,
  } = a;
  const costs = studentCosts(a, rates);
  if (!costs) {
    if (a.studyType === 'boarding')
      return result(
        'UNKNOWN',
        L(
          '请填写尚未支付的学费及寄宿费。',
          'Enter the unpaid course and boarding fees.',
        ),
      );
    return result(
      'UNKNOWN',
      L(
        `此递交日的标准为伦敦每月 £${rates.london}、伦敦外每月 £${rates.outsideLondon}，合资格住宿订金最多抵扣 £${rates.depositCap}。请补齐就读类别、未付费用、订金和适用的课程月数。`,
        `The filing-date rates are £${rates.london} a month in London and £${rates.outsideLondon} outside London, with a qualifying deposit deduction of up to £${rates.depositCap}. Enter the study type, outstanding fees, deposit and, where applicable, course length.`,
      ),
    );
  }

  const { required, livingCosts, depositCredit } = costs;
  const depositAndRequired =
    depositCredit === undefined
      ? L(
          `应证明 £${required}（尚未支付的学费及寄宿费）。`,
          `Funds to show: £${required} (unpaid course and boarding fees).`,
        )
      : L(
          `住宿订金抵扣 £${depositCredit}（上限 £${rates.depositCap}），应证明 £${required}（未付费用 £${outstandingFees}、生活费 £${livingCosts}，扣除合资格订金）。`,
          `The accommodation deposit deduction is £${depositCredit} (cap £${rates.depositCap}). Funds to show: £${required} (£${outstandingFees} outstanding fees and £${livingCosts} living costs, less the qualifying deposit).`,
        );
  if (required === 0) return result('PASS', depositAndRequired);

  // FIN 7.2–7.3 require the full holding period through the closing balance.
  const cashDates =
    cashFrom && cashThrough && cashEvidenceOn
      ? {
          coversHoldingPeriod:
            daysBetween(cashFrom, cashThrough) + 1 >= law.cash.holdingDays &&
            cashThrough <= cashEvidenceOn,
          documentDaysBeforeFiling: daysBetween(cashEvidenceOn, appliedOn),
          closingDaysBeforeFiling: daysBetween(cashThrough, appliedOn),
        }
      : undefined;
  const withinDocumentWindow =
    cashDates &&
    cashDates.coversHoldingPeriod &&
    cashDates.documentDaysBeforeFiling >= 0 &&
    cashDates.documentDaysBeforeFiling <= law.cash.evidenceDays;
  // FIN 7.1 says "before". Home Office general guidance §10 can include
  // filing day, while the Student guidance also limits the age of the close.
  const rulesCashDates =
    withinDocumentWindow && cashDates.documentDaysBeforeFiling > 0;
  const guidanceCashDates =
    withinDocumentWindow &&
    cashDates.closingDaysBeforeFiling <= law.cash.evidenceDays;
  const validLoanDate = loanLetterOn
    ? loanLetterOn <= appliedOn &&
      loanLetterOn >= addMonths(appliedOn, -law.loan.letterMonths)
    : undefined;
  const needsCashConversion =
    cashAmountBasis === 'unconfirmed' ||
    (cashAmountBasis === 'converted'
      ? cashAmountOn !== appliedOn
      : cashAmountBasis === undefined &&
        cashAmountOn !== undefined &&
        cashAmountOn !== appliedOn);
  const datedLoan =
    studentLoan === 0
      ? 0
      : validLoanDate === undefined
        ? undefined
        : validLoanDate
          ? studentLoan
          : 0;
  function assessFunds(validCashDates: boolean | undefined) {
    const accountFunds =
      cash === 0 || validCashDates === false
        ? 0
        : validCashDates && !needsCashConversion
          ? cash
          : undefined;
    const confirmed =
      Math.round(
        ((accountFunds ?? 0) + (datedLoan ?? 0) + (officialSponsorship ?? 0)) *
          100,
      ) / 100;
    const missing =
      accountFunds === undefined ||
      datedLoan === undefined ||
      officialSponsorship === undefined;
    const status =
      confirmed >= required ? 'PASS' : missing ? 'UNKNOWN' : 'FAIL';
    return { confirmed, status } as const;
  }
  const rules = assessFunds(rulesCashDates);
  const guidance = assessFunds(guidanceCashDates);

  if (rules.status !== guidance.status) {
    const sameDayDocument = cashEvidenceOn === appliedOn;
    const includingAccount = sameDayDocument ? guidance : rules;
    const excludingAccount = sameDayDocument ? rules : guidance;
    const includedConclusion =
      includingAccount.status === 'PASS'
        ? L('资金足够', 'the funds are sufficient')
        : L(
            '须先核对余额在递交日的英镑金额，才能判断资金是否足够',
            'the GBP balance for the filing date still needs confirmation before sufficiency can be determined',
          );
    const excludedConclusion =
      excludingAccount.status === 'UNKNOWN'
        ? L('其他资金待确认', 'other funds still need confirmation')
        : L('其余资金不足', 'the remaining funds are insufficient');
    const windowExplanation = sameDayDocument
      ? L(
          `按 Appendix Finance FIN 7.1 的字面，文件日期 ${cashEvidenceOn} 与递交日相同，不在递交日前的窗口内，${excludedConclusion}。按 Home Office 通用资金指引的口径，窗口可覆盖递交当天，${includedConclusion}。`,
          `Under the wording of Appendix Finance FIN 7.1, the document date ${cashEvidenceOn} is the filing date and falls outside the window before filing, so ${excludedConclusion}. Under the Home Office general financial guidance reading, the window can include the filing date and ${includedConclusion}.`,
        )
      : L(
          `按 Appendix Finance，文件日期 ${cashEvidenceOn} 在递交前 ${law.cash.evidenceDays} 天内，${includedConclusion}。按 Student 个案指引，持有期结束日 ${cashThrough} 在窗口外，${excludedConclusion}。`,
          `Under Appendix Finance, the document date ${cashEvidenceOn} is within ${law.cash.evidenceDays} days before filing and ${includedConclusion}. Under the Student caseworker guidance, the holding period ended on ${cashThrough}, outside that window, and ${excludedConclusion}.`,
        );
    const exchangePending = includingAccount.status === 'UNKNOWN';
    return {
      ...result('UNKNOWN', depositAndRequired + ' ' + windowExplanation),
      pendingDetails: exchangePending ? ['PD-590', 'PD-591'] : ['PD-590'],
      sources: [
        ...base.sources,
        sameDayDocument ? law.cash.filingDayGuidance : law.cash.windowGuidance,
        ...(exchangePending ? [law.cash.exchangeRate] : []),
      ],
    };
  }

  if (rules.status === 'PASS') {
    const filingExplanation =
      depositAndRequired +
      ' ' +
      L(
        '所填合资格资金达到递交日所需金额。',
        'The eligible funds entered cover the amount required at filing.',
      );
    const otherFunds =
      Math.round(((datedLoan ?? 0) + (officialSponsorship ?? 0)) * 100) / 100;
    if (otherFunds >= required) return result('PASS', filingExplanation);
    return {
      ...result(
        'PASS',
        filingExplanation +
          ' ' +
          L(
            '若决定日申请人账户中的资金降至显著低于 ST 12.3 所需金额，决定者须确认已支出款项用于未付学费、住宿订金或拟在英国就读课程的其他相关费用。',
            'If funds held in the applicant’s account on the decision date fall substantially below the amount required by ST 12.3, the decision maker must be satisfied that the spent funds were used to pay outstanding course fees, an accommodation deposit or other costs connected with the proposed course in the UK.',
          ),
      ),
      sources: [...base.sources, law.cash.decisionBalance],
    };
  }
  if ((rulesCashDates || guidanceCashDates) && needsCashConversion)
    return {
      ...result(
        'UNKNOWN',
        depositAndRequired +
          ' ' +
          L(
            `请确认账户余额是否全为英镑，或按递交日 ${appliedOn} 适用的汇率重新折算并确认。已确认的其他资金尚未达到所需金额。`,
            `Confirm the account balance was held entirely in GBP, or recalculate and confirm it using the applicable exchange rate on the filing date ${appliedOn}. The other confirmed funds do not cover the amount required.`,
          ),
        'PD-591',
      ),
      sources: [...base.sources, law.cash.exchangeRate],
    };
  const missing = rules.status === 'UNKNOWN';
  const evidence = L(
    `最新账户证明的文件日期须在递交前 ${law.cash.evidenceDays} 天内，证明须覆盖截至余额截止日连续至少 ${law.cash.holdingDays} 天。贷款信的日期须在递交前 ${law.loan.letterMonths} 个月内。`,
    `The latest account document must be dated within ${law.cash.evidenceDays} days before filing. It must cover at least ${law.cash.holdingDays} consecutive days through the closing balance date. A loan letter must be dated within ${law.loan.letterMonths} months before filing.`,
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
            `所填证据中符合要求的资金为 £${rules.confirmed}，低于所需金额。`,
            `The entered evidence shows £${rules.confirmed} in eligible funds, below the amount required.`,
          ),
      evidence,
    ].join(' '),
    missing ? 'PD-574' : undefined,
  );
}
