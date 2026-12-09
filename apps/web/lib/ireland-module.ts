import {
  IRELAND_DRAFT_BILL_PATHWAYS,
  evaluateIrelandDraftBill,
  evaluateIrelandFull,
  type CountryResult,
  type IrelandFullPathwayId,
  type Locale,
} from '@uk-immigration/engine';
import { irelandGeneralScheme2026 } from '@uk-immigration/policy-data';
import { t } from '../i18n';
import type { CountryModule } from './country-module';
import {
  IRELAND_PATHWAYS,
  activeIrelandAnswers,
  createIrelandDraft,
  decodeIrelandDraft,
  irelandRequest,
  restoreStoredIrelandDraft,
  validateIrelandStep,
  type IrelandDraft,
} from './ireland-draft';
import { WORK_PATHS } from './ireland-fields';
import { irelandPolicy } from './ireland-policy';
import {
  irelandDraftTimeRuleTitles,
  irelandTimeRuleTitles,
} from './ireland-rule-sets';
import { irelandWhatIf, type IrelandWhatIf } from './ireland-whatif';

const draftBillPaths: readonly IrelandFullPathwayId[] =
  IRELAND_DRAFT_BILL_PATHWAYS;

function run(draft: IrelandDraft, locale: Locale) {
  const empty = {
    simulationDate: draft.simulationDate,
    permissions: [],
    trips: [],
    locale,
  };
  const result = evaluateIrelandFull({ ...empty, pathways: [] });
  // Each pathway is assessed on its own answers, in the fixed pathway order.
  const selected = IRELAND_PATHWAYS.filter((id) =>
    draft.pathways.includes(id),
  );
  result.columns[0].pathways = selected.flatMap(
    (id) =>
      evaluateIrelandFull({ ...irelandRequest(draft, id), locale }).columns[0]
        .pathways,
  );
  // The draft bill column assesses its two pathways the same way and lists
  // the other selected pathways as not assessed there.
  const bill = evaluateIrelandDraftBill({
    ...empty,
    pathways: selected.filter((id) => !draftBillPaths.includes(id)),
  }).columns[0];
  bill.pathways = [
    ...selected
      .filter((id) => draftBillPaths.includes(id))
      .flatMap(
        (id) =>
          evaluateIrelandDraftBill({ ...irelandRequest(draft, id), locale })
            .columns[0].pathways,
      ),
    ...bill.pathways,
  ];
  result.columns.push(bill);
  result.policyAsOf = [result.policyAsOf, irelandGeneralScheme2026.asOf].sort()[1];
  return presentIrelandResult(result, draft, locale);
}

/**
 * The result page's wording for an assessment, also used by the life game:
 * projection notes and short titles or explanations for the checks.
 */
export function presentIrelandResult(
  result: CountryResult,
  draft: Pick<IrelandDraft, 'workStage'>,
  locale: Locale,
) {
  for (const column of result.columns)
  for (const pathway of column.pathways) {
    // A projected date assumes the documents are still valid on that day.
    if (pathway.status === 'FUTURE')
      pathway.summary = [
        pathway.summary,
        t(
          // Only an upgrade relies on the employer’s letter.
          (WORK_PATHS as readonly string[]).includes(pathway.id) &&
            !draft.workStage
            ? 'ie.result.projectedWork'
            : 'ie.result.projected',
          locale,
        ),
      ]
        .filter(Boolean)
        .join(' ');
    // Checks without their own explanation repeat the condition title. Time
    // checks keep their sentence as the explanation under a short title.
    for (const check of pathway.checks) {
      const short = irelandTimeRuleTitles[check.id];
      if (check.explanation === check.title) {
        const title =
          column.id === 'ie.general-scheme-2026-09'
            ? (irelandDraftTimeRuleTitles[check.id] ?? short)
            : short;
        if (title) check.title = t(title, locale);
        else
          check.explanation = t(
            check.status === 'MET'
              ? 'ie.result.checkMet'
              : check.status === 'NOT_MET'
                ? 'ie.result.checkNotMet'
                : 'ie.result.checkUnknown',
            locale,
          );
      }
      // The earlier Stamp 1G clock is shown for reference only (task 89).
      if (check.id === 'IE-FAMILY-LEGACY-TIME')
        check.explanation = `${t('ie.result.legacyReference', locale)} ${check.explanation}`;
    }
  }
  return result;
}

export const irelandModule: CountryModule<IrelandDraft, IrelandWhatIf> = {
  id: 'ie',
  version: 1,
  scenarioLinks: true,
  createDraft: createIrelandDraft,
  activeAnswers: activeIrelandAnswers,
  restoreStoredDraft: restoreStoredIrelandDraft,
  validateStep: validateIrelandStep,
  decodeDraft: decodeIrelandDraft,
  resultNotes: () => ({ notices: ['ie.result.draftBillNotice'] }),
  incompleteResultMessage(_draft, locale) {
    return t('ie.result.finishQuestionnaire', locale);
  },
  run,
  whatif: irelandWhatIf,
  policy: irelandPolicy,
};
