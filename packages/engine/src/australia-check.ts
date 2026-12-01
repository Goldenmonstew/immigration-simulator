import { auPublicCriteria } from '@uk-immigration/policy-data';
import type { AuVisa } from './australia';
import type { CountryCheck } from './country-result';
import type { AuFullPathId, AuFullRequest } from './australia-full';
import { textFor } from './rule';
import type { IsoDate, Locale } from './types';

const visitor = auPublicCriteria.visitorNoFurtherStay;

type VisitorScope = Pick<
  AuFullRequest,
  | 'pathway'
  | 'locationAtApplication'
  | 'partnerApplication'
  | 'partner'
  | 'simulationDate'
  | 'firstArrival'
  | 'trips'
  | 'visas'
> & { noTrips?: boolean };

const skilled = auPublicCriteria.skilledWaiverVisas;

function visitorLodgement(r: VisitorScope, pathway: AuFullPathId) {
  const partner = pathway === 'AU-PARTNER';
  const location = partner
    ? (r.partnerApplication?.stream ??
      r.partner?.stream ??
      r.locationAtApplication)
    : r.locationAtApplication;
  const date =
    (partner ? r.partnerApplication?.lodged : undefined) ?? r.simulationDate;
  const subclass = partner
    ? location === 'offshore'
      ? '309'
      : '820'
    : pathway.split('-')[1];
  const skilledWaiverCounts = [
    ...skilled.value.generalSkilled,
    ...skilled.value.subclasses,
  ].includes(subclass);
  return { location, date, skilledWaiverCounts };
}

// SRC-069 s 46(1A)(a)–(d), s 82(2). A same-day round trip can
// put lodgement on either side of the return.
function heldSinceEntry(r: VisitorScope, visa: Partial<AuVisa>, date: IsoDate) {
  const trips = r.noTrips ? [] : r.trips;
  if (
    !visa.from ||
    !trips ||
    trips.some(({ departed, returned }) => departed < date && date < returned)
  )
    return undefined;
  const entry =
    trips
      .map(({ returned }) => returned)
      .filter((returned) => returned < date)
      .sort()
      .at(-1) ?? r.firstArrival;
  const returnsToday = trips.some(({ returned }) => returned === date);
  const roundTripToday = trips.some(
    ({ departed, returned }) => departed === date && returned === date,
  );
  const visas = (r.visas ?? [])
    .filter(({ from }) => from)
    .sort((a, b) => a.from.localeCompare(b.from));
  const replacement = visas
    .slice(visas.findIndex((row) => row === visa) + 1)
    .find(
      (other) =>
        other.subclass !== 'bridging' && other.subclass !== 'bridging-trt',
    );
  const to =
    replacement && (!visa.to || replacement.from < visa.to)
      ? replacement.from
      : visa.to;
  const heldAt = (lastEntry?: IsoDate) => {
    if (!lastEntry || lastEntry > date || !visa.from) return undefined;
    if (to && to < lastEntry) return false;
    if (visa.from === date || to === lastEntry) return undefined;
    return true;
  };
  const held = heldAt(returnsToday ? date : entry);
  return roundTripToday && held !== heldAt(entry) ? undefined : held;
}

function visitorVisaUse(
  r: VisitorScope,
  visa: Partial<AuVisa>,
  lodgement: ReturnType<typeof visitorLodgement>,
) {
  const { location, date, skilledWaiverCounts } = lodgement;
  const eligible =
    visitor.value.subclasses.some((subclass) => subclass === visa.subclass) &&
    (!visa.from ||
      (visa.from <= date &&
        (visa.subclass === '600' || visa.from >= visitor.value.appliedFrom))) &&
    location !== 'clearance';
  const held =
    eligible && location === 'onshore' && heldSinceEntry(r, visa, date);
  const application =
    held !== false && (!visa.from || visa.from >= visitor.value.appliedFrom);
  const applied = application ? visa.visitorApplicationDate : undefined;
  const mandatory =
    !!applied &&
    applied >= visitor.value.appliedFrom &&
    (!visa.from || applied <= visa.from);
  // A pre-reform 600 could have 8503. An approved waiver identifies
  // that condition on the specific visa independently of the original date.
  const waiverAtLodgement =
    held !== false && (mandatory || visa.subclass === '600');
  // Reg 2.07AG(1) has no last-entry condition. Its overseas reach is PD-455.
  const skilledScope = eligible && !skilledWaiverCounts;
  const waiver = waiverAtLodgement || skilledScope;
  const waiverDate =
    (waiverAtLodgement &&
      !!visa.visitorWaiver &&
      (mandatory || visa.visitorWaiver !== 'not-waived')) ||
    (skilledScope && visa.visitorWaiver === 'waived-skilled');
  return {
    application,
    waiver,
    waiverDate,
    held,
    mandatory,
    waiverAtLodgement,
    skilledScope,
  };
}

