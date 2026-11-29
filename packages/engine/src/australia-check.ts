import { auPublicCriteria } from '@uk-immigration/policy-data';
import type { CountryCheck } from './country-result';
import type { AuFullRequest } from './australia-full';
import { textFor } from './rule';
import type { Locale } from './types';

/** Missing questionnaire evidence stays unknown. PD references identify policy uncertainty. */
export function checker(locale?: Locale) {
  const text = textFor({ locale });
  return (
    id: string,
    met: boolean | undefined,
    zhTitle: string,
    enTitle: string,
    zhExplanation: string,
    enExplanation: string,
    srcId: string,
    locator: string,
    pd?: string,
  ): CountryCheck => ({
    id,
    title: text(zhTitle, enTitle),
    status: met === undefined ? 'UNKNOWN' : met ? 'MET' : 'NOT_MET',
    explanation: text(zhExplanation, enExplanation),
    sources: [{ srcId, locator }],
    ...(met === undefined && pd ? { pendingDetails: [pd] } : {}),
  });
}

/** Apply the visa condition at lodgement, alongside the route's own visa and location criteria. */
export function withNoFurtherStay(
  r: Pick<AuFullRequest, 'locationAtApplication' | 'noFurtherStay' | 'locale'>,
  check: CountryCheck,
): CountryCheck {
  if (r.locationAtApplication !== 'onshore') return check;
  const condition = r.noFurtherStay;
  if (condition === 'barred' || condition === 'waiver-pending') {
    check.status = 'NOT_MET';
    delete check.pendingDetails;
  } else if (condition === undefined && check.status === 'MET') {
    check.status = 'UNKNOWN';
  }
  const visitor = auPublicCriteria.visitorNoFurtherStay;
  const { appliedFrom, subclasses } = visitor.value;
  check.explanation += textFor(r)(
    ` 核对自最近一次入境以来所持签证。若 8503 等条件限制本次申请，递交前须已获豁免。${appliedFrom} 起申请的访客签证（${subclasses.join('、')} 类）一律附 8503。自最近一次入境以来持有过附 8503 签证的人（包括入境后在境内获批的），在境内申请保护签证以外的实质签证（如 820 配偶签证）前须先依 reg 2.05 获豁免（(4) 为 compelling and compassionate circumstances，(4AA) 为确有意申请部分技术类签证）；过桥签证不属于实质签证。`,
    ` Check visas held since the last entry. A condition such as 8503 that bars this application must have been waived before lodgement. Visitor visas (subclasses ${subclasses.slice(0, -1).join(', ')} and ${subclasses.at(-1)}) applied for on or after ${appliedFrom} always carry 8503. Anyone who has held a visa subject to 8503 since last entering Australia, including one granted in Australia, needs a waiver under reg 2.05 (compelling and compassionate circumstances under (4), or for some skilled visas a genuine intention to apply under (4AA)) before applying in Australia for any substantive visa other than a protection visa (such as a subclass 820 partner visa); bridging visas are not substantive visas.`,
  );
  check.sources.push(
    ...visitor.sources,
    { srcId: 'SRC-069', locator: 'ss 41(2)(a), (2A), 46(1A)(a)–(d)' },
    {
      srcId: 'SRC-200',
      locator:
        'reg 2.05(4), (4AA), (5A); Sch 8 conditions 8503, 8534, 8535, 8540',
    },
  );
  return check;
}
