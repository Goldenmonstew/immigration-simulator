import type { DisplayName } from './display-names';

type PayTable = '3' | '3a' | '4' | '5';
export interface SkilledWorkerNationalRate {
  id: string;
  label: DisplayName;
  table: PayTable;
  annual: number;
  /** Missing when SW 14.4(c) uses a fraction of the full-time salary. */
  basisHours?: number;
  pre2025Only?: boolean;
}

export const skilledWorkerNationalPaySource = {
  srcId: 'SRC-017',
  locator: 'Tables 3, 3a, 4 and 5, introductions and going-rate columns',
};

const regions: DisplayName[] = [
  { 'zh-CN': '英格兰', en: 'England' },
  { 'zh-CN': '苏格兰', en: 'Scotland' },
  { 'zh-CN': '威尔士', en: 'Wales' },
  { 'zh-CN': '北爱尔兰', en: 'Northern Ireland' },
  {
    'zh-CN': '英格兰（伦敦及边缘地区除外）',
    en: 'England (outside London and Fringe)',
  },
  { 'zh-CN': '伦敦边缘地区', en: 'London Fringe' },
  { 'zh-CN': '外伦敦', en: 'Outer London' },
  { 'zh-CN': '内伦敦', en: 'Inner London' },
];

function entry(
  id: string,
  en: string,
  zh: string,
  table: PayTable,
  annual: number,
  region?: number,
  basisHours?: number,
  pre2025Only?: boolean,
): SkilledWorkerNationalRate {
  return {
    id,
    table,
    annual,
    basisHours,
    pre2025Only,
    label:
      region === undefined
        ? { en, 'zh-CN': zh }
        : {
            en: `${regions[region].en} · ${en}`,
            'zh-CN': `${regions[region]['zh-CN']} · ${zh}`,
          },
  };
}

// Table 4, in administration and band order. Rates reference hours in the
// table itself, including the different full-time week in Scotland.
const health = [
  ['3', 24071, 26869, 24433, 22816],
  ['4', 26530, 29116, 26928, 25147],
  ['5', 29970, 31892, 30420, 28407],
  ['6', 37338, 39912, 37898, 35392],
  ['7', 46148, 48788, 46840, 43742],
  ['8a', 53755, 60126, 54550, 50952],
  ['8b', 62215, 70986, 63150, 58972],
  ['8c', 74290, 83837, 75405, 70417],
  ['8d', 88168, 99534, 89491, 83571],
  ['9', 105385, 117732, 106967, 99891],
] as const;
const healthRates = health.flatMap(([band, ...rates], bandIndex) =>
  rates.map((rate, region) =>
    entry(
      `afc-${band}-${region}`,
      `Band ${band}`,
      `${band} 级薪带`,
      '4',
      rate,
      region,
      region === 1 ? 37 : 37.5,
      bandIndex < 2,
    ),
  ),
);

// Table 5: unlisted role / region combinations have no rate.
const education = [
  [
    'unqualified',
    'Unqualified teacher / probationer',
    '未获资格教师／见习教师',
    21731,
    23140,
    25758,
    27252,
    33594,
    21812,
    0,
  ],
  [
    'qualified',
    'Qualified teacher',
    '合资格教师',
    31650,
    33075,
    36413,
    38766,
    40305,
    32433,
    30000,
  ],
  ['chartered', 'Chartered teacher', '特许教师', 0, 0, 0, 0, 52158, 0, 0],
  ['principal', 'Principal teacher', '首席教师', 0, 0, 0, 0, 55155, 0, 0],
  [
    'leadership',
    'Leadership group',
    '领导职级',
    49781,
    51151,
    53731,
    59186,
    0,
    50653,
    47241,
  ],
  [
    'practitioner',
    'Leading practitioner',
    '骨干教师',
    50025,
    51403,
    53994,
    59478,
    0,
    50902,
    0,
  ],
  [
    'head',
    'Head teacher',
    '校长',
    56316,
    57693,
    60266,
    65731,
    62556,
    57304,
    53309,
  ],
] as const;
const educationRegions = [4, 5, 6, 7, 1, 2, 3];
const educationRates = education.flatMap(([id, en, zh, ...rates]) =>
  rates.flatMap((rate, index) =>
    rate
      ? [
          entry(
            `teacher-${id}-${educationRegions[index]}`,
            en,
            zh,
            '5',
            rate,
            educationRegions[index],
          ),
        ]
      : [],
  ),
);

