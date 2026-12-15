import type { Parameter, RuleSetId, SourceRef } from '../types';
import { malaysiaFull2026_11 as base } from './malaysia-2026-11';

// Malaysia after the Constitution (Amendment) Act 2025 [Act A1752]
// (SRC-501): assented and gazetted, not yet in force (SRC-502, checked
// 2026-11-29), with no commencement date (PD-417). Only the citizenship
// values the Act changes are overridden; everything else is carried over.
const act = (locator: string): SourceRef => ({ srcId: 'SRC-501', locator });
const constitution = (locator: string): SourceRef => ({
  srcId: 'SRC-500',
  locator,
});
const v = base.values;

export const malaysiaA1752 = {
  asOf: '2026-11-29',
  ruleSetId: 'my.constitution-amendment-2025',
  basedOn: base.ruleSetId,
  values: {
    ...v,
    // s.6(a): Article 19(1) "twenty-one years" becomes "eighteen years"; the
    // residence and referee values are unchanged.
    naturalisation: {
      value: { ...v.naturalisation.value, minAge: 18 },
      sources: [
        act('s.6(a) p5'),
        constitution('Art. 19(3) p46'),
        { srcId: 'SRC-512', locator: 'Conditions; Senarai Semak item 4' },
      ],
    },
    // s.2(b) and s.3: Articles 15(2) and 15A "twenty-one years" become
    // "eighteen years".
    childRegistration: {
      value: { underAge: 18 },
      sources: [act('s.2(b) p4'), act('s.3 p4')],
    },
    // s.2(a)(iii) adds Article 15(1)(c), adequate knowledge of Malay; s.8:
    // the Article 26(2) years now run from the registration date.
    wifeRegistration: {
      value: v.wifeRegistration.value,
      sources: [
        constitution('Art. 15(1) p39'),
        act('s.2(a) p3–4'),
        act('s.8 p6'),
      ],
    },
  },
} satisfies {
  asOf: string;
  ruleSetId: RuleSetId;
  basedOn: RuleSetId;
  values: Record<string, Parameter<unknown>>;
};
