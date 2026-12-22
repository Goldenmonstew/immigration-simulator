import {
  nzFamilyParameters,
  nzResidentParameters,
  nzSkilledParameters,
} from '@uk-immigration/policy-data/new-zealand';
import { nzFormEn, nzFormZh } from './new-zealand-form';
import { nzGameEn, nzGameZh } from './new-zealand-game';

// Circular 2026-38 (SRC-821): the occupations that leave the Green List and
// those that move to Tier 1.
const {
  greenListRemoved,
  greenListMoved,
  greenTierOneCodes,
  workResidenceMonths,
} = nzSkilledParameters;
const titles: Record<string, string> = {
  ...greenListRemoved.value,
  ...greenListMoved.value,
};
const moved = Object.keys(greenListMoved.value);
const removed = Object.keys(greenListRemoved.value);
const [tierOne] = Object.values(greenTierOneCodes.value);
const fromTierOne = removed.filter((code) => tierOne.includes(code));
const fromTierTwo = removed.filter((code) => !tierOne.includes(code));
const months = workResidenceMonths.value.required;
const namesZh = (codes: string[]) =>
  codes.map((code) => `${titles[code]}（${code}）`).join('、');
const namesEn = (codes: string[]) =>
  codes.map((code) => `${titles[code]} (${code})`).join('; ');

// Circular 2026-41 (SRC-822): what an investment or business already held
// gives once permanent residence no longer takes it.
const { commitment, commitmentApprovedBefore, travel } = nzResidentParameters;
const held = {
  ...commitment.value,
  before: commitmentApprovedBefore.value,
  amount: `NZ$${commitment.value.investmentNzd.toLocaleString('en')}`,
  travelMonths: travel.value.extendedMonths,
};

// Circular 2026-40 (SRC-823): Business Investor work visas.
const { operatingEvidenceMonths, ownershipPercent } =
  nzFamilyParameters.businessInvestor.value;

