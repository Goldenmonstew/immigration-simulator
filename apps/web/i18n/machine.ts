// Words the questionnaire machines use beside each country's own dictionary.
// The site dictionaries spread them in, so pages keep the same keys, and a
// machine imports these alone instead of every country's text.
export const machineZh = {
  'form.yes': '是',
  'form.no': '否',
  'result.earliest': '最早可申请日期（推算）',
  'country.timeDate': '仅按时间条件推算的日期',
  'country.departure': '出境日',
  'country.returnDeadline': '返日期限',
};

export const machineEn: Record<keyof typeof machineZh, string> = {
  'form.yes': 'Yes',
  'form.no': 'No',
  'result.earliest': 'Earliest projected application date',
  'country.timeDate': 'Date based on time requirements alone',
  'country.departure': 'Departure date',
  'country.returnDeadline': 'Return deadline',
};