// Table 3 rates listed directly, including occupation-specific hours.
type RoleRow = [
  id: string,
  en: string,
  zh: string,
  annual: number,
  hours?: number,
];
const foundation1 = ['f1', 'Foundation doctor F1', '基础培训医生 F1'] as const;
const foundation2 = ['f2', 'Foundation doctor F2', '基础培训医生 F2'] as const;
const registrar = ['registrar', 'Specialty registrar', '专科培训医生'] as const;
const registrarEarly = [
  'registrar-early',
  'Specialty registrar ST/CT1–2',
  '专科培训医生 ST/CT1–2',
] as const;
const registrarLate = [
  'registrar-late',
  'Specialty registrar CT/ST3 and above',
  '专科培训医生 CT/ST3 及以上',
] as const;
const specialty = ['specialty', 'Specialty doctor', '专科医生'] as const;
const gp = ['gp', 'Salaried general practitioner', '受薪全科医生'] as const;
const specialist = ['specialist', 'Specialist doctor', '专科医师'] as const;
const consultant = ['consultant', 'Consultant', '顾问医师'] as const;
const doctors: RoleRow[][] = [
  [
    [...foundation1, 36616],
    [...foundation2, 42008],
    [...registrarEarly, 49909],
    [
      'registrar-late',
      'Specialty registrar CT3/ST3–5',
      '专科培训医生 CT3/ST3–5',
      61825,
    ],
    [...specialty, 59175],
    [...gp, 73113],
    [...specialist, 96990],
    [...consultant, 105504],
  ],
  [
    [...foundation1, 34500],
    [...foundation2, 42794],
    [...registrar, 45504],
    [...specialty, 47905],
    [...gp, 74192],
    [...consultant, 107144],
  ],
  [
    [...foundation1, 33307],
    [...foundation2, 41073],
    [...registrarEarly, 43821],
    [...registrarLate, 43821],
    [...specialty, 59727],
    [...gp, 76079],
    [...consultant, 106000, 37.5],
  ],
  [
    [...foundation1, 29566],
    [...foundation2, 36371],
    [...registrarEarly, 38780],
    [...registrarLate, 44283],
    [...specialty, 52530],
    [...gp, 69974],
    [...specialist, 83945],
    [...consultant, 94127],
  ],
];

const dentalFoundation = [
  'foundation',
  'Dental foundation / vocational training',
  '牙科基础／职业培训',
] as const;
const dentalCore = ['core', 'Dental core training', '牙科核心培训'] as const;
const dentalSpecialty = [
  'specialty',
  'Dental specialty training',
  '牙科专科培训',
] as const;
const dentalA = ['band-a', 'Dental band A', '牙科 A 级薪带'] as const;
const dentalB = ['band-b', 'Dental band B', '牙科 B 级薪带'] as const;
const dentalC = ['band-c', 'Dental band C', '牙科 C 级薪带'] as const;
const dentists: RoleRow[][] = [
  [
    [...dentalFoundation, 38472, 35],
    [...dentalCore, 49909],
    [...dentalSpecialty, 61825],
    [...dentalA, 50512, 37.5],
    [...dentalB, 78573, 37.5],
    [...dentalC, 94007, 37.5],
    [...consultant, 105504],
  ],
  [
    [...dentalFoundation, 39603, 35],
    [...dentalCore, 50538],
    [...dentalA, 52035],
    [...dentalB, 80942],
    [...dentalC, 96841],
  ],
  [
    [...dentalFoundation, 38292],
    [...dentalCore, 41269],
    [...dentalA, 50789],
    [...dentalB, 79003],
    [...dentalC, 94525],
    [...consultant, 106000, 37.5],
  ],
  [
    ['foundation', 'Dental foundation year two', '牙科基础培训第二年', 36371],
    [...dentalSpecialty, 38780, 40],
    ['community', 'Community dental officer', '社区牙医', 47655, 37.5],
    [
      'community-senior',
      'Senior community dental officer',
      '高级社区牙医',
      74129,
      37.5,
    ],
    [
      'community-specialist',
      'Specialist community dentist',
      '专科社区牙医',
      88686,
      37.5,
    ],
    [
      'community-assistant-director',
      'Assistant community clinical director',
      '社区临床助理主任',
      88686,
      37.5,
    ],
    [
      'community-director',
      'Community clinical director',
      '社区临床主任',
      88686,
      37.5,
    ],
    ['admin', 'Administrative dental officer', '行政牙医', 43738, 37],
    [
      'admin-senior',
      'Senior administrative dental officer',
      '高级行政牙医',
      62500,
      37,
    ],
    [
      'admin-assistant-director',
      'Assistant administrative clinical director',
      '行政临床助理主任',
      83051,
      37,
    ],
    [
      'admin-director',
      'Administrative clinical director',
      '行政临床主任',
      83051,
      37,
    ],
    [...consultant, 94127, 40],
  ],
];