export const zhCN = {
  ...nzFormZh,
  ...nzGameZh,
  'nz.name': '新西兰',
  'hub.nz.code': 'NZ',
  'hub.nz.paths':
    '永居 PRV 与入籍 · 旅行条件 · 技术与工作居民 · 家庭与投资居民',
  'hub.nz.desc':
    '核对十条路径的法定条件：居民签证旅行条件、永久居民签证、入籍，以及技术移民、绿名单、护理与运输、伴侣、父母、投资者和宗教工作者居民签证。比较不同情形，查看待确认事项与官方依据。',
  'nz.title': '新西兰居民签证、永居与入籍模拟',
  'nz.intro':
    '选择与你有关的路径，逐项核对法定条件，查看最早可以申请的日期，以及还需要确认或补充的事项。',
  'nz.scope':
    '涵盖十条路径：已持居民签证者的旅行条件（首次入境、变更、失效后再次申请）、永久居民签证和入籍；Skilled Migrant Category、Green List、护理与运输工签转居民；伴侣、父母、Active Investor Plus 与 Business Investor、宗教工作者居民签证。每条路径列出全部法定条件和来源；需要主管机关裁量或政府尚未公布的细节显示为待确认。',
  'nz.prepare':
    '准备居民签证和出入境日期、身份与体检及警方证明，以及所选路径需要的工作、收入、英语、家庭关系或投资资料。不确定的事项可以留待确认。',
  'nz.privacy':
    '问卷在浏览器内计算，草稿与保存的方案留在这台设备。分享链接包含所填资料，拿到链接的人可以还原问卷。',
  'nz.result.earliest': '预计满足条件的日期',
  'nz.policy.pageTitle': '新西兰政策依据',
  'nz.policy.title': '新西兰现行规则',
  'nz.policy.monthsInWindow': '{window} 个月中满足 {required} 个月',
  'nz.policy.lowToHigh': '由低到高',
  'nz.policy.from': '起始日',
  'nz.policy.occupation': 'ANZSCO 职业代码',
  'nz.policy.occupationTitle': '职业',
  'nz.policy.hourlyRate': '时薪（NZD）',
  'nz.policy.medianWage': '年化中位工资（NZD）',
  'nz.policy.unlawfulChildChange': '居民签证新增非法居留受抚养子女的筛查',
  'nz.policy.unlawfulChildSummary':
    '自该日起，居民签证申请须核对每位申请人在新西兰非法居留的受抚养子女（包括不随行的子女），只有全部符合年龄及无权迁出的例外才能通过（R5.125）。',
  'nz.policy.feeChange': '入籍申请费按 DIA 新公告收取',
  'nz.policy.feeSummary':
    '入籍申请费按 DIA 自该日起公布的费率核对；模拟日早于该日时，费用显示为待确认。',
  'nz.policy.smcChange': 'Skilled Migrant Category 新规则开始适用',
  'nz.policy.smcSummary':
    '该日及之后受邀的申请按新版 SR3 的积分与经历规则评估；更早受邀或模拟日更早时，须按旧版指引核对，结果显示为待确认。',
  'nz.policy.commitmentApprovedChange':
    '永居的新投资方式与经营承诺加获批日界限',
  'nz.policy.commitmentApprovedSummary':
    '该日生效的 RV2.5 规定，以新投资方式（RV2.5.10(a)(ii)）或经营（RV2.5.15）表明对新西兰的承诺，须在该日前获批居民签证；旧 Business Investor 类别（RV2.5.10(a)(i)）不受此限。按问卷填写的居民签证获批日期判断（PD-661）。',
  'nz.policy.commitmentSuspendedChange': '永居的投资与经营承诺方式暂停',
  'nz.policy.commitmentSuspendedSummary':
    '该日起递交的永久居民签证申请不能再以投资（含旧 Business Investor 类别）或经营表明对新西兰的承诺（RV2.5 Note）。申请按递交时适用的条文决定（Immigration Act 2009 s72(1)），此前递交的按暂停前的条文核对；递交在前、决定在后的申请能否仍用这两种方式，原文没有直说（PD-660）。',
  'nz.policy.heldCommitmentChange':
    '已有投资或企业的居民可变更旅行条件，或再次申请居民签证',
  'nz.policy.heldCommitmentSummary': `适用于 ${held.before} 前已获居民签证，并在那之前已投入至少 ${held.amount} 的合格投资，或已在新西兰创办、收购企业或买入 ${held.businessSharePercent}% 以上股份的人。投资须从投入之日起连续持有至少 ${held.investmentMonths} 个月到申请日；企业须在申请时已成功经营至少 ${held.businessMonths} 个月，并有新西兰特许会计师核证的账目。该日起可申请 ${held.travelMonths} 个月旅行条件（RV3.20.15、RV3.20.20）；签证已失效的，可再次申请居民签证，附 ${held.travelMonths} 个月多次往返条件（RV4.20.15、RV4.20.20）。随同获批的家属按 RV1.20 处理。`,
  'nz.policy.greenListChange': `Green List 换新：${removed.length} 个职业移出，特教老师移到 Tier 1`,
  'nz.policy.greenListSummary': `该日起递交的申请按新名单核对。移出 Tier 1 的职业：${namesZh(fromTierOne)}。移出 Tier 2 的职业：${namesZh(fromTierTwo)}。由 Tier 2 移到 Tier 1、可以直接申请的职业：${namesZh(moved)}。移出 Tier 2 前已开始累计、之后一直做这个职业的，移出后的工作仍可计入 ${months} 个月；后来离开这个职业的，移出前的月份能否计入，条文没有写明（PD-671）。另有 4 个职业的资格或注册要求小改：Surveyor（232212）、Quantity Surveyor（233213）、Food Technologist（234212）、Sterilisation Technician（711914）。`,
  'nz.policy.investorRiskChange':
    'Active Investor Plus：新增风险拒签理由，并限定借款条件',
  'nz.policy.investorRiskSummary':
    '该日起递交的申请，INZ 认为获批会对新西兰移民法律或政策造成不可接受的风险的，必须拒签（BN3.5）。涉及成人娱乐业、国际制裁、欺诈或不当行为的程序，或与严重罪行有关联的，由 INZ 专员综合判断。借款只在原则批准后，因申请人无法控制的变化、变现提名资产在经济上或实际上不再可行时才可用，须来自 INZ 认可的银行或商业贷款机构，在资产所在国取得，并以提名资产担保（BN8.10(f)）。此前递交的按递交时的条文审理（Immigration Act 2009 s72(1)）。',
  'nz.policy.businessInvestorChange':
    'Business Investor：写明自雇的定义与通过新西兰实体收购的条件',
  'nz.policy.businessInvestorSummary': `该日起申请工签的，企业主经验按自雇的定义核对：持有该企业 ${ownershipPercent}% 以上股权，并全职参与经营管理，被动或投机性的参与不算（BD2.25(b)、BD9.60）；兼职自雇能否按比例计入，条文没有写明（PD-672）。工签获批后 ${operatingEvidenceMonths} 个月内交证时，目标企业可以直接买，也可以通过新西兰实体买，该实体的股份须全由主申请人持有，或与同一申请的随行人共同持有（BD6.1(a)(ii)–(iii)）。`,
  'nz.policy.businessRiskChange':
    'Business Investor 工签开放，不可接受的风险必须拒签',
  'nz.policy.businessRiskSummary':
    '该日起可以申请 Business Investor 工签。INZ 认为发签会对新西兰移民或雇佣法律、政策，或国际声誉造成不可接受的风险的，必须拒签；目标企业的商机由主业是协助他人（非新西兰公民或居民）入境新西兰的人提供的，不会获批（BD2.1(c)、BD9.70）。居民签证的条文没有这一条。',
  'nz.whatif.date': '模拟日期（假设在这一天递交）',
  'nz.whatif.dateHint':
    '年龄、证明有效期和在境天数都按这一天重新计算；问卷中的其他事实保持不变。',
  'nz.whatif.noTrips': '假设没有任何出境记录',
  'nz.whatif.lastReturn': '最近一次出境的返回日期',
  'nz.whatif.englishScore': '主申请人的英语考试总分',
  'nz.whatif.englishHint':
    '问卷已填 IELTS、TOEFL、PTE 或 Cambridge 时只改分数；没有考试记录或填的是按等级评分的 OET 时，按在模拟日线下参加 IELTS 计算。',
  'nz.whatif.invalid':
    '对比后的资料不完整或日期无效，请调整旋钮或返回问卷修改。',
} as const;

