import type { SourceRef } from '../types';
import type { ImmigrationSalaryListEntry } from './immigration-salary-list';

// SRC-060 APP ISL1: Appendix Immigration Salary List as HC 590 inserted it,
// for a CoS issued from 2024-04-04 until HC 997 substituted the list on
// 2025-07-22 (SRC-817 Implementation, APP ISL1). HC 217 only renamed the 2112
// and 5235 entries from 2024-10-08 (SRC-816 APP ISL1–ISL2); the names here
// follow SRC-060. Same form as SRC-019's data: every occupation row in source
// order; criteria keep the source wording, nations join the country headers
// whose cells contain Yes. No removal dates.
export const immigrationSalaryListHc590: {
  source: SourceRef;
  entries: Omit<ImmigrationSalaryListEntry, 'removalDate'>[];
} = {
  source: { srcId: 'SRC-060', locator: 'APP ISL1' },
  entries: [
    {
      socCode: '1212',
      title:
        'Managers and proprietors in forestry, fishing and related services',
      criteria: 'only “fishing boat masters”',
      nations: 'Scotland',
    },
    {
      socCode: '2111',
      title: 'Chemical scientists',
      criteria: 'only jobs in the nuclear industry',
      nations: 'Scotland',
    },
    {
      socCode: '2112',
      title: 'Biological scientists and biochemists',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '2115',
      title: 'Social and humanities scientists',
      criteria: 'only archaeologists',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '2142',
      title: 'Graphic and multimedia designers',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3111',
      title: 'Laboratory technicians',
      criteria:
        'only jobs requiring 3 or more years’ related on-the-job experience. This experience must not have been gained through working illegally.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3212',
      title: 'Pharmaceutical technicians',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3411',
      title: 'Artists',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3414',
      title: 'Dancers and choreographers',
      criteria:
        'only skilled classical ballet dancers or skilled contemporary dancers who meet the standard required by internationally recognised UK ballet or contemporary dance companies. The company must be endorsed as being internationally recognised by a UK industry body such as the Arts Councils (of England, Scotland or Wales).',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3415',
      title: 'Musicians',
      criteria:
        'only skilled orchestral musicians who are leaders, principals, sub-principals or numbered string positions, and who meet the standard required by internationally recognised UK orchestras. The orchestra must be a full member of the Association of British Orchestras.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '3416',
      title: 'Arts officers, producers and directors',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5119',
      title: 'Agriculture and fishing trades not elsewhere classified',
      criteria: 'only jobs in the fishing industry',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5213',
      title: 'Welding trades',
      criteria:
        'only high integrity pipe welders, where the job requires 3 or more years’ related on-the-job experience. This experience must not have been gained through working illegally.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5235',
      title: 'Boat and ship builders and repairers',
      criteria: 'all jobs',
      nations: 'Scotland',
    },
    {
      socCode: '5312',
      title: 'Stonemasons and related trades',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5313',
      title: 'Bricklayers',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5314',
      title: 'Roofers, roof tilers and slaters',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5316',
      title: 'Carpenters and joiners',
      criteria: 'all jobs',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '5319',
      title: 'Construction and building trades not elsewhere classified',
      criteria: 'only retrofitters',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '6135',
      title: 'Care workers and home carers',
      criteria:
        'all jobs, except jobs with a working location in England are only eligible in this SOC 2020 occupation code where the sponsor holds registration with the Care Quality Commission and is currently carrying on a regulated activity. Private households or individuals (other than sole traders sponsoring someone to work for their business) cannot sponsor Skilled Worker applicants.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '6136',
      title: 'Senior care workers',
      criteria:
        'all jobs, except jobs with a working location in England are only eligible in this SOC 2020 occupation code where the sponsor holds registration with the Care Quality Commission and is currently carrying on a regulated activity.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '6129',
      title: 'Animal care services occupations not elsewhere classified',
      criteria:
        'only racing grooms, stallion handlers, stud grooms, stud hands, stud handlers and work riders',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
    {
      socCode: '9119',
      title:
        'Fishing and other elementary agriculture occupations not elsewhere classified',
      criteria:
        'only deckhands on large fishing vessels (9 metres and above) where the job requires the worker to have at least 3 years’ full-time experience in using their skills. This experience must not have been gained through working illegally.',
      nations: 'England, Scotland, Wales and Northern Ireland',
    },
  ],
};
