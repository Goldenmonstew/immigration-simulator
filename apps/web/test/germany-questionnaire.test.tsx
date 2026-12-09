import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import GermanySimulatePage from '../app/germany/simulate/page';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { createGermanyDraft, type GermanyDraft } from '../lib/germany-draft';

// Keep each rendered input's change handler so a test can type into it.
type Change = (event: { target: { value: string } }) => void;
const inputs = new Map<string, Change>();
vi.mock('../app/simulate/field', async (original) => {
  const { Field } = await original<typeof import('../app/simulate/field')>();
  return {
    Field: (props: Parameters<typeof Field>[0]) => {
      if (isValidElement<{ onChange: Change }>(props.children))
        inputs.set(props.id, props.children.props.onChange);
      return <Field {...props} />;
    },
  };
});

function form(
  draft: GermanyDraft,
  update: (patch: Partial<GermanyDraft>) => void = () => {},
  errors: Record<string, TranslationKey> = {},
) {
  inputs.clear();
  return renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      {GermanySimulatePage().props.children({ draft, errors, update })}
    </LocaleContext>,
  );
}

const draft: GermanyDraft = {
  ...createGermanyDraft('2026-12-09'),
  routes: ['R01', 'R03'],
  step: 2,
};

test('the questionnaire page hands each edit to the machine, which writes it where the answer lives', () => {
  const update = vi.fn();
  form(draft, update);
  inputs.get('de-common-contributionMonths')!({ target: { value: '60' } });
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ contributionMonths: 60, common: {} }),
  );
  inputs.get('de-common-passport')!({ target: { value: 'valid' } });
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ common: { passport: 'valid' } }),
  );
  form({ ...draft, step: 3 }, update);
  inputs.get('de-route-R03-germanB1')!({ target: { value: 'yes' } });
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ germanB1: true, mobility: {} }),
  );
  // A value the machine does not take leaves the draft as it is.
  update.mockClear();
  form(draft, update);
  inputs.get('de-common-contributionMonths')!({ target: { value: 'sixty' } });
  expect(update).not.toHaveBeenCalled();
});

test('a folded section stays open while the last check reported errors in it', () => {
  const open = (errors: Record<string, TranslationKey>) =>
    [
      ...form(draft, () => {}, errors).matchAll(
        /<details([^>]*)><summary>([^<]*)<\/summary>/g,
      ),
    ]
      .filter(([, attributes]) => attributes.includes('open=""'))
      .map(([, , title]) => title);
  expect(open({})).toEqual([]);
  // Also for a row removed since the check; other sections stay folded.
  expect(open({ 'de-common-household-members-2': 'de.form.required' })).toEqual(
    [t('de.form.commonLivelihood')],
  );
});