const furtherEducation: RoleRow[][] = [
  [
    ['unqualified', 'Unqualified lecturer', '未获资格讲师', 22387],
    ['qualified', 'Qualified lecturer', '合资格讲师', 27786],
    ['advanced', 'Advanced teaching and training', '高级教学与培训', 41905],
    ['leadership', 'Leadership and management', '领导与管理', 41905],
  ],
  [
    ['lecturer', 'Lecturer', '讲师', 27786],
    ['senior', 'Senior lecturer', '高级讲师', 41905],
  ],
  [
    [
      'associate',
      'Instructor / demonstrator / associate lecturer',
      '导师／演示员／副讲师',
      24048.75,
    ],
    ['main', 'Main grade lecturer', '主职级讲师', 30619.64],
    ['upper', 'Upper pay spine', '高薪档', 44010.49],
    ['management', 'Management', '管理职级', 47696.57],
  ],
  [
    ['lecturer', 'Lecturer', '讲师', 30000],
    ['principal', 'Principal lecturer', '首席讲师', 52361],
    ['head', 'Head of department', '部门负责人', 55339],
  ],
];

const direct = (prefix: string, nations: RoleRow[][], fullTimeHours?: number) =>
  nations.flatMap((roles, region) =>
    roles.map(([id, en, zh, annual, hours]) =>
      entry(
        `${prefix}-${id}-${region}`,
        en,
        zh,
        '3',
        annual,
        region,
        hours ?? fullTimeHours,
      ),
    ),
  );

const doctorRates = direct('doctor', doctors, 40);
const dentalRates = [
  ...direct('dental', dentists.slice(0, 3), 40),
  ...dentists[3].map(([id, en, zh, annual, hours]) =>
    entry(`dental-${id}-3`, en, zh, '3', annual, 3, hours),
  ),
];
const furtherEducationRates = direct('fe', furtherEducation);
const psychologists = [
  entry(
    'psychologist',
    'Educational psychologist',
    '教育心理学家',
    '3',
    56763,
    1,
  ),
  entry(
    'psychologist-senior',
    'Senior / depute principal / principal educational psychologist',
    '高级／副首席／首席教育心理学家',
    '3',
    76701,
    1,
  ),
];
const assistants = [
  entry(
    'classroom-assistant',
    'General / classroom assistant',
    '普通／课堂助理',
    '3a',
    23656,
  ),
  entry(
    'sen-classroom-assistant',
    'SEN classroom assistant',
    '特殊教育课堂助理',
    '3a',
    25147,
  ),
];

const schoolSocCodes = ['2313', '2314', '2315', '2316', '2321'];
const directAssistantSocs = ['6112', '6113'];

/** Call for an occupation listed in Table 3 or Table 3a. */
export function skilledWorkerNationalRates(soc: string) {
  switch (soc) {
    case '2211':
    case '2212':
      return doctorRates;
    case '2253':
      return dentalRates;
    case '2312':
      return furtherEducationRates;
    case '2226':
      return [...psychologists, ...healthRates];
    case '3231':
      return assistants;
    default:
      if (schoolSocCodes.includes(soc)) return educationRates;
      if (directAssistantSocs.includes(soc)) return assistants.slice(0, 1);
      return healthRates;
  }
}

const nationalRateIds = new Set(
  [
    ...healthRates,
    ...educationRates,
    ...doctorRates,
    ...dentalRates,
    ...furtherEducationRates,
    ...psychologists,
    ...assistants,
  ].map(({ id }) => id),
);

export const isSkilledWorkerNationalRateId = (id: string) =>
  nationalRateIds.has(id);
