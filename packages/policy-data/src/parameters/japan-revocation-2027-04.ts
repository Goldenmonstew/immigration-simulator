import type { Parameter } from '../types';

// Revocation of permanent residence and conversion by the minister's own
// authority, added by Act No. 60 of 2024 (Immigration Control Act art. 22-4(1)
// items 8 and 9, art. 22-6), in force from 2027-04-01.
const law = (locator: string) => ({ srcId: 'SRC-441', locator });
const revocationGuideline = (locator: string) => ({
  srcId: 'SRC-630',
  locator,
});

export const japanRevocation2027_04 = {
  asOf: '2026-11-29',
  ruleSetId: 'jp.pr-revocation-2027-04',
  basedOn: 'jp.current-law-2026-11',
  values: {
    effectiveFrom: {
      value: '2027-04-01',
      sources: [
        { srcId: 'SRC-555', locator: '施行期日を定める政令 (p1)' },
        law('附則第1条'),
      ],
    },
    // Recognised refugees and persons granted complementary protection are
    // outside art. 22-4(1); special permanent residents are not covered.
    excludedRecognitions: {
      value: ['refugee', 'complementary-protection'],
      sources: [law('第22条の4第1項本文')],
    },
    notCoveredStatuses: {
      value: ['special-permanent'],
      sources: [{ srcId: 'SRC-631', locator: 'Q1' }],
    },
    residenceCardCarryAge: {
      value: 16,
      sources: [law('第23条第5項')],
    },
    // Reasons for non-payment the guideline does not expect to count as
    // intentional: unavoidable hardship, an instalment or deferral plan
    // being kept, equivalent livelihood protection, and employer withholding.
    notIntentionalReasons: {
      value: [
        'unavoidable',
        'instalments-kept',
        'livelihood-protection-equivalent',
        'employer-withheld',
      ],
      sources: [revocationGuideline('第2の2(2)、(3)② ア–エ (p5–p7)')],
    },
    listedOffences: {
      value: [
        '刑法第2編第12章、第16章–第19章、第23章、第26章、第27章、第31章、第33章、第36章、第37章、第39章',
        '暴力行為等処罰に関する法律第1条、第1条ノ2、第1条ノ3（刑法第222条、第261条に係る部分を除く）',
        '盗犯等の防止及び処分に関する法律',
        '特殊開錠用具の所持の禁止等に関する法律第15条、第16条',
        '自動車の運転により人を死傷させる行為等の処罰に関する法律第2条、第6条第1項',
        '盗難特定金属製物品の処分の防止等に関する法律第22条',
      ],
      sources: [
        law('第22条の4第1項第9号'),
        revocationGuideline('第2の3 注3 (p7)'),
      ],
    },
    usualConversionStatus: {
      value: 'teijusha',
      sources: [
        law('第22条の6第1項'),
        revocationGuideline('第4の1 (p9–p10)'),
        { srcId: 'SRC-631', locator: 'Q12、Q13' },
      ],
    },
  },
} as const satisfies {
  asOf: string;
  ruleSetId: string;
  basedOn: string;
  values: Record<string, Parameter<number | string | readonly string[]>>;
};
