// Words the questionnaire machines use beside each country's own dictionary.
// The site dictionaries spread them in, so pages keep the same keys, and a
// machine imports these alone instead of every country's text.
export const machineZh = {
  'form.yes': '是',
  'form.no': '否',
  'result.earliest': '最早可申请日期（推算）',
  'result.undetermined': '尚无法确定',
  'country.timeDate': '仅按时间条件推算的日期',
  'country.departure': '出境日',
  'country.returnDeadline': '返日期限',
  'country.status.MET': '已满足条件',
  'country.status.FUTURE': '最早 {date} 满足条件',
  'country.status.NOT_MET': '未满足条件',
  'country.status.UNKNOWN': '无法确定',
  'country.status.NOT_APPLICABLE': '不适用',
};

export const machineEn: Record<keyof typeof machineZh, string> = {
  'form.yes': 'Yes',
  'form.no': 'No',
  'result.earliest': 'Earliest projected application date',
  'result.undetermined': 'Not yet determined',
  'country.timeDate': 'Date based on time requirements alone',
  'country.departure': 'Departure date',
  'country.returnDeadline': 'Return deadline',
  'country.status.MET': 'Requirements met',
  'country.status.FUTURE': 'Requirements met from {date}',
  'country.status.NOT_MET': 'Requirements not met',
  'country.status.UNKNOWN': 'Undetermined',
  'country.status.NOT_APPLICABLE': 'Does not apply',
};
