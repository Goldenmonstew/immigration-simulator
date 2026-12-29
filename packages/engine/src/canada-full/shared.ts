import type { SourceRef } from '@uk-immigration/policy-data';
import { canadaFull2026_11 as ca } from '@uk-immigration/policy-data/canada';
import type { CaPathway, CaRequest } from '../canada';
import type { CountryCheck } from '../country-result';
import { fullYears } from '../dates';
import type { Lang } from '../rule';
import type { IsoDate } from '../types';
import type { AtlanticAnswers } from './atlantic';
import type { ExpressAnswers } from './express';
import type { FamilyAnswers } from './family';
import type {
  FederalAnswers,
  FederalApplication,
  FederalMember,
} from './federal';
import type { CaFullPathwayId } from './index';
import type { PnpAnswers } from './pnp';
import type { QuebecAnswers } from './quebec';
import type { ResidenceAnswers } from './residence';

export interface CaFullRequest extends Partial<CaRequest> {
  simulationDate: string;
  citizenshipStatus?: 'citizen' | 'possible-by-descent' | 'not-citizen';
  residence?: ResidenceAnswers;
  federal?: FederalAnswers;
  family?: FamilyAnswers;
  express?: ExpressAnswers;
  atlantic?: AtlanticAnswers;
  pnp?: PnpAnswers;
  quebec?: QuebecAnswers;
}

export function completePrApplication(application: FederalApplication) {
  return all(
    application.signed,
    application.allFamilyDeclared,
    application.validIdentityAndTravelDocuments,
    application.applicationEvidenceComplete,
    application.processingFeesPaid,
  );
}

interface FilingDates {
  federal?: IsoDate;
  provincial?: IsoDate;
  employer?: IsoDate;
  childAgeLockIn?: IsoDate;
  firstCardDetails?: IsoDate;
  citizenshipSigning?: IsoDate;
}

export function receivedBy(received: IsoDate | undefined, asOf: IsoDate) {
  return received && received <= asOf ? received : undefined;
}

export function receivedInWindow(
  received: IsoDate | undefined,
  asOf: IsoDate,
  start: IsoDate | undefined,
  end: IsoDate | undefined,
) {
  const date = receivedBy(received, asOf);
  if (!date || !start || !end) return undefined;
  return start <= date && date <= end;
}

export function documentValidAtReceipt(
  status:
    | 'valid'
    | 'expired'
    | 'revoked'
    | 'withdrawn'
    | 'refused'
    | 'pending'
    | undefined,
  issued: IsoDate | undefined,
  expires: IsoDate | undefined,
  received: IsoDate | undefined,
  asOf: IsoDate,
) {
  if (status === 'revoked' || status === 'withdrawn' || status === 'refused')
    return false;
  const date = receivedBy(received, asOf);
  if (!date || (issued && issued > asOf)) return undefined;
  if ((issued && date < issued) || (expires && date > expires)) return false;
  if (!status || status === 'pending') return undefined;
  // Today's status alone cannot establish that a certificate existed at an earlier receipt.
  if (!issued && date < asOf) return undefined;
  if (status === 'expired' && !expires) return undefined;
  return true;
}

export function filingDatesForRoute(
  req: CaFullRequest,
  id: CaFullPathwayId,
): FilingDates {
  if (id === 'CA-RESIDENCY')
    return { firstCardDetails: req.residence?.card?.firstCardDetailsDate };
  if (id === 'CA-CITIZENSHIP' || id === 'CA-CIT-MINOR-52')
    return { citizenshipSigning: req.residence?.signingDate };

  const application = req.federal?.applications?.[id];
  const receipt = application?.filedOn;
  function federalDate(...alternatives: (IsoDate | undefined)[]) {
    const dates = [receipt, ...alternatives];
    // A planned filing can still date a projection, but cannot hide an actual receipt.
    return (
      dates.find((date) => receivedBy(date, req.simulationDate)) ??
      dates.find((date) => date !== undefined)
    );
  }
  function completeFederalReceipt(
    federal: IsoDate | undefined,
    confirmed?: IsoDate,
  ) {
    return receivedBy(
      confirmed ??
        (application && completePrApplication(application)
          ? federal
          : undefined),
      req.simulationDate,
    );
  }
  const eeReceipt =
    req.express?.invitation?.program === id
      ? req.express.applicationDate
      : undefined;
  switch (id) {
    case 'CA-EE-FSW':
    case 'CA-EE-CEC':
    case 'CA-EE-FST': {
      const federal = federalDate(eeReceipt);
      return { federal, childAgeLockIn: completeFederalReceipt(federal) };
    }
    case 'CA-PNP':
      return {
        federal: federalDate(
          req.pnp?.federalFiled,
          req.pnp?.mode === 'enhanced' ? eeReceipt : undefined,
        ),
        provincial: req.pnp?.ontario?.filed,
        employer: req.pnp?.ontario?.employerFiled,
        childAgeLockIn: receivedBy(
          req.pnp?.completeNominationApplicationReceived,
          req.simulationDate,
        ),
      };
    case 'CA-AIP':
      return {
        federal: federalDate(req.atlantic?.applicationDate),
        childAgeLockIn: receivedBy(
          req.atlantic?.completeEndorsementApplicationReceived,
          req.simulationDate,
        ),
      };
    case 'CA-QC-PSTQ':
      return {
        federal: federalDate(req.quebec?.federalReceived),
        provincial: req.quebec?.filed,
        childAgeLockIn: receivedBy(
          req.quebec?.completeSelectionApplicationReceived,
          req.simulationDate,
        ),
      };
    case 'CA-FAMILY': {
      const complete = req.family?.completeApplicationReceived;
      const federal = federalDate(req.family?.filingDate, complete);
      return {
        federal,
        childAgeLockIn: completeFederalReceipt(federal, complete),
        provincial: req.family?.province?.submissionDate,
      };
    }
  }
}

