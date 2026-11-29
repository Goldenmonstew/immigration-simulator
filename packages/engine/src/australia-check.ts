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
  /** Subclass applied for, to test a waiver under reg 2.05(4AA) against reg 2.07AG. */
  subclass: string,
): CountryCheck {
  const skilled = auPublicCriteria.skilledWaiverVisas;
  const skilledWaiverCounts = [
    ...skilled.value.generalSkilled,
    ...skilled.value.subclasses,
  ].includes(subclass);
  if (r.locationAtApplication !== 'onshore') {
    // 8503 and s46(1A) apply in the migration zone, but reg 2.07AG has no
    // such limit: whether it reaches an application made outside Australia
    // is not stated (PD-455).
    // An answer without its basis may be such a waiver.
    if (
      (r.noFurtherStay !== 'waived-skilled' && r.noFurtherStay !== 'waived') ||
      skilledWaiverCounts
    )
      return check;
    if (check.status !== 'NOT_MET') {
      check.status = 'UNKNOWN';
      // Listed with any other reason the check is already unresolved.
      check.pendingDetails = [...(check.pendingDetails ?? []), 'PD-455'];
    }
    if (r.noFurtherStay === 'waived')
      check.explanation += textFor(r)(
        ' 豁免依据不明，可能是按 reg 2.05(4AA) 或 (5A) 获准。',
        ' The basis of the waiver is unknown and may be reg 2.05(4AA) or (5A).',
      );
    check.explanation += textFor(r)(
      ' 按 reg 2.05(4AA) 或 (5A) 获准豁免后，reg 2.07AG 只允许有效递交所列技术类签证，本签证不在其中；条文没有限定境内递交，在境外递交是否同样受限未写明（PD-455）。',
      ' After a waiver under reg 2.05(4AA) or (5A), reg 2.07AG allows valid applications only for the listed skilled visas, and this visa is not one of them. The regulation does not limit this to applications made in Australia, and whether it reaches an application made outside Australia is not stated (PD-455).',
    );
    check.sources.push(...skilled.sources);
    return check;
  }
  const condition = r.noFurtherStay;
  if (
    condition === 'barred' ||
    condition === 'waiver-pending' ||
    (condition === 'waived-skilled' && !skilledWaiverCounts)
  ) {
    check.status = 'NOT_MET';
    delete check.pendingDetails;
  } else if (
    (condition === undefined ||
      // An earlier answer without its basis may be a (4AA) waiver.
      (condition === 'waived' && !skilledWaiverCounts)) &&
    check.status === 'MET'
  ) {
    check.status = 'UNKNOWN';
  }
  const visitor = auPublicCriteria.visitorNoFurtherStay;
  const { appliedFrom, subclasses } = visitor.value;
  check.explanation += textFor(r)(
    ` 核对自最近一次入境以来所持签证。若 8503 等条件限制本次申请，递交前须已获豁免。${appliedFrom} 起申请的访客签证（${subclasses.join('、')} 类）一律附 8503。自最近一次入境以来持有过附 8503 签证的人（包括入境后在境内获批的），在境内申请保护签证以外的实质签证（如 820 配偶签证）前须先依 reg 2.05 获豁免（(4) 为 compelling and compassionate circumstances，(4AA) 为确有意申请部分技术类签证）；过桥签证不属于实质签证。`,
    ` Check visas held since the last entry. A condition such as 8503 that bars this application must have been waived before lodgement. Visitor visas (subclasses ${subclasses.slice(0, -1).join(', ')} and ${subclasses.at(-1)}) applied for on or after ${appliedFrom} always carry 8503. Anyone who has held a visa subject to 8503 since last entering Australia, including one granted in Australia, needs a waiver under reg 2.05 (compelling and compassionate circumstances under (4), or for some skilled visas a genuine intention to apply under (4AA)) before applying in Australia for any substantive visa other than a protection visa (such as a subclass 820 partner visa); bridging visas are not substantive visas.`,
  );
  if (!skilledWaiverCounts)
    check.explanation += textFor(r)(
      ' 按 reg 2.05(4AA) 获准的豁免不适用于本签证（reg 2.07AG(1)），须是按 reg 2.05(4) 等依据获准的豁免。',
      ' A waiver granted under reg 2.05(4AA) does not support this visa (reg 2.07AG(1)); the waiver must rest on another ground such as reg 2.05(4).',
    );
  check.sources.push(
    ...visitor.sources,
    ...skilled.sources,
    { srcId: 'SRC-069', locator: 'ss 41(2)(a), (2A), 46(1A)(a)–(d)' },
    {
      srcId: 'SRC-200',
      locator:
        'reg 2.05(4), (4AA), (5A); Sch 8 conditions 8503, 8534, 8535, 8540',
    },
  );
  return check;
}
