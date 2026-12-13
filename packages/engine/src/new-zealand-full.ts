import { newZealandFull2026_11 } from '@uk-immigration/policy-data/new-zealand';
import type { CountryResult } from './country-result';
import { nzMixedReturnDepartures, type NzTrip } from './new-zealand';
import {
  createNzContext,
  not,
  type NzCommonAnswers,
  type NzTimeAnswers,
} from './new-zealand-checks';
import { familyPathways, type NzFamilyAnswers } from './new-zealand-family';
import {
  nzLocationOn,
  residentPathways,
  type NzResidentAnswers,
} from './new-zealand-resident';
import { skilledPathways, type NzSkilledAnswers } from './new-zealand-skilled';

export interface NzFullRequest extends NzTimeAnswers {
  common?: NzCommonAnswers;
  resident?: NzResidentAnswers;
  skilled?: NzSkilledAnswers;
  family?: NzFamilyAnswers;
}

// The filing location, or the older questions on where the applicant is
// where they agree.
function filingFromOverseas(request: NzFullRequest) {
  const legacy = new Set(
    [
      request.skilled?.green?.filingFromOverseas,
      not(request.family?.religious?.inNz),
      not(request.resident?.travel?.currentlyInNz),
    ].filter((location) => location !== undefined),
  );
  return (
    request.common?.residenceFiling?.filingFromOverseas ??
    (legacy.size === 1 ? [...legacy][0] : undefined)
  );
}

// A given answer on where someone is, replaced by the location on another
// day or, where that is unknown, dropped.
function moved<T extends object>(
  record: T | undefined,
  key: keyof T & string,
  location: boolean | undefined,
): T | undefined {
  return record?.[key] === undefined ? record : { ...record, [key]: location };
}

// The request for an application made on a later date. An answer on where
// someone is speaks for the day it was given: on the later date their listed
// trips say where they are, as projected dates assume (in New Zealand apart
// from the trips entered; nzLocationOn), and where the trips cannot tell, the
// answer is dropped. Every other answer is read as given.
export function nzRequestOn(
  request: NzFullRequest,
  date: string,
): NzFullRequest {
  const { common, resident, skilled, family } = request;
  const on = (trips: NzTrip[] | undefined, answered: boolean | undefined) =>
    nzLocationOn(
      nzMixedReturnDepartures(trips).size ? [] : (trips ?? []),
      request.simulationDate,
      answered,
      date,
    );
  const inNz = on(
    request.trips,
    not(filingFromOverseas(request)) ?? resident?.travel?.currentlyInNz,
  );
  return {
    ...request,
    simulationDate: date,
    common: common && {
      ...common,
      residenceFiling: moved(
        common.residenceFiling,
        'filingFromOverseas',
        not(inNz),
      ),
      dependants: common.dependants?.map((person) => {
        const application = person.prvApplication;
        const own = on(
          application?.trips,
          not(person.residenceFiling?.filingFromOverseas) ??
            application?.travel?.currentlyInNz,
        );
        return {
          ...person,
          residenceFiling: moved(
            person.residenceFiling,
            'filingFromOverseas',
            not(own),
          ),
          prvApplication: application && {
            ...application,
            travel: moved(application.travel, 'currentlyInNz', own),
          },
        };
      }),
    },
    resident: resident && {
      ...resident,
      travel: moved(resident.travel, 'currentlyInNz', inNz),
    },
    skilled: skilled && {
      ...skilled,
      green: moved(skilled.green, 'filingFromOverseas', not(inNz)),
    },
    family: family && {
      ...family,
      religious: moved(family.religious, 'inNz', inNz),
    },
  };
}

export function evaluateNewZealandFull(request: NzFullRequest): CountryResult {
  const filing = request.common?.residenceFiling;
  const green = request.skilled?.green;
  const sectorVisa = request.skilled?.sector?.currentVisa;
  const business = request.family?.investment?.business;
  const religious = request.family?.religious;
  const conflictingVisas =
    green?.currentVisa !== undefined &&
    sectorVisa !== undefined &&
    green.currentVisa !== sectorVisa;
  const legacyVisa = conflictingVisas
    ? 'other'
    : (green?.currentVisa ??
      sectorVisa ??
      (business?.holdsBusinessInvestorWorkVisa
        ? 'business-investor-work'
        : religious?.holdsQualifyingWorkVisa
          ? 'religious-work'
          : undefined));
  const ctx = createNzContext(request, {
    ...request.common,
    residenceFiling: {
      ...filing,
      currentVisa: filing?.currentVisa ?? legacyVisa,
      filingFromOverseas: filingFromOverseas(request),
      statutoryBar:
        request.resident?.prv?.deportationLiability === 'liable'
          ? 'liable-for-deportation'
          : filing?.statutoryBar,
    },
  });
  return {
    policyAsOf: ctx.policyAsOf,
    columns: [
      {
        id: newZealandFull2026_11.ruleSetId,
        title: ctx.L('新西兰现行规则', 'Current New Zealand rules'),
        pathways: [
          ...residentPathways(ctx, request.resident ?? {}),
          ...skilledPathways(ctx, request.skilled ?? {}),
          ...familyPathways(ctx, request.family ?? {}),
        ],
      },
    ],
  };
}