export function australiaVisitorVisaFields(
  r: VisitorScope,
  visa: Partial<AuVisa>,
) {
  // Combining all routes needs at most these contexts. All other substantive
  // routes share the general lodgement date and one of these waiver scopes.
  const paths = r.pathway ? [r.pathway] : (['AU-858', 'AU-PARTNER'] as const);
  const uses = paths
    .filter((path) => path !== 'AU-CITIZENSHIP')
    .map((path) => visitorVisaUse(r, visa, visitorLodgement(r, path)));
  return {
    application: uses.some((use) => use.application),
    waiver: uses.some((use) => use.waiver),
    waiverDate: uses.some((use) => use.waiverDate),
  };
}

export function australiaActiveVisitorVisas(r: VisitorScope) {
  return r.visas?.map((visa) => {
    const { application, waiver, waiverDate } = australiaVisitorVisaFields(
      r,
      visa,
    );
    const row = { ...visa };
    if (!application) delete row.visitorApplicationDate;
    if (!waiver) delete row.visitorWaiver;
    if (!waiverDate) delete row.visitorWaiverDate;
    return row;
  });
}

function visitorHistory(
  r: AuFullRequest,
  lodgement: ReturnType<typeof visitorLodgement>,
) {
  const { date, location } = lodgement;
  let needsEvidence = false;
  let blocked = false;
  let covered = false;
  let restricted = false;
  let matching = 0;
  let possibleOtherCondition = false;
  for (const visa of r.visas ?? []) {
    const use = visitorVisaUse(r, visa, lodgement);
    const approved =
      use.waiver &&
      (visa.visitorWaiver === 'waived-general' ||
        visa.visitorWaiver === 'waived-skilled');
    const evidence =
      use.waiverDate &&
      visa.visitorWaiverDate &&
      visa.visitorWaiverDate >= visa.from
        ? visa.visitorWaiverDate
        : undefined;
    if (use.skilledScope && visa.visitorWaiver === 'waived-skilled') {
      if (!evidence || evidence === date) needsEvidence = true;
      else if (evidence < date) restricted = true;
    }
    if (use.held === false) {
      if (
        location === 'onshore' &&
        visa.from <= date &&
        visa.subclass !== 'bridging' &&
        visa.subclass !== 'bridging-trt' &&
        heldSinceEntry(r, visa, date) !== false
      )
        possibleOtherCondition = true;
      continue;
    }
    const applied = use.application ? visa.visitorApplicationDate : undefined;
    if (applied && applied > visa.from) {
      needsEvidence = true;
      possibleOtherCondition = true;
    } else if (use.mandatory || (use.waiverAtLodgement && approved)) {
      if (approved && evidence && use.held === true) matching++;
      else possibleOtherCondition = true;
      if (use.held === undefined || !evidence) needsEvidence = true;
      else if (approved && evidence < date) covered = true;
      else if ((approved && evidence > date) || (!approved && evidence >= date))
        blocked = true;
      else needsEvidence = true;
    } else if (use.application) {
      if (!applied) needsEvidence = true;
      if (visa.subclass === '600' || !applied) possibleOtherCondition = true;
    } else if (visa.subclass === '600') {
      possibleOtherCondition = true;
    }
  }
  return {
    needsEvidence,
    blocked,
    covered,
    restricted,
    matchedWaiver: matching === 1 && !possibleOtherCondition,
  };
}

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
  r: AuFullRequest,
  check: CountryCheck,
  pathway: AuFullPathId,
): CountryCheck {
  const lodgement = visitorLodgement(r, pathway);
  const { skilledWaiverCounts, location } = lodgement;
  const history = visitorHistory(r, lodgement);
  const messages = textFor(r);
  const pending = (id: string) => {
    if (check.status !== 'NOT_MET') {
      check.status = 'UNKNOWN';
      check.pendingDetails = [...(check.pendingDetails ?? []), id];
    }
  };
  const block = () => {
    check.status = 'NOT_MET';
    delete check.pendingDetails;
  };
  const condition = r.noFurtherStay;
  if (location !== 'onshore') {
    const legacyRestriction =
      (condition === 'waived-skilled' || condition === 'waived') &&
      !skilledWaiverCounts;
    if (legacyRestriction || history.restricted) {
      pending('PD-455');
      if (!history.restricted && condition === 'waived')
        check.explanation += messages(
          ' 豁免依据不明，可能是按 reg 2.05(4AA) 或 (5A) 获准。',
          ' The basis of the waiver is unknown and may be reg 2.05(4AA) or (5A).',
        );
      check.explanation += history.restricted
        ? messages(
            ' 这份访客签证按 reg 2.05(4AA) 获准的 8503 豁免限制可递交的签证类别（reg 2.07AG(1)）。本签证不在清单上，条文未写明是否同样适用于境外递交（PD-455）。',
            ' This visitor visa’s 8503 waiver under reg 2.05(4AA) limits the visa classes available under reg 2.07AG(1). This visa is outside the list. The regulation does not specify whether it also applies to offshore lodgement (PD-455).',
          )
        : messages(
            ' 按 reg 2.05(4AA) 或 (5A) 获准豁免后，reg 2.07AG 只允许有效递交所列技术类签证，本签证不在其中；条文没有限定境内递交，在境外递交是否同样受限未写明（PD-455）。',
            ' After a waiver under reg 2.05(4AA) or (5A), reg 2.07AG allows valid applications only for the listed skilled visas, and this visa is not one of them. The regulation does not limit this to applications made in Australia, and whether it reaches an application made outside Australia is not stated (PD-455).',
          );
      if (history.restricted)
        check.sources.push({
          srcId: 'SRC-680',
          locator: 'vol 1 regs 2.05(4AA), 2.07AG(1)',
        });
      else check.sources.push(...skilled.sources);
    }
  } else {
    const pendingConflict = condition === 'waiver-pending' && history.covered;
    if (
      history.restricted ||
      history.blocked ||
      condition === 'barred' ||
      (condition === 'waiver-pending' &&
        !pendingConflict &&
        !history.needsEvidence) ||
      (condition === 'waived-skilled' && !skilledWaiverCounts)
    )
      block();
    else if (
      condition === undefined ||
      (condition === 'waived' && !skilledWaiverCounts)
    ) {
      if (check.status === 'MET') check.status = 'UNKNOWN';
    }
    if (
      condition === 'waiver-pending' &&
      (!pendingConflict || !history.matchedWaiver) &&
      (history.needsEvidence || pendingConflict)
    ) {
      pending('PD-550');
      check.explanation += messages(
        ' 无法把旧题的待批豁免与逐签证证据明确对应（PD-550）。',
        ' The earlier pending-waiver answer cannot be matched to the per-visa evidence (PD-550).',
      );
    }
    const { appliedFrom, subclasses } = visitor.value;
    check.explanation += messages(
      ` 核对自最近一次入境以来所持签证。若 8503 等条件限制本次申请，递交前须已获豁免。${appliedFrom} 起申请的访客签证（${subclasses.join('、')} 类）一律附 8503。自最近一次入境以来持有过附 8503 签证的人（包括入境后在境内获批的），在境内申请保护签证以外的实质签证（如 820 配偶签证）前须先依 reg 2.05 获豁免（(4) 为 compelling and compassionate circumstances，(4AA) 为确有意申请部分技术类签证）；过桥签证不属于实质签证。`,
      ` Check visas held since the last entry. A condition such as 8503 that bars this application must have been waived before lodgement. Visitor visas (subclasses ${subclasses.slice(0, -1).join(', ')} and ${subclasses.at(-1)}) applied for on or after ${appliedFrom} always carry 8503. Anyone who has held a visa subject to 8503 since last entering Australia, including one granted in Australia, needs a waiver under reg 2.05 (compelling and compassionate circumstances under (4), or for some skilled visas a genuine intention to apply under (4AA)) before applying in Australia for any substantive visa other than a protection visa (such as a subclass 820 partner visa); bridging visas are not substantive visas.`,
    );
    if (!skilledWaiverCounts)
      check.explanation += messages(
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
  }
  if (history.restricted && location === 'onshore') {
    check.sources.push({
      srcId: 'SRC-680',
      locator: 'vol 1 regs 2.05(4AA), 2.07AG(1)',
    });
    check.explanation += messages(
      ' 逐签证证据显示递交前已获 reg 2.05(4AA) 豁免，reg 2.07AG(1) 的签证类别限制不因再次入境而解除。',
      ' The per-visa record shows a reg 2.05(4AA) waiver granted before lodgement. Re-entry does not remove the reg 2.07AG(1) visa class restriction.',
    );
  }
  if (history.blocked || history.needsEvidence || history.covered) {
    check.sources.push({
      srcId: 'SRC-681',
      locator: 'Check your visa; After you request a waiver',
    });
  }
  if (history.blocked) {
    check.explanation += messages(
      ' 签证记录显示，最近入境以来持有须附 8503 的访客签证，本次递交前没有适用的豁免。',
      ' The history shows a visitor visa subject to condition 8503 held since last entry and no waiver granted before this lodgement.',
    );
  } else if (history.needsEvidence) {
    if (!check.pendingDetails?.includes('PD-550')) pending('PD-550');
    check.explanation += messages(
      ' 访客签证原申请日、最近入境后的持有记录或递交前生效的豁免证据不足。请核对批签信、VEVO 或豁免决定（PD-550）。',
      ' The original visitor application date, visa history since last entry or evidence of a waiver before lodgement is incomplete. Check the grant letter, VEVO or waiver decision (PD-550).',
    );
  } else if (
    history.covered &&
    check.status !== 'NOT_MET' &&
    !check.pendingDetails?.includes('PD-550')
  ) {
    check.explanation += messages(
      ' 签证记录显示本次递交前已取得该访客签证的 8503 豁免。其他限制按各自证据核对。',
      ' The 8503 waiver for that visitor visa was granted before this lodgement. Other restrictions are checked separately.',
    );
  }
  return check;
}