export const en: Record<keyof typeof zhCN, string> = {
  ...nzFormEn,
  ...nzGameEn,
  'nz.name': 'New Zealand',
  'hub.nz.code': 'NZ',
  'hub.nz.paths':
    'PRV and citizenship · Travel conditions · Skilled and work residence · Family and investor residence',
  'hub.nz.desc':
    'Check the requirements of ten pathways: resident visa travel conditions, the permanent resident visa and citizenship, plus Skilled Migrant, Green List, care and transport, partner, parent, investor and Religious Worker residence. Compare scenarios and see outstanding items and official sources.',
  'nz.title': 'Residence, permanent residence and citizenship in New Zealand',
  'nz.intro':
    'Choose the pathways relevant to you, check each requirement and see the earliest date you could apply and what still needs to be confirmed.',
  'nz.scope':
    'Ten pathways are covered: travel conditions for resident visa holders (first entry, variation and a new visa after expiry), the permanent resident visa and citizenship; the Skilled Migrant Category, the Green List and care or transport work to residence; partner, parent, Active Investor Plus and Business Investor, and Religious Worker residence. Each pathway lists every requirement with its source. Matters left to an officer or details the government has not published are shown as to be confirmed.',
  'nz.prepare':
    'Have your resident visa and travel dates, identity, medical and police certificates ready, plus any work, income, English, family or investment details your pathways need. You can leave uncertain items to be confirmed.',
  'nz.privacy':
    'Calculations run in your browser. Drafts and saved scenarios stay on this device. Anyone with a share link can read the answers it contains.',
  'nz.result.earliest': 'Projected date the conditions are met',
  'nz.policy.pageTitle': 'Policy basis for New Zealand',
  'nz.policy.title': 'Current New Zealand rules',
  'nz.policy.monthsInWindow': '{required} of {window} months',
  'nz.policy.lowToHigh': 'Lowest to highest',
  'nz.policy.from': 'From',
  'nz.policy.occupation': 'ANZSCO code',
  'nz.policy.occupationTitle': 'Occupation',
  'nz.policy.hourlyRate': 'Hourly rate (NZD)',
  'nz.policy.medianWage': 'Annualised median wage (NZD)',
  'nz.policy.unlawfulChildChange':
    'Residence screening for dependent children unlawfully in New Zealand',
  'nz.policy.unlawfulChildSummary':
    'From this date, residence applications check every applicant’s dependent children who are unlawfully in New Zealand, including children not applying. The application can proceed only if each child meets the age and no-removal-right exception (R5.125).',
  'nz.policy.feeChange': 'Citizenship fee from the new DIA notice',
  'nz.policy.feeSummary':
    'The citizenship fee is checked against the rates DIA published from this date. For an earlier simulation date the fee is shown as to be confirmed.',
  'nz.policy.smcChange': 'New Skilled Migrant Category rules apply',
  'nz.policy.smcSummary':
    'Invitations from this date are assessed under the revised SR3 points and experience rules. Earlier invitations or simulation dates need the previous instructions and are shown as to be confirmed.',
  'nz.policy.commitmentApprovedChange':
    'Approval date limit for the investment and business commitment routes to permanent residence',
  'nz.policy.commitmentApprovedSummary':
    'Under RV2.5 as in force from this date, the newer investment route (RV2.5.10(a)(ii)) and business (RV2.5.15) show commitment to New Zealand only for a resident visa approved before this date. The former Business Investor category (RV2.5.10(a)(i)) has no such limit. The date granted entered for the resident visa is used (PD-661).',
  'nz.policy.commitmentSuspendedChange':
    'Investment and business commitment routes to permanent residence suspended',
  'nz.policy.commitmentSuspendedSummary':
    'Permanent resident visa applications made on or after this date can no longer show commitment to New Zealand through investment (including the former Business Investor category) or a business (RV2.5 Note). Applications are decided under the instructions in force when they are made (Immigration Act 2009 s72(1)), so earlier ones are checked against the instructions before the suspension. Whether one made earlier but decided later can still rely on these routes is not stated expressly (PD-660).',
  'nz.policy.heldCommitmentChange':
    'Residents with an investment or business already held can vary travel conditions or get a further resident visa',
  'nz.policy.heldCommitmentSummary': `For people whose resident visa was granted before ${held.before} and who by then had made a qualifying investment of at least ${held.amount}, or had established or bought a New Zealand business or bought at least ${held.businessSharePercent}% of its shares. The investment must be held without a break for at least ${held.investmentMonths} months up to the application; the business must have been trading successfully for at least ${held.businessMonths} months, with accounts certified by a New Zealand chartered accountant. From this date they can apply for ${held.travelMonths} months of travel conditions (RV3.20.15, RV3.20.20) or, once the visa has expired, for a further resident visa with ${held.travelMonths} months of multiple-entry travel conditions (RV4.20.15, RV4.20.20). Family members granted residence with them follow RV1.20.`,
  'nz.policy.greenListChange': `Green List replaced: ${removed.length} occupations removed, special needs teachers moved to Tier 1`,
  'nz.policy.greenListSummary': `Applications made from this date are checked against the new list. Removed from Tier 1: ${namesEn(fromTierOne)}. Removed from Tier 2: ${namesEn(fromTierTwo)}. Moved from Tier 2 to Tier 1, where they can apply directly: ${namesEn(moved)}. If you began counting before an occupation left Tier 2 and have worked in it ever since, later work still counts towards the ${months} months. Whether the months before the removal count for someone who then left the occupation is not stated (PD-671). The qualification or registration requirements change slightly for Surveyor (232212), Quantity Surveyor (233213), Food Technologist (234212) and Sterilisation Technician (711914).`,
  'nz.policy.investorRiskChange':
    'Active Investor Plus: a new risk ground for declining, and limits on borrowed funds',
  'nz.policy.investorRiskSummary':
    'Applications made from this date must be declined if INZ considers that granting the visa would create an unacceptable risk to New Zealand’s immigration laws or policies (BN3.5). An INZ specialist weighs links to adult entertainment, international sanctions, proceedings over fraud or impropriety, and serious offences. Borrowed funds are accepted only after approval in principle, where a change outside the applicant’s control means selling the nominated assets is no longer viable or practical; they must come from a bank or commercial lender INZ accepts, be obtained in the country where the assets are, and be secured against them (BN8.10(f)). Earlier applications are decided under the instructions in force when they were made (Immigration Act 2009 s72(1)).',
  'nz.policy.businessInvestorChange':
    'Business Investor: self-employment defined, and conditions for buying through a New Zealand entity',
  'nz.policy.businessInvestorSummary': `For work visa applications made from this date, owner experience is checked against the definition of self-employment: holding ${ownershipPercent}% or more of the business and working full time in managing and running it; passive or speculative involvement does not count (BD2.25(b), BD9.60). Whether part-time self-employment still counts in proportion is not stated (PD-672). The evidence due within ${operatingEvidenceMonths} months of the work visa being granted can show the nominated business was bought directly or through a New Zealand resident entity, whose shares must all be held by the principal applicant, alone or jointly with a secondary applicant (BD6.1(a)(ii)–(iii)).`,
  'nz.policy.businessRiskChange':
    'Business Investor work visas open, and must be declined for unacceptable risk',
  'nz.policy.businessRiskSummary':
    'Business Investor work visas can be applied for from this date. INZ must decline if it considers that granting the visa would create an unacceptable risk to New Zealand’s immigration or employment laws or policies, or to its international reputation. An application is not approved if the business opportunity was offered by someone whose main business is helping people who are not New Zealand citizens or residents enter New Zealand (BD2.1(c), BD9.70). The resident visa instructions have no such rule.',
  'nz.whatif.date': 'Simulation date (as if you applied that day)',
  'nz.whatif.dateHint':
    'Age, certificate validity and days in New Zealand are worked out for this date; your other answers stay the same.',
  'nz.whatif.noTrips': 'Assume no trips abroad',
  'nz.whatif.lastReturn': 'Return date of your latest trip',
  'nz.whatif.englishScore': 'Principal applicant’s overall English test score',
  'nz.whatif.englishHint':
    'With an IELTS, TOEFL, PTE or Cambridge result in your answers only the score changes. Without a test, or with a graded OET result, an in-person IELTS on the simulation date is assumed.',
  'nz.whatif.invalid':
    'The compared answers are incomplete or have an invalid date. Adjust the controls or return to the questionnaire.',
};