/** An amount from an IRCC table that applies until IRCC updates it (PD-248). */
export function currentTableAmount(
  L: Lang,
  published: IsoDate,
  amount: number,
) {
  return L(
    ` 现行表（${published} 更新）要求 CAD ${amount}；IRCC 更新后按新表。`,
    ` The current table, updated ${published}, requires CAD ${amount}; a newer IRCC table will replace it.`,
  );
}

/** Why Québec's amounts for a later year are still unknown. */
export const quebecAdjustment = ref(
  'SRC-834',
  'Règlement, art. 112: Annexes B, C and D change every January 1 (PDF p.30)',
);

/** The yearly Québec fees or amounts for a filing date, if they are published. */
export function quebecYear<Row extends { from: IsoDate; to: IsoDate }>(
  rows: Row[],
  filed: IsoDate,
) {
  return rows.find((row) => row.from <= filed && filed <= row.to);
}

export interface DependentChildAnswers {
  /** From the lock-in date through processing as of the simulation date. */
  unmarriedAndUnpartnered?: boolean;
  dependentBeforeCutoffAndContinuing?: boolean;
  unableToSupportSelfDueToCondition?: boolean;
  /** Required consent or court documents are ready. False means missing or under review. */
  custodyAndConsentReady?: boolean;
  /** Established authority for this child, including sole authority or both legal parents joining. */
  relocationAuthority?: 'no-separate-consent-required' | 'prohibited';
}

export function dependentChildEligible(
  birth: IsoDate | undefined,
  lockIn: IsoDate | undefined,
  child: DependentChildAnswers | undefined,
) {
  if (!birth || !lockIn) return undefined;
  return fullYears(birth, lockIn) < ca.values.familyChildAge.value
    ? child?.unmarriedAndUnpartnered
    : all(
        child?.dependentBeforeCutoffAndContinuing,
        child?.unableToSupportSelfDueToCondition,
      );
}

export function minorRelocationConsent(
  birth: IsoDate | undefined,
  federalDocumentDate: IsoDate | undefined,
  answers: DependentChildAnswers | undefined,
) {
  if (!birth || !federalDocumentDate) return undefined;
  if (
    fullYears(birth, federalDocumentDate) >=
    ca.values.childConsentAgeLimit.value
  )
    return true;
  if (answers?.relocationAuthority === 'prohibited') return false;
  if (answers?.relocationAuthority === 'no-separate-consent-required')
    return true;
  return answers?.custodyAndConsentReady || undefined;
}

export function accompanyingChildrenEligible(
  members: FederalMember[] | undefined,
  lockIn: IsoDate | undefined,
  federalDocumentDate: IsoDate,
  soleChildAnswers?: DependentChildAnswers,
) {
  if (!members) return undefined;
  const children = members.filter(
    (m) =>
      (m.relationship === 'child' || m.relationship === 'grandchild') &&
      m.accompanying !== false,
  );
  return all(
    ...children.map((member) => {
      // The original family questionnaire has one child answer, with no member ID.
      const answers =
        children.length === 1 ? { ...soleChildAnswers, ...member } : member;
      const eligible = all(
        dependentChildEligible(member.dateOfBirth, lockIn, answers),
        minorRelocationConsent(
          member.dateOfBirth,
          federalDocumentDate,
          answers,
        ),
      );
      return member.accompanying || eligible === true ? eligible : undefined;
    }),
  );
}

export interface Item extends CountryCheck {
  /** A document option, reference calculation, fee or later-stage reminder. */
  advisory?: boolean;
  /** First projected date this substantive time requirement is met. */
  earliestDate?: CaPathway['earliestDate'];
  /** Original physical-presence calculation, before exceptions or other conditions. */
  timeBaseline?: Pick<
    CaPathway,
    'status' | 'summary' | 'earliestDate' | 'pendingDetails'
  >;
}

type Answer = boolean | undefined;

export interface Context {
  req: CaFullRequest;
  L: Lang;
  check(
    id: string,
    title: string,
    ok: Answer,
    explanation: string,
    sources: SourceRef[],
    pending?: string[],
    advisory?: boolean,
  ): Item;
}

export function all(...values: Answer[]): Answer {
  return values.includes(false)
    ? false
    : values.includes(undefined)
      ? undefined
      : true;
}

export function any(...values: Answer[]): Answer {
  return values.includes(true)
    ? true
    : values.includes(undefined)
      ? undefined
      : false;
}

export function ref(srcId: string, locator: string, url?: string): SourceRef {
  return url ? { srcId, locator, url } : { srcId, locator };
}
