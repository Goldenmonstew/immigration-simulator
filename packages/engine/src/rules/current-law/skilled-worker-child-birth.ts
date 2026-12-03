import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import { addDays, fullYears } from '../../dates';
import { episodeOn } from '../../residence';
import { textFor } from '../../rule';
import type { RuleContext, RuleResult } from '../../types';
import { lastPermissionBefore, skilledWorkerChildBirthFields } from './shared';

export function skilledWorkerChildBirth(ctx: RuleContext): RuleResult {
  const { timeline, principal, simulationDate } = ctx;
  const L = textFor(ctx);
  const sources = [
    {
      srcId: 'SRC-004',
      locator: 'SW 37.1–37.2, SW 39.1(b)(ii), SW 39.2(b), SW 39.4, SW 41A.1',
    },
    {
      srcId: 'SRC-018',
      locator: 'CHI 1.1–1.2, CHI 1A.1, CHI 2.1, CHI 4.1–4.4',
    },
    {
      srcId: 'SRC-790',
      locator: 'Lead applicant immigration status; Parental relationship',
    },
  ];
  const assumptions = [
    L(
      '用 SET(O) 在英国递交，须缴费、提供所需生物识别信息及能证明身份和国籍的护照或旅行证件（SW 37.1–37.2）。',
      'File SET(O) in the UK, pay the fee, provide biometrics when required and supply a passport or travel document proving identity and nationality (SW 37.1–37.2).',
    ),
  ];
  const result = (status: RuleResult['status'], explanation: string) => ({
    status,
    explanation,
    sources,
    assumptions,
  });
  const birth = timeline.skilledWorkerChildBirth;
  if (birth?.bornInUk === false)
    return result(
      'FAIL',
      L(
        '子女并非在英国出生，不能按 SW 39.1(b)(ii) 定居。',
        'The child was born outside the UK and cannot settle under SW 39.1(b)(ii).',
      ),
    );
  if (!birth?.bornInUk || !timeline.dateOfBirth)
    return result(
      'UNKNOWN',
      L(
        '请确认子女是否在英国出生，并填写出生日期（SW 39.1(b)(ii)）。',
        'Confirm whether the child was born in the UK and enter their date of birth (SW 39.1(b)(ii)).',
      ),
    );
  if (timeline.dateOfBirth === principal!.timeline.settled!.date)
    return result(
      'UNKNOWN',
      L(
        '出生与主申请人定居在同一天，须核实出生是否在定居之前（SW 39.1(b)(ii)）。',
        'Birth and the principal’s settlement share a date. Confirm whether the birth preceded the grant of settlement (SW 39.1(b)(ii)).',
      ),
    );
  const fields = skilledWorkerChildBirthFields(
    timeline,
    principal!.timeline,
    simulationDate,
  );
  const filing =
    birth.filing?.date === simulationDate ? birth.filing : undefined;
  const lastGrant =
    episodeOn(timeline, simulationDate) ??
    lastPermissionBefore(timeline.episodes, simulationDate);
  const minor =
    fullYears(timeline.dateOfBirth, simulationDate) <
    cl.values.settlementMinorAge.value;
  if (
    !minor &&
    (lastGrant?.role !== 'DEPENDANT' || lastGrant.dependantOf !== 'PARENT')
  )
    return result(
      'FAIL',
      L(
        '成年申请人最近一次许可须为父母的 dependent child 许可（CHI 1.2）。',
        'An adult applicant must have last been granted permission as a dependent child of their parent or parents (CHI 1.2).',
      ),
    );
  if (
    birth.birthCertificate === false ||
    filing?.notIndependent === false ||
    (fields.care && filing?.care === false) ||
    filing?.otherParent === 'NONE'
  )
    return result(
      'FAIL',
      L(
        '申报资料显示至少一项出生证明、非独立生活、照护或另一位家长要求不满足（CHI 1A.1、2.1、4.3–4.4）。',
        'The declared evidence does not meet at least one requirement for the birth certificate, dependence, care or the other parent (CHI 1A.1, 2.1, 4.3–4.4).',
      ),
    );
  if (
    !minor &&
    lastGrant &&
    addDays(lastGrant.validTo, cl.values.childPermissionExpiryGraceDays.value) <
      simulationDate
  )
    return result(
      'UNKNOWN',
      L(
        '近一次子女许可已超过 CHI 1.2(a) 的普通到期宽限期，须核实是否适用 Exceptions for Overstayers。',
        'The last child permission expired outside the ordinary window in CHI 1.2(a). Check whether the Exceptions for Overstayers apply.',
      ),
    );
  if (filing?.otherParent === 'SERIOUS_AND_COMPELLING')
    return result(
      'UNKNOWN',
      L(
        '另一位家长的条件取决于审理人是否认可严重且令人信服的理由（CHI 4.3(b)）。',
        'The other-parent condition depends on whether the decision maker accepts the serious and compelling reasons (CHI 4.3(b)).',
      ),
    );
  if (
    !birth.birthCertificate ||
    !filing?.notIndependent ||
    (fields.care && !filing.care) ||
    !filing.otherParent
  )
    return result(
      'UNKNOWN',
      L(
        '请核实注明家长姓名的完整英国出生证明，以及申请日的非独立生活、照护和另一位家长条件（Appendix Children）。',
        'Confirm the full UK birth certificate naming the parent or parents and the applicable dependence, care and other-parent conditions on the filing date (Appendix Children).',
      ),
    );
  return result(
    'PASS',
    L(
      '子女在主申请人以 Skilled Worker 身份定居前已在英国出生，所申报资料满足该分支及 Appendix Children 的条件（SW 39.1(b)(ii)）。',
      'The child was born in the UK before the principal settled with Skilled Worker permission. The declared evidence meets this branch and the Appendix Children requirements (SW 39.1(b)(ii)).',
    ),
  );
}
