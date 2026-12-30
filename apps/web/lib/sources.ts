/** Archived copies of documents with inactive official URLs, from docs/SOURCES.md. */
export const sourceArchiveUrls: Record<string, string> = {
  'https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf':
    'https://web.archive.org/web/20241107083812id_/https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf',
  'https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf':
    'https://web.archive.org/web/20260521205136id_/https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf',
};

/**
 * Registered sources published by non-government bodies, cited only beside an
 * official source (docs/SOURCES.md). A result marks them as secondary. Each
 * country reviews its own sources when it moves to a questionnaire machine.
 */
export const secondarySources: ReadonlySet<string> = new Set([
  // IELTS score guidance, published by the test owners.
  'SRC-229',
]);

// URLs transcribed from docs/SOURCES.md, including UK advice and background sources.
export const ukSourceUrls: Record<string, string> = {
  'SRC-001':
    'https://assets.publishing.service.gov.uk/media/6ae90b0e5b14ba0182a272a4/A_Fairer_Pathway_to_Settlement_-_Government_response_to_the_consultation.pdf',
  'SRC-002':
    'https://hansard.parliament.uk/Commons/2026-11-02/debates/09F388D2-539E-4B0A-ABE2-D3195B14AF0E/ImmigrationEarnedSettlement',
  'SRC-003':
    'https://hansard.parliament.uk/Lords/2026-11-02/debates/5D3D04DB-0971-4B22-B841-6414AAFAA8C9/ImmigrationEarnedSettlement',
  'SRC-004':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-worker',
  'SRC-005':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-long-residence',
  'SRC-006':
    'https://www.gov.uk/government/publications/public-funds--2/public-funds',
  'SRC-007':
    'https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-1619-5-march-2026',
  'SRC-008':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-continuous-residence',
  'SRC-009':
    'https://www.gov.uk/government/publications/iaa-adviser-registration-explained/iaa-adviser-registration-explained',
  'SRC-010': 'https://content-api.publishing.service.gov.uk/',
  'SRC-011': 'https://www.legislation.gov.uk/new',
  'SRC-012':
    'https://www.gov.uk/government/publications/restoring-control-over-the-immigration-system-white-paper',
  'SRC-013': 'https://www.gov.uk/government/consultations/earned-settlement',
  'SRC-014':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-english-language',
  'SRC-015':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-kol-uk',
  'SRC-016':
    'https://www.gov.uk/government/organisations/immigration-advice-authority/about',
  'SRC-017':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-occupations',
  'SRC-018':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-children',
  'SRC-019':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list',
  'SRC-020':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-hong-kong-british-national-overseas',
  'SRC-021':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-global-talent',
  'SRC-022':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-family-life',
  'SRC-023':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-protection',
  'SRC-024':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-family-members',
  'SRC-025':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-koll',
  'SRC-026':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-uk-ancestry',
  'SRC-027':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-innovator-founder',
  'SRC-028':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-private-life',
  'SRC-029':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-part-8-family-members',
  'SRC-030': 'https://www.gov.uk/skilled-worker-visa/how-much-it-costs',
  'SRC-031':
    'https://www.gov.uk/government/publications/visa-regulations-revised-table/home-office-immigration-and-nationality-fees-8-october-2026',
  'SRC-032':
    'https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html',
  'SRC-033':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/40064',
  'SRC-034':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-graduate',
  'SRC-035':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-high-potential-individual',
  'SRC-036':
    'https://www.gov.uk/government/publications/high-potential-individual-visa-global-universities-list/high-potential-individual-visa-global-universities-list-2026',
  'SRC-037':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/39721',
  'SRC-038':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-03/40262',
  'SRC-039':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-10/41453',
  'SRC-040': 'https://committees.parliament.uk/oralevidence/18236/html',
  'SRC-041':
    'https://committees.parliament.uk/publications/55734/standard/pdf/',
  'SRC-042': 'https://www.gov.uk/evisa/travel-with-evisa',
  'SRC-043': 'https://www.gov.uk/eta',
  'SRC-044':
    'https://www.gov.uk/healthcare-immigration-application/how-much-pay',
  'SRC-045': 'https://www.gov.uk/life-in-the-uk-test',
  'SRC-046':
    'https://www.gov.uk/government/publications/income-tax-treatment-of-immigration-skills-charge-and-certificate-of-sponsorship-fees/income-tax-immigration-skills-charge-and-certificate-of-sponsorship-fees',
  'SRC-047':
    'https://hansard.parliament.uk/Commons/2026-11-03/debates/31AB917B-C6F4-41D2-B256-BAB5D978DA92/BudgetResolutions',
  'SRC-048':
    'https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026/statement-of-changes-to-the-immigration-rules-hc-584-3-september-2026-accessible',
  'SRC-049':
    'https://publications.parliament.uk/pa/bills/cbill/59-02/0173/260173.pdf',
  'SRC-050':
    'https://www.gov.uk/government/publications/skilled-worker-visa-caseworker-guidance/skilled-worker-caseworker-guidance-accessible',
  'SRC-051':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-student',
  'SRC-052':
    'https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student',
  'SRC-053':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-se-family-members-specified-evidence',
  'SRC-054':
    'https://assets.publishing.service.gov.uk/media/6b004d8a8d5e3dc4db765728/Family_Migration_-_Appendix_FM__Appendix_Adoption__Appendix_Child_Relative__Sponsor_with_protection___Adult_Dependent_Relative_and_Appendix_Armed_Forces_-_Adequate_maintenance_and_accommodation__1_.pdf',
  'SRC-055': 'https://www.legislation.gov.uk/ukpga/1971/77/section/3C',
  'SRC-056':
    'https://www.gov.uk/government/publications/workers-and-temporary-workers-guidance-for-sponsors-part-2-sponsor-a-worker/workers-and-temporary-workers-guidance-for-sponsors-part-2-sponsor-a-worker-accessible--2',
  'SRC-057':
    'https://www.gov.uk/government/publications/continuous-residence-caseworker-guidance/continuous-residence-guidance-accessible-version',
  'SRC-058':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/40091',
  'SRC-059':
    'https://www.gov.uk/government/publications/immigration-status-and-enforcement-action-caseworker-guidance/cancellation-and-curtailment-of-permission-accessible',
  'SRC-060':
    'https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024-accessible-version',
  'SRC-715':
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance',
  'SRC-716':
    'https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-1333-14-october-2025/statement-of-changes-to-the-immigration-rules-hc-1333-14-october-2025-accessible-version',
  'SRC-740':
    'https://www.gov.uk/government/publications/financial-requirement-caseworker-guidance/financial-requirement-caseworker-guidance-accessible',
  'SRC-780':
    'https://assets.publishing.service.gov.uk/media/69931706ceeaa48d377f6bd5/Benefit-and-pension-rates-2026-2027.pdf',
  'SRC-781':
    'https://www.legislation.gov.uk/uksi/2025/295/pdfs/uksi_20250295_en.pdf',
  'SRC-782':
    'https://www.legislation.gov.uk/uksi/2026/148/pdfs/uksi_20260148_en.pdf',
  'SRC-783':
    'https://www.gov.uk/government/publications/benefit-and-pension-rates-2027-to-2028/proposed-benefit-and-pension-rates-2027-to-2028',
  'SRC-790':
    'https://www.gov.uk/government/publications/dependent-family-members-in-work-routes-immigration-staff-guidance/dependent-family-members-in-work-routes',
  'SRC-791':
    'https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-skilled-worker',
  'SRC-792':
    'https://assets.publishing.service.gov.uk/media/5f96d1b98fa8f543f2813d7d/CCS001_CCS1020373376-001_Statement_of_changes_in_Immigration_Rules__HC_813_Web_Accessible__1_.pdf',
  'SRC-811':
    'https://www.legislation.gov.uk/uksi/1987/1967/schedule/2/2026-04-06',
  'SRC-812':
    'https://assets.publishing.service.gov.uk/media/69e0f95b98c6c9802f7ed9c7/dmg-Ch-23.pdf',
  'SRC-813':
    'https://committees.parliament.uk/publications/56172/standard/pdf/',
  'SRC-814':
    'https://assets.publishing.service.gov.uk/media/6b1a786e03ce23c9c0f8b32b/E03741972__HC_791__-_Immigration_Rules_Changes__Web_Accessible_.pdf',
  'SRC-815':
    'https://assets.publishing.service.gov.uk/media/6b1a797a9155be4b7811ed0a/E03741972__HC_791__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf',
  'SRC-816':
    'https://assets.publishing.service.gov.uk/media/6874b77a2cfe301b5fb67b13/E03196141_-_HC_217_-_Immigration_Rules_Changes__Web_Accessible___1_.pdf',
  'SRC-817':
    'https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-997-1-july-2025/statement-of-changes-to-the-immigration-rules-hc-997-1-july-2025-accessible-version',
  'SRC-818':
    'https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list',
  'SRC-861':
    'https://assets.publishing.service.gov.uk/media/6aa3c06b62ec7fe7bedf53bf/Hong_Kong_British_National__Overseas__route__1_.pdf',
  'SRC-862':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-12-11/52172',
  'SRC-863':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-23/45761',
  'SRC-864':
    'https://questions-statements.parliament.uk/written-questions/detail/2026-11-10/41729',
};

export const sourceUrls: Record<string, string> = {
  ...ukSourceUrls,
  'SRC-061':
    'https://www.legislation.gov.au/C2007A00020/2026-06-04/2026-06-04/text',
  'SRC-062':
    'https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text',
  'SRC-063':
    'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-regional-191/regional-provisional',
  'SRC-064':
    'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/employer-nomination-scheme-186/temporary-residence-transition-stream',
  'SRC-065':
    'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/partner-onshore/permanent-801',
  'SRC-066':
    'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/resident-return-visa-155-157',
  'SRC-067':
    'https://immi.homeaffairs.gov.au/citizenship/become-a-citizen/permanent-resident',
  'SRC-068':
    'https://www.homeaffairs.gov.au/foi/files/2025/fa-250801434-document-released.PDF',
  'SRC-069':
    'https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text',
  'SRC-070': 'https://www.legislation.govt.nz/act/public/1977/61/en/latest/',
  'SRC-071': 'https://www.legislation.govt.nz/act/public/2009/51/en/latest/',
  'SRC-072': 'https://opmanual.immigration.govt.nz/#/showid/30505',
  'SRC-073':
    'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/presence-requirements/',
  'SRC-074': 'https://laws-lois.justice.gc.ca/eng/acts/c-29/section-5.html',
  'SRC-075': 'https://laws-lois.justice.gc.ca/eng/acts/i-2.5/section-28.html',
  'SRC-076':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/become-canadian-citizen/eligibility.html',
  'SRC-077':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/canadian-citizenship/grant/residence/calculate-physical-presence.html',
  'SRC-078':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/card/permanent-resident-determination.html',
  'SRC-079': 'https://uscode.house.gov/us/usc/t8/s1427/',
  'SRC-080':
    'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=316',
  'SRC-081': 'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-3',
  'SRC-082':
    'https://www.uscis.gov/forms/when-to-file-your-petition-to-remove-conditions',
  'SRC-083': 'https://www.boe.es/buscar/act.php?id=BOE-A-2024-24099',
  'SRC-084': 'https://www.boe.es/buscar/act.php?id=BOE-A-1889-4763',
  'SRC-085':
    'https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/residencia/obtencion-nacionalidad',
  'SRC-086':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2023/20230100081.pdf',
  'SRC-087':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2026/20260100090.pdf',
  'SRC-088':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2010/20100100049.pdf',
  'SRC-089':
    'https://www.ypes.gr/wp-content/uploads/2026/02/Proypotheseis20260130.pdf',
  'SRC-090':
    'https://www.boe.es/buscar/pdf/2015/BOE-A-2015-10565-consolidado.pdf',
  'SRC-091': 'https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/html',
  'SRC-092':
    'https://www.irishstatutebook.ie/eli/2023/act/18/section/8/enacted/en/html',
  'SRC-093':
    'https://www.irishstatutebook.ie/eli/2026/act/9/section/295/enacted/en/html',
  'SRC-094': 'https://www.irishstatutebook.ie/eli/2005/act/23/enacted/en/pdf',
  'SRC-095':
    'https://www.irishimmigration.ie/how-to-become-an-irish-citizen-guide/',
  'SRC-096':
    'https://www.irishimmigration.ie/registering-your-immigration-permission/information-on-registering/immigration-permission-stamps/',
  'SRC-097':
    'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/without-condition-as-to-time/',
  'SRC-098':
    'https://assets.gov.ie/static/documents/cadca21c/General_Scheme_of_the_Irish_Nationality_and_Citizenship_Amendment_Bill_2026.pdf',
  'SRC-120':
    'https://files.diariodarepublica.pt/1s/2026/05/09500/0000200020.pdf',
  'SRC-121':
    'https://files.diariodarepublica.pt/1s/2024/03/04600/0000200019.pdf',
  'SRC-122': 'https://www.tribunalconstitucional.pt/tc/acordaos/20251133.html',
  'SRC-123':
    'https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf',
  'SRC-124':
    'https://files.diariodarepublica.pt/1s/2015/09/17101/0000200038.pdf',
  'SRC-125':
    'https://www.pgdlisboa.pt/leis/lei_print_articulado.php?nid=940&tabela=leis',
  'SRC-126':
    'https://aima.gov.pt/pt/viver/autorizacao-de-residencia-para-investimento-art-90-o-a',
  'SRC-127':
    'https://justica.gov.pt/Noticias/Lei-da-Nacionalidade-novas-regras-entram-em-vigor-a-19-de-maio',
  'SRC-470':
    'https://files.diariodarepublica.pt/1s/2022/03/05500/0000200059.pdf',
  'SRC-471':
    'https://files.diariodarepublica.pt/1s/2024/01/01200/0000600050.pdf',
  'SRC-472':
    'https://files.diariodarepublica.pt/1s/2022/09/19000/0002800097.pdf',
  'SRC-473':
    'https://files.diariodarepublica.pt/gratuitos/1s/2007/12/23800.pdf',
  'SRC-474':
    'https://files.diariodarepublica.pt/1s/2025/12/24900/0001400016.pdf',
  'SRC-475': 'https://aima.gov.pt/pt/temas-transversais/meios-de-subsistencia',
  'SRC-476':
    'https://aima.gov.pt/media/pages/documents/dc677d0005-1772305205/tabela-de-taxas-e-demais-encargos-a-cobrar-pelos-procedimentos-administrativos.pdf',
  'SRC-477':
    'https://aima.gov.pt/media/pages/documents/fa233e86c7-1750429842/portaria-307.pdf',
  'SRC-478': 'https://files.diariodarepublica.pt/1s/2006/08/15300/57175724.pdf',
  'SRC-479':
    'https://files.diariodarepublica.pt/1s/2024/01/01500/0001300017.pdf',
  'SRC-480':
    'https://files.diariodarepublica.pt/gratuitos/1s/2020/08/15100.pdf',
  'SRC-481':
    'https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari',
  'SRC-482': 'https://caple.letras.ulisboa.pt/exame/2/ciple',
  'SRC-483':
    'https://justica.gov.pt/Como-obter-nacionalidade-portuguesa/E-casado-ou-vive-em-uniao-de-facto-com-um-portugues-ha-mais-de-3-anos',
  'SRC-484':
    'https://aima.gov.pt/pt/nacionais-ue-e-familiares/nacionais-ue/certificado-de-residencia-permanente-para-nacionais-ue',
  'SRC-485':
    'https://files.diariodarepublica.pt/gratuitos/1s/2023/06/10700.pdf',
  'SRC-486':
    'https://files.diariodarepublica.pt/1s/2024/06/10601/0000200003.pdf',
  'SRC-487':
    'https://files.diariodarepublica.pt/1s/2025/04/06400/0000300012.pdf',
  'SRC-488':
    'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/legislacao/diplomas_legislativos/Documents/Decreto_Lei_209_2012.pdf',
  'SRC-489':
    'https://files.diariodarepublica.pt/2s/2014/10/205000000/2681226813.pdf',
  'SRC-490':
    'https://files.diariodarepublica.pt/1s/2017/07/13400/0373103734.pdf',
  'SRC-491':
    'https://files.diariodarepublica.pt/1s/2023/08/16900/0000700024.pdf',
  'SRC-492':
    'https://files.diariodarepublica.pt/1s/2026/11/22400/0000200050.pdf',
  'SRC-493':
    'https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62013CJ0244',
  'SRC-494': 'https://eur-lex.europa.eu/eli/C/2023/1392/oj/eng',
  'SRC-495':
    'https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=CELEX:62019CJ0032',
  'SRC-110': 'https://laws.e-gov.go.jp/law/326CO0000000319',
  'SRC-111': 'https://laws.e-gov.go.jp/law/325AC0000000147',
  'SRC-112': 'https://laws.e-gov.go.jp/law/129AC0000000089',
  'SRC-113':
    'https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan50.html',
  'SRC-114': 'https://www.moj.go.jp/isa/10_00279.html',
  'SRC-115':
    'https://public-comment.e-gov.go.jp/pcm/1040?CLASSNAME=PCM1040&id=315000140&Mode=1',
  'SRC-116':
    'https://www.moj.go.jp/isa/immigration/procedures/sainyukoku_00002.html',
  'SRC-805': 'https://www.moj.go.jp/isa/content/930006016.pdf',
  'SRC-806': 'https://www.moj.go.jp/isa/content/930005852.pdf',
  'SRC-807': 'https://www.moj.go.jp/isa/content/930006015.pdf',
  'SRC-808': 'https://www.moj.go.jp/isa/content/001352482.pdf',
  'SRC-809': 'https://www.moj.go.jp/isa/content/930005850.pdf',
  'SRC-117': 'https://www.moj.go.jp/MINJI/minji78.html',
  'SRC-118': 'https://www.moj.go.jp/hisho/kouhou/hisho08_00706.html',
  'SRC-119': 'https://www.moj.go.jp/isa/applications/procedures/16-4.html',
  'SRC-100':
    'https://www.gesetze-im-internet.de/aufenthg_2004/BJNR195010004.html',
  'SRC-101': 'https://www.gesetze-im-internet.de/stag/BJNR005830913.html',
  'SRC-102': 'https://www.gesetze-im-internet.de/bgb/__187.html',
  'SRC-103': 'https://www.gesetze-im-internet.de/asylvfg_1992/__55.html',
  'SRC-104': 'https://dserver.bundestag.de/btd/21/005/2100537.pdf',
  'SRC-105': 'https://dserver.bundestag.de/btd/20/090/2009044.pdf',
  'SRC-106':
    'https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/verfassung/staatsangehoerigkeit/2505_anwendungshinweise-staatsangehoerigkeit.pdf?__blob=publicationFile&v=6',
  'SRC-107':
    'https://www.bmi.bund.de/SharedDocs/downloads/DE/veroeffentlichungen/themen/migration/anwendungshinweise-fachkraefteeinwanderungsgesetz.pdf?__blob=publicationFile&v=5',
  'SRC-108':
    'https://www.verwaltungsvorschriften-im-internet.de/pdf/BMI-MI3-20091026-SF-A001.pdf',
  'SRC-109':
    'https://www.bamf.de/DE/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Migrathek/Niederlassen/niederlassen-node.html',
  'SRC-150':
    'https://www.recht.bund.de/bgbl/1/2025/364/regelungstext.pdf?__blob=publicationFile',
  'SRC-440': 'https://laws.e-gov.go.jp/law/356M50000010054',
  'SRC-441':
    'https://laws.e-gov.go.jp/api/2/law_data/326CO0000000319_20270401_506AC0000000060?response_format=xml&law_full_text_format=xml',
  'SRC-442': 'https://laws.e-gov.go.jp/law/403AC0000000071',
  'SRC-443': 'https://laws.e-gov.go.jp/law/410CO0000000178',
  'SRC-444': 'https://www.moj.go.jp/isa/01_00644.html',
  'SRC-445': 'https://www.moj.go.jp/ONLINE/NATIONALITY/6-2.html',
  'SRC-446': 'https://laws.e-gov.go.jp/law/359M50000010039',
  'SRC-447': 'https://laws.e-gov.go.jp/law/322AC0000000224',
  'SRC-448': 'https://laws.e-gov.go.jp/law/426M60000010037',
  'SRC-449': 'https://laws.e-gov.go.jp/law/505M60000010025',
  'SRC-450': 'https://www.moj.go.jp/isa/content/001436512.pdf',
  'SRC-451': 'https://www.moj.go.jp/isa/applications/procedures/16-10.html',
  'SRC-452': 'https://laws.e-gov.go.jp/law/402M50000010016',
  'SRC-453':
    'https://www.moj.go.jp/isa/applications/resources/nyukan_nyukan36.html',
  'SRC-454': 'https://laws.e-gov.go.jp/law/322AC0000000026',
  'SRC-455': 'https://www.moj.go.jp/isa/content/001351658.pdf',
  'SRC-456': 'https://www.moj.go.jp/isa/support/portal/guidebook_all.html',
  'SRC-457': 'https://www.moj.go.jp/isa/tokutei.html',
  'SRC-458': 'https://www.moj.go.jp/isa/policies/bill/nyukan_hourei_h02.html',
  'SRC-459': 'https://houmukyoku.moj.go.jp/tokyo/page000001_00891.html',
  'SRC-460':
    'https://www.japaneselawtranslation.go.jp/ja/laws/download/4713/14/s25Aa001470504je16.0_r4A102.pdf',
  'SRC-461': 'https://www.moj.go.jp/isa/immigration/procedures/16-5.html',
  'SRC-462': 'https://laws.e-gov.go.jp/law/327CO0000000074',
  'SRC-410': 'https://www.gesetze-im-internet.de/aufenthv/BJNR294510004.html',
  'SRC-411': 'https://www.gesetze-im-internet.de/einbtestv/BJNR164900008.html',
  'SRC-412': 'https://www.gesetze-im-internet.de/intv/BJNR337000004.html',
  'SRC-413': 'https://www.gesetze-im-internet.de/bmg/BJNR108410013.html',
  'SRC-414': 'https://service.berlin.de/dienstleistung/318998/',
  'SRC-415': 'https://service.berlin.de/dienstleistung/354205/',
  'SRC-416': 'https://service.berlin.de/dienstleistung/352770/',
  'SRC-417': 'https://service.berlin.de/dienstleistung/326564/',
  'SRC-418': 'https://service.berlin.de/dienstleistung/324863/',
  'SRC-419': 'https://service.berlin.de/dienstleistung/121864/',
  'SRC-420':
    'https://www.bundesanzeiger.de/pub/publication/REViP4bN6jVdpGxPaiQ/content/REViP4bN6jVdpGxPaiQ/BAnz%20AT%2018.12.2025%20B3.pdf?inline=',
  'SRC-421':
    'https://www.make-it-in-germany.com/de/ankommen-bleiben/dauerhaft-in-deutschland/niederlassungserlaubnis',
  'SRC-422':
    'https://www.gesetze-im-internet.de/freiz_gg_eu_2004/BJNR198600004.html',
  'SRC-423': 'https://www.gesetze-im-internet.de/sgb_6/__35.html',
  'SRC-424': 'https://www.gesetze-im-internet.de/bzrg/__46.html',
  'SRC-425':
    'https://www.gesetze-im-internet.de/svbezgrv_2026/BJNR1160A0025.html',
  'SRC-426':
    'https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Leistungen-und-Bedarfe-in-der-Grundsicherung-fuer-Arbeitsuchende/leistungen-und-bedarfe-in-der-grundsicherung-fuer-arbeitsuchende-art.html',
  'SRC-427': 'https://service.berlin.de/dienstleistung/327012/',
  'SRC-428': 'https://service.berlin.de/dienstleistung/326554/',
  'SRC-429': 'https://service.berlin.de/dienstleistung/324281/',
  'SRC-430': 'https://service.berlin.de/dienstleistung/326558/',
  'SRC-431': 'https://service.berlin.de/dienstleistung/326556/',
  'SRC-432':
    'https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Lehrkraefte/konzeption-fuer-die-zusatzqualifizierung-von-lehrkraeften-neu-pdf.pdf?__blob=publicationFile&v=6',
  'SRC-433': 'https://www.gesetze-im-internet.de/pauswgebv/__1.html',
  'SRC-434':
    'https://www.bgbl.de/xaver/bgbl/start.xav?start=%2F%2F%2A%5B%40attr_id%3D%27I_2017_47_inhaltsverz%27%5D',
  'SRC-435': 'https://www.bverwg.de/160811U1C12.10.0',
  'SRC-436': 'https://www.gesetze-im-internet.de/sgb_6/__159.html',
  'SRC-437':
    'https://publications.europa.eu/resource/cellar/9d5fe9f4-69bd-11f1-ae88-01aa75ed71a1.0005.02/DOC_1',
  'SRC-438':
    'https://www.recht.bund.de/bgbl/1/2026/111/regelungstext.pdf?__blob=publicationFile',
  'SRC-439':
    'https://www.recht.bund.de/bgbl/1/2023/217/regelungstext.pdf?__blob=publicationFile',
  'SRC-200':
    'https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text',
  'SRC-201':
    'https://www.legislation.gov.au/F2019L01400/2019-10-31/2019-10-31/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-202':
    'https://www.legislation.gov.au/F2022L00231/2022-03-02/2022-03-02/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-203':
    'https://www.legislation.gov.au/F2019L01404/2024-12-07/2024-12-07/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-204':
    'https://www.legislation.gov.au/F2018L01092/2024-12-07/2024-12-07/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-205':
    'https://www.legislation.gov.au/F2025L00904/2025-08-06/2025-08-06/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-206':
    'https://www.legislation.gov.au/F2025L00905/2025-08-06/2025-08-06/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-207':
    'https://www.legislation.gov.au/F2019L00278/2026-03-28/2026-03-28/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-208':
    'https://www.legislation.gov.au/F2024L01618/2026-03-28/2026-03-28/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-209':
    'https://www.legislation.gov.au/F2016L01916/2026-07-01/2026-07-01/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-210':
    'https://www.legislation.gov.au/F2018L00284/2026-07-01/2026-07-01/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-211':
    'https://www.legislation.gov.au/C1958A00062/2026-10-08/2026-10-08/text/original/epub/OEBPS/document_2/document_2.html',
  'SRC-212':
    'https://www.legislation.gov.au/F2009L02356/2026-11-01/2026-11-01/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-213':
    'https://www.legislation.gov.au/C2004A00101/2026-11-04/2026-11-04/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-214':
    'https://immi.homeaffairs.gov.au/visas/employing-and-sponsoring-someone/sponsoring-workers/nominating-a-position/salary-requirements',
  'SRC-215':
    'https://immi.homeaffairs.gov.au/citizenship/test-and-interview/learn-about-citizenship-interview-and-test',
  'SRC-216':
    'https://immi.homeaffairs.gov.au/entering-and-leaving-australia/new-zealand-citizens/pathway-to-permanent-resident-and-citizenship',
  'SRC-217': 'https://immi.homeaffairs.gov.au/form-listing/forms/1298i.pdf',
  'SRC-218':
    'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/protecting-health-care-and-community-services',
  'SRC-219':
    'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/health/health-waiver',
  'SRC-220':
    'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/character',
  'SRC-221':
    'https://immi.homeaffairs.gov.au/visas/getting-a-visa/fees-and-charges/current-visa-pricing',
  'SRC-225':
    'https://immi.homeaffairs.gov.au/visas/working-in-australia/skills-assessment',
  'SRC-226':
    'https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language/competent-english',
  'SRC-229':
    'https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail',
  'SRC-320': 'https://www.boe.es/buscar/act.php?id=BOE-A-2000-544',
  'SRC-321': 'https://www.boe.es/eli/es/rd/2015/11/06/1004/con',
  'SRC-322': 'https://www.boe.es/eli/es/o/2016/09/30/jus1625/con',
  'SRC-323':
    'https://www.mjusticia.gob.es/es/ciudadania/nacionalidad/informacion-nacionalidad',
  'SRC-324':
    'https://www.inclusion.gob.es/web/migraciones/w/50.-autorizacion-de-residencia-de-larga-duracion-ue',
  'SRC-325': 'https://www.boe.es/buscar/act.php?id=BOE-A-2025-12056',
  'SRC-326': 'https://www.boe.es/buscar/act.php?id=BOE-A-2022-22128',
  'SRC-327': 'https://www.boe.es/buscar/act.php?id=BOE-A-2007-4184',
  'SRC-328':
    'https://www.inclusion.gob.es/web/migraciones/w/63.-tarjeta-de-residencia-permanente-de-familiar-de-ciudadano-de-la-union-europea',
  'SRC-329': 'https://www.boe.es/eli/es/o/2012/07/09/pre1490',
  'SRC-330': 'https://www.boe.es/doue/2004/229/L00035-00048.pdf',
  'SRC-331':
    'https://eur-lex.europa.eu/legal-content/ES/TXT/HTML/?uri=CELEX:02003L0109-20110520',
  'SRC-332': 'https://www.boe.es/buscar/act.php?id=BOE-A-2013-10074',
  'SRC-333':
    'https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-1',
  'SRC-334': 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-7851',
  'SRC-335':
    'https://bruselas.cervantes.es/es/examenes_espanol/ccse/ccse.htm?cadena_busqueda=2026',
  'SRC-336':
    'https://examenes.cervantes.es/sites/default/files/ic-tabla-precios-dele-2026.pdf',
  'SRC-337': 'https://www.boe.es/buscar/act.php?id=BOE-A-2021-21007',
  'SRC-338': 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2024-24099',
  'SRC-339':
    'https://www.poderjudicial.es/cgpj/es/Poder-Judicial/Audiencia-Nacional/Jurisprudencia/Actualidad-Jurisprudencial/ci.AN-C-A--Estima-el-recurso-contra-resolucion-de-la-DGRN---que-acuerda-conceder-la-nacionalidad-espanola-por-residencia--Anula-la-misma-por-su-disconformidad-a-Derecho--La-permanencia-en-Espana-amparada-en-la-tarjeta-de-estudiante-o-en-autorizacion-de-estancia-para-cursar-estudios-no-puede-considerarse-que-reuna-las-notas-exigidas-de-residencia-legal--continuada-e-inmediatamente-anterior-a-la-peticion-previsto-en-el-art--22-3-del-CC-para-la-adquisicion-de-la-nacionalidad-.formato3',
  'SRC-340': 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-3815',
  'SRC-341': 'https://www.boe.es/buscar/act.php?id=BOE-A-2006-7899',
  'SRC-342': 'https://www.boe.es/buscar/doc.php?id=BOE-A-2024-18114',
  'SRC-343': 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-12628',
  'SRC-344':
    'https://www.seg-social.es/wps/portal/wss/internet/Trabajadores/PrestacionesPensionesTrabajadores/10963/28393/28396/28472?changeLanguage=es',
  'SRC-345':
    'https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue',
  'SRC-346': 'https://www.boe.es/buscar/doc.php?id=BOE-A-2022-4916',
  'SRC-347': 'https://www.boe.es/buscar/act.php?id=BOE-A-2011-8222',
  'SRC-348':
    'https://curia.europa.eu/jcms/upload/docs/application/pdf/2022-01/cp220010es.pdf',
  'SRC-349': 'https://www.boe.es/buscar/act.php?id=BOE-A-2004-12010',
  'SRC-541':
    'https://inclusion.gob.es/documents/d/migraciones/instrucciones_transicion_desde_la_proteccion_temporal.pdf',
  'SRC-542': 'https://www.boe.es/buscar/doc.php?id=DOUE-L-2022-80366',
  'SRC-543': 'https://www.boe.es/doue/2001/212/L00012-00023.pdf',
  'SRC-840': 'https://www.boe.es/boe/dias/2026/11/19/pdfs/BOE-A-2026-24189.pdf',
  'SRC-841': 'https://www.boe.es/boe/dias/2026/12/16/pdfs/BOE-A-2026-26373.pdf',
  'SRC-842': 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11724#dtseptima',
  'SRC-843':
    'https://tienda.cervantes.org/?tab=centro&center=Sede%20central%20del%20Instituto%20Cervantes%20en%20Madrid&path=examenes%2Ccandidato%2CdiplomasDele',
  'SRC-869': 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-27038',
  'SRC-260': 'https://laws-lois.justice.gc.ca/eng/XML/C-29.xml',
  'SRC-261': 'https://laws-lois.justice.gc.ca/eng/XML/I-2.5.xml',
  'SRC-262':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who.html',
  'SRC-263':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#language',
  'SRC-264': 'https://ircc.canada.ca/english/information/fees/fees.asp',
  'SRC-265':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/permanent-residents/status.html',
  'SRC-266':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/admissibility-enforcement/inadmissibility/reasons.html',
  'SRC-267':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-workers.html',
  'SRC-268':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/proof-funds.html',
  'SRC-269':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system.html',
  'SRC-270':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/eligibility.html',
  'SRC-271':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees.html',
  'SRC-272': 'https://www.ontario.ca/laws/regulation/170422',
  'SRC-273':
    'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements',
  'SRC-274':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/eligibility.html',
  'SRC-275':
    'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner',
  'SRC-276':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations/category-based-selection.html',
  'SRC-277': 'https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1110024101',
  'SRC-278':
    'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2026F/88289.pdf',
  'SRC-279':
    'https://www.ontario.ca/page/oinp-employer-guide?redirect_id=page%2Fontario-immigrant-nominee-program-oinp-employer-guide&redirect_year=2026?redirect_id=page%2Foinp-employer-job-offer-streams-employer-guide&redirect_year=2026',
  'SRC-280':
    'https://www.govinfo.gov/content/pkg/FR-2025-12-19/pdf/2025-23570.pdf',
  'SRC-281':
    'https://www.govinfo.gov/content/pkg/FR-2025-06-10/pdf/2025-10669.pdf',
  'SRC-380': 'https://www.irishstatutebook.ie/eli/2011/si/569/made/en/print',
  'SRC-381':
    'https://www.irishimmigration.ie/how-to-become-a-citizen/become-an-irish-citizen-by-naturalisation/proofs-of-identity-and-residence/',
  'SRC-382':
    'https://www.irishimmigration.ie/how-to-become-a-citizen/become-an-irish-citizen-by-naturalisation/citizenship-applicants-guide-to-an-garda-siochana-national-vetting-bureau-e-vetting/',
  'SRC-383': 'https://revisedacts.lawreform.ie/eli/2004/act/1/revised/en/html',
  'SRC-384':
    'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/renewing-your-registration-permission-if-you-live-in-the-republic-of-ireland/',
  'SRC-385':
    'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/policy-document-archive/',
  'SRC-386':
    'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/financial-thresholds/',
  'SRC-387':
    'https://www.irishimmigration.ie/wp-content/uploads/2026/06/Family-Reunification-Policy-12-June-2026.pdf',
  'SRC-388':
    'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/spouse-civil-partner-of-irish-national-scheme/',
  'SRC-389':
    'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-eea-or-swiss-national/eu-treaty-rights/',
  'SRC-390': 'https://www.irishstatutebook.ie/eli/2015/si/548/made/en/print',
  'SRC-391':
    'https://www.irishimmigration.ie/wp-content/uploads/2026/09/Explanatory-leaflet-for-Form-EUTR3-updated-August-2026.pdf',
  'SRC-392': 'https://www.irishstatutebook.ie/eli/2020/si/728/made/en/print',
  'SRC-393': 'https://www.irishstatutebook.ie/eli/2024/act/17/enacted/en/print',
  'SRC-394':
    'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/critical-skills-employment-permit/',
  'SRC-395':
    'https://home-affairs.ec.europa.eu/system/files/2022-06/20221_directive_2003109ec_duration_of_absence_and_loss_of_the_long-term_resident_status%20%281%29.pdf',
  'SRC-397':
    'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/',
  'SRC-398':
    'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/long-term-residency/',
  'SRC-399':
    'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/immigration-guidelines-for-victims-of-domestic-abuse/',
  'SRC-400':
    'https://www.irishimmigration.ie/apply-for-irish-citizenship-by-irish-descent-or-irish-associations/',
  'SRC-401': 'https://www.irishstatutebook.ie/eli/1985/act/2/enacted/en/print',
  'SRC-402': 'https://revisedacts.lawreform.ie/eli/1966/act/21/revised/en/html',
  'SRC-404':
    'https://enterprise.gov.ie/en/publications/publication-files/employment-permits-minimum-annual-remuneration-outcome-of-the-roadmap-review-2025.pdf',
  'SRC-405':
    'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/registration-requirements-for-minors/',
  'SRC-406':
    'https://www.ireland.ie/en/greatbritain/london/services/visas/latest-visa-updates/',
  'SRC-407': 'https://www.irishstatutebook.ie/eli/isbc/2024_17.html',
  'SRC-408':
    'https://www.irishstatutebook.ie/eli/2026/act/9/enacted/en/print.html',
  'SRC-409':
    'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/family-dependents/',
  'SRC-230': 'https://opmanual.immigration.govt.nz/#/showid/43640',
  'SRC-231':
    'https://www.dia.govt.nz/diawebsite.nsf/Files/Citizenship-2026/$file/Citizenship-Guidance-Document-October-2026.pdf',
  'SRC-232':
    'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/',
  'SRC-233':
    'https://www.regulation.govt.nz/assets/RIS-Documents/cris2-mbie-ifalr-jun24-v2.pdf',
  'SRC-234':
    'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/citizenship-fees/',
  'SRC-235': 'https://opmanual.immigration.govt.nz/#/showid/77806',
  'SRC-236': 'https://opmanual.immigration.govt.nz/#/showid/77811',
  'SRC-237': 'https://opmanual.immigration.govt.nz/#/showid/77204',
  'SRC-238': 'https://opmanual.immigration.govt.nz/#/showid/78790',
  'SRC-239': 'https://opmanual.immigration.govt.nz/#/showid/46506',
  'SRC-240': 'https://opmanual.immigration.govt.nz/#/showid/35057',
  'SRC-241': 'https://opmanual.immigration.govt.nz/#/showid/77808',
  'SRC-242': 'https://opmanual.immigration.govt.nz/#/showid/46503',
  'SRC-243': 'https://opmanual.immigration.govt.nz/#/showid/73244',
  'SRC-244': 'https://opmanual.immigration.govt.nz/#/showid/78330',
  'SRC-245': 'https://opmanual.immigration.govt.nz/#/showid/88421',
  'SRC-246': 'https://opmanual.immigration.govt.nz/#/showid/42677',
  'SRC-247':
    'https://www.ird.govt.nz/international-tax/individuals/tax-residency-status-for-individuals',
  'SRC-248':
    'https://www.regulation.govt.nz/assets/RIS-Documents/Supplementary-Analysis-Report-Enabling-investor-visa-holders-to-purchase-or-build-a-home-in-New-Zealand.pdf',
  'SRC-249':
    'https://www.immigration.govt.nz/assets/inz/documents/forms-and-guides/Fees-Guide-INZ-1028.pdf',
  'SRC-250':
    'https://www.linz.govt.nz/sites/default/files/doc/guidance-investor-visa-holders-long-form-march2026-v3.pdf',
  'SRC-251': 'https://opmanual.immigration.govt.nz/#/showid/88409',
  'SRC-252': 'https://opmanual.immigration.govt.nz/#/showid/91965',
  'SRC-821':
    'https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-38.pdf',
  'SRC-822':
    'https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-41.pdf',
  'SRC-823':
    'https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-40.pdf',
  'SRC-824':
    'https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2026-17.pdf',
  'SRC-825':
    'https://www.immigration.govt.nz/assets/inz/documents/amendment-circulars/Amendment-Circular-2025-35.pdf',
  'SRC-575': 'https://www.immigration.govt.nz/visas/australian-resident-visa/',
  'SRC-350':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2007/20070100135.pdf',
  'SRC-351':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2014/20140100024.pdf',
  'SRC-352':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2014/20140202962.pdf',
  'SRC-353':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210201652.pdf',
  'SRC-354':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210203967.pdf',
  'SRC-355':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2021/20210205125.pdf',
  'SRC-356':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201807.pdf',
  'SRC-357':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201974.pdf',
  'SRC-358':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240202626.pdf',
  'SRC-359':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240205223.pdf',
  'SRC-360':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260202319.pdf',
  'SRC-361':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201476.pdf',
  'SRC-362':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2025/20250100152.pdf',
  'SRC-363':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2026/20260201759.pdf',
  'SRC-364':
    'https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal/eu-blue-card/eu-blue-card-greece_en',
  'SRC-365':
    'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%94%CE%B9%CE%BF%CF%81%CE%B3%CE%AC%CE%BD%CF%89%CF%83%CE%B7_%CE%B5%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CF%89%CE%BD_%CE%B5%CE%BB%CE%BB%CE%B7%CE%BD%CE%BF%CE%BC%CE%AC%CE%B8%CE%B5%CE%B9%CE%B1%CF%82_%CE%B3%CE%B9%CE%B1_%CF%80%CE%BF%CE%BB%CE%AF%CF%84%CE%B5%CF%82_%CF%84%CF%81%CE%AF%CF%84%CF%89%CE%BD_%CF%87%CF%89%CF%81%CF%8E%CE%BD,_%CF%80%CF%81%CE%BF%CE%BA%CE%B5%CE%B9%CE%BC%CE%AD%CE%BD%CE%BF%CF%85_%CE%BD%CE%B1_%CF%85%CF%80%CE%B1%CF%87%CE%B8%CE%BF%CF%8D%CE%BD_%CF%83%CF%84%CE%BF_%CE%BA%CE%B1%CE%B8%CE%B5%CF%83%CF%84%CF%8E%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%80%CE%AF_%CE%BC%CE%B1%CE%BA%CF%81%CF%8C%CE%BD_%CE%B4%CE%B9%CE%B1%CE%BC%CE%AD%CE%BD%CE%BF%CE%BD%CF%84%CE%BF%CF%82',
  'SRC-366':
    'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CF%85%CF%88%CE%B7%CE%BB%CE%AE%CF%82_%CE%B5%CE%B9%CE%B4%CE%AF%CE%BA%CE%B5%CF%85%CF%83%CE%B7%CF%82_(%C2%AB%CE%95.1%C2%BB)_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%B1%CE%B9%CF%84%CE%AE%CE%BC%CE%B1%CF%84%CE%BF%CF%82_%CF%84%CE%BF%CF%85_%CE%B5%CF%81%CE%B3%CE%BF%CE%B4%CF%8C%CF%84%CE%B7_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7',
  'SRC-367':
    'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%86%CE%B4%CE%B5%CE%B9%CE%B1_%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82_%CE%BA%CE%B1%CF%84%CF%8C%CF%80%CE%B9%CE%BD_%CE%AD%CE%B3%CE%BA%CF%81%CE%B9%CF%83%CE%B7%CF%82_%CE%BC%CE%B5%CF%84%CE%AC%CE%BA%CE%BB%CE%B7%CF%83%CE%B7%CF%82_%CE%B3%CE%B9%CE%B1_%CE%B5%CE%BE%CE%B1%CF%81%CF%84%CE%B7%CE%BC%CE%AD%CE%BD%CE%B7_%CE%B5%CF%81%CE%B3%CE%B1%CF%83%CE%AF%CE%B1_%E2%80%93_%CE%91%CF%81%CF%87%CE%B9%CE%BA%CE%AE_%CF%87%CE%BF%CF%81%CE%AE%CE%B3%CE%B7%CF%83%CE%B7_(%C2%AB%CE%95.4%C2%BB)',
  'SRC-368':
    'https://mitos.gov.gr/index.php/ΔΔ:Μόνιμη_άδεια_διαμονής_επενδυτή_(αλλαγή_χρήσης)_–_Αρχική_χορήγηση',
  'SRC-369':
    'https://mitos.gov.gr/index.php/%CE%94%CE%94:%CE%95%CE%BE%CE%B5%CF%84%CE%AC%CF%83%CE%B5%CE%B9%CF%82_%CE%B1%CF%80%CF%8C%CE%BA%CF%84%CE%B7%CF%83%CE%B7%CF%82_%CE%A0%CE%B9%CF%83%CF%84%CE%BF%CF%80%CE%BF%CE%B9%CE%B7%CF%84%CE%B9%CE%BA%CE%BF%CF%8D_%CE%95%CF%80%CE%AC%CF%81%CE%BA%CE%B5%CE%B9%CE%B1%CF%82_%CE%93%CE%BD%CF%8E%CF%83%CE%B5%CF%89%CE%BD_%CE%B3%CE%B9%CE%B1_%CE%A0%CE%BF%CE%BB%CE%B9%CF%84%CE%BF%CE%B3%CF%81%CE%AC%CF%86%CE%B7%CF%83%CE%B7',
  'SRC-370':
    'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100207.pdf',
  'SRC-371':
    'https://migration.gov.gr/wp-content/uploads/2024/10/9%CE%95%CE%B3%CE%BA%CF%8D%CE%BA%CE%BB%CE%B9%CE%BF%CF%82-Golden-24.9.2024-FINAL.pdf',
  'SRC-372':
    'https://www.ypes.gr/wp-content/uploads/2026/09/eggr52779-20260924.pdf',
  'SRC-373':
    'https://www.hellenicparliament.gr/UserFiles/67715b2c-ec81-4f0c-ad6a-476a34d732bd/12574231.pdf',
  'SRC-374':
    'https://mitos.gov.gr/index.php/ΔΔ:Άδεια_διαμονής_κατόπιν_έγκρισης_μετάκλησης_για_εξαρτημένη_εργασία_–_Ανανέωση_(«Ε.4»)',
  'SRC-375': 'https://api.et.gr/apiFEK/2/2025/6014/pdf',
  'SRC-376':
    'https://en.mitos.gov.gr/index.php/%CE%94%CE%94%3AResidence_permit_for_family_members_of_a_highly_qualified_residence_permit_holder_%28%E2%80%98E.1%E2%80%99%29_%E2%80%93_Initial_granting',
  'SRC-377':
    'https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ:C_202301392',
  'SRC-378': 'https://api.et.gr/apiFEK/1/2021/81/pdf',
  'SRC-379': 'https://api.et.gr/apiFEK/1/1983/25/pdf',
  'SRC-290': 'https://uscode.house.gov/us/usc/t8/s1445/',
  'SRC-291': 'https://uscode.house.gov/us/usc/t8/s1423/',
  'SRC-292': 'https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2',
  'SRC-293': 'https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-2',
  'SRC-294': 'https://uscode.house.gov/us/usc/t8/s1424/',
  'SRC-295': 'https://www.sss.gov/required-to-register/',
  'SRC-296': 'https://uscode.house.gov/us/usc/t8/s1448/',
  'SRC-297':
    'https://www.uscis.gov/sites/default/files/document/forms/i-751instr.pdf',
  'SRC-298': 'https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-7',
  'SRC-299': 'https://uscode.house.gov/us/usc/t8/s1304/',
  'SRC-300':
    'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=223',
  'SRC-301': 'https://uscode.house.gov/us/usc/t8/s1227/',
  'SRC-302': 'https://uscode.house.gov/us/usc/t8/s1151/',
  'SRC-303': 'https://uscode.house.gov/us/usc/t8/s1183a/',
  'SRC-304':
    'https://www.federalregister.gov/documents/full_text/text/2026/01/15/2026-00755.txt',
  'SRC-305':
    'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-20.xml?part=656',
  'SRC-306': 'https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-2',
  'SRC-307': 'https://www.uscis.gov/policy-manual/volume-6-part-g-chapter-2',
  'SRC-308':
    'https://www.federalregister.gov/documents/full_text/html/2025/09/24/2025-18602.html',
  'SRC-309': 'https://uscode.house.gov/us/usc/t8/s1255/',
  'SRC-310':
    'https://www.uscis.gov/sites/default/files/document/memos/PM-602-0199-AdjustmentOfStatusAndDiscretion-20260521.pdf',
  'SRC-311': 'https://uscode.house.gov/us/usc/t8/s1182/',
  'SRC-312':
    'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-42.xml?part=34',
  'SRC-313':
    'https://www.federalregister.gov/documents/full_text/html/2026/07/20/2026-14539.html',
  'SRC-314': 'https://uscode.house.gov/us/usc/t8/s1159/',
  'SRC-315': 'https://uscode.house.gov/us/usc/t8/s1439/',
  'SRC-316':
    'https://www.uscis.gov/sites/default/files/document/forms/g-1055.pdf',
  'SRC-317':
    'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=22.1',
  'SRC-318':
    'https://www.federalregister.gov/documents/full_text/text/2026/09/30/2026-20016.txt',
  'SRC-319':
    'https://www.federalregister.gov/documents/full_text/html/2026/04/29/2026-08333.html',
  'SRC-835':
    'https://www.govinfo.gov/content/pkg/FR-2026-12-14/pdf/2026-25288.pdf',
  'SRC-836':
    'https://www.govinfo.gov/content/pkg/FR-2026-12-15/pdf/2026-25588.pdf',
  'SRC-837':
    'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261209-ChangeOfAddress.pdf',
  'SRC-838':
    'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261120-SIJAdjustment.pdf',
  'SRC-839':
    'https://www.govinfo.gov/content/pkg/FR-2026-07-02/pdf/2026-13392.pdf',
  'SRC-865':
    'https://travel.state.gov/en/newsroom/visas/2026/immigrant-visa-processing-updates-for-nationalities-at-high-risk-of-public-benefits-usage.html',
  'SRC-866':
    'https://travel.state.gov/en/newsroom/visas/2026/adjudicating-immigrant-visa--iv--applicants-in-their-country-of-.html',
  'SRC-867':
    'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/iv-wait-times.html',
  'SRC-868':
    'https://www.govinfo.gov/content/pkg/FR-2026-12-28/pdf/2026-26241.pdf',
  'SRC-500':
    'https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-pendaftaran-negara-pertubuhan/akta/0.0_Perlembagaan-Persekutuan-Cetakan-Semula-2020-1.pdf',
  'SRC-501':
    'https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/2759695_BI/A1752%20Constitution%20(Amendment)%20Act%202025.pdf',
  'SRC-502': 'https://lom.agc.gov.my/federal-constitution.php?language=BI',
  'SRC-503':
    'https://lom.agc.gov.my/ilims/upload/portal/akta/LOM/EN/Act%20155.pdf',
  'SRC-504':
    'https://lom.agc.gov.my/ilims/upload/portal/akta/outputp/1725704/PUA56.pdf',
  'SRC-505':
    'https://drive.google.com/uc?export=download&id=1gAWRFlcz4HoZzOMDFaQHPftgx7rVjoSQ',
  'SRC-506':
    'https://www.imi.gov.my/wp-content/uploads/2026/11/GARIS-PANDUAN-REP.pdf',
  'SRC-507': 'https://www.imi.gov.my/index.php/en/main-services/permit/',
  'SRC-508':
    'https://www.imi.gov.my/index.php/en/main-services/pass/residence-pass/',
  'SRC-509':
    'https://www.imi.gov.my/index.php/en/main-services/pass/visitor-pass/social-visit-pass/long-term-social-visit-pass/',
  'SRC-510':
    'https://www.imi.gov.my/index.php/en/main-services/visa/security-bond-bank-guarantee-rates/',
  'SRC-511':
    'https://www.moha.gov.my/utama/images/akta-pekeliling-garispanduan/bhg-imigresen/borang/SENARAI_DOKUMEN_DIPERLUKAN_BAGI_PERMOHONAN_RAYUAN_PERMIT_MASUK.pdf',
  'SRC-512':
    'https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-19-of-the-federal-constitution-aged-21-years-or-above/',
  'SRC-513':
    'https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-151-of-the-federal-constitution-wife-of-a-citizen/',
  'SRC-514':
    'https://www.jpn.gov.my/en/services/citizenship/application-for-citizenship-status-under-article-152-of-the-federal-constitution-child-of-a-citizen-under-the-age-of-21/',
  'SRC-515': 'https://www.jpn.gov.my/en/faq/citizenship/',
  'SRC-516':
    'https://www.eaic.gov.my/phocadownloadpap/KENYATAAN%20MEDIA%20EAIC%20100726.pdf',
  'SRC-517':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Kelayakan-Baharu-Penyertaan-Program-MM2H.pdf',
  'SRC-518':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Syarat-%E2%80%93-Syarat-Khas-Peserta-Program-MM2H-Di-Bawah-Zon-Ekonomi-Khas-Zon-Kewangan-Khas.pdf',
  'SRC-519':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Senarai-Semak-Permohonan-MM2H.pdf',
  'SRC-520':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Guide-Malaysia-My-Second-Home.pdf',
  'SRC-521':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Insights-on-The-Categories.pdf',
  'SRC-522':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Program-MM2H.pdf',
  'SRC-523':
    'https://www.motac.gov.my/wp-content/uploads/2025/12/Pengumuman-Terkini-Sistem-MM2H.pdf',
  'SRC-524': 'https://www.mm2h.gov.my/category/overview',
  'SRC-525':
    'https://www.talentcorp.com.my/our-initiatives/for-professionals/rpt/',
  'SRC-526':
    'https://www.talentcorp.com.my/our-initiatives/for-professionals/rep/',
  'SRC-527':
    'https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy.pdf',
  'SRC-528':
    'https://mdec.my/api/media/file/DE-Rantau_Pass_FAQ_Version-11_%2029102026.pdf',
  'SRC-540':
    'https://esd.imi.gov.my/portal/pdf/Revised_Expatriate_Salary_Policy_FAQ.pdf',
  'SRC-851': 'https://esd.imi.gov.my/portal/pdf/Succession%20Plan%20FAQ.pdf',
  'SRC-852':
    'https://esd.imi.gov.my/portal/latest-news/announcement/rejected-application-refund-2027/',
  'SRC-855':
    'https://www.mdec.my/api/media/file/FAQ%20Booklet%20-%20Version%201.0%202026.pdf',
  'SRC-545':
    'https://files.diariodarepublica.pt/1s/2026/08/15800/0004000046.pdf',
  'SRC-546':
    'https://files.diariodarepublica.pt/1s/2025/06/12301/0000700008.pdf',
  'SRC-550':
    'https://diavgeia.gov.gr/doc/%CE%A8%CE%A3%CE%99746%CE%9C%CE%94%CE%A8%CE%9F-%CE%94%CE%A7%CE%9C',
  'SRC-665':
    'https://diavgeia.gov.gr/doc/%CE%A1%CE%A11%CE%9946%CE%9C%CE%94%CE%A8%CE%9F-%CE%93%CE%A3%CE%98',
  'SRC-666':
    'https://migration.gov.gr/wp-content/uploads/2025/03/2024.10.25_%CE%91%CE%9B%CE%9B%CE%91%CE%93%CE%95%CE%A3-%CE%93%CE%93_%CE%95%CE%B9%CE%B4%CE%B9%CE%BA%CF%8C%CF%84%CE%B5%CF%81%CE%B1-%CE%98%CE%AD%CE%BC%CE%B1%CF%84%CE%B1-%CE%95%CF%80%CE%B5%CE%BD%CE%B4%CF%85%CF%84%CE%B9%CE%BA%CF%8E%CE%BD-%CE%91%CE%B4%CE%B5%CE%B9%CF%8E%CE%BD-%CE%94%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%AE%CF%82.pdf',
  'SRC-667':
    'https://migration.gov.gr/wp-content/uploads/2025/03/%CE%88%CE%B3%CE%B3%CF%81%CE%B1%CF%86%CE%BF_%CF%85%CF%80%CE%B1%CE%B3%CF%89%CE%B3%CE%AE-%CF%83%CF%84%CE%BF%CE%BD-%CE%9A%CF%8E%CE%B4%CE%B9%CE%BA%CE%B1-%CE%B4%CE%B9%CE%BA%CE%B1%CE%B9%CE%BF%CF%8D%CF%87%CF%89%CE%BD-%CE%B4%CE%B9%CE%B5%CE%B8%CE%BD%CE%BF%CF%8D%CF%82-%CF%80%CF%81%CE%BF%CF%83%CF%84%CE%B1%CF%83%CE%AF%CE%B1%CF%82_FINAL-1.pdf',
  'SRC-668':
    'https://migration.gov.gr/wp-content/uploads/2024/10/6%CE%95%CE%B3%CE%BA%CF%8D%CE%BB%CE%B9%CE%BF%CF%82-3JUN2024-%CE%BD_5038_2023-%CE%B7-1%CE%B7-%CE%BC%CE%B5%CE%B3%CE%B1%CE%BB%CE%B7-%CE%9D%CF%8C%CE%BC%CE%BF%CF%85.pdf',
  'SRC-669':
    'https://migration.gov.gr/wp-content/uploads/2025/03/DEC2024_%CE%94%CE%B9%CE%B5%CF%85%CE%BA%CF%81%CE%B9%CE%BD%CE%B9%CF%83%CF%84%CE%B9%CE%BA%CF%8C-%CE%AD%CE%B3%CE%B3%CF%81%CE%B1%CF%86%CE%BF-%CF%83%CF%87%CE%B5%CF%84%CE%B9%CE%BA%CE%AC-%CE%BC%CF%8C%CE%BD%CE%B9%CE%BC%CE%B7-%CE%B1%CE%B4%CE%B5%CE%B9%CE%B1-%CE%B4%CE%B9%CE%B1%CE%BC%CE%BF%CE%BD%CE%B7%CF%82-%CE%B5%CF%80%CE%B5%CE%BD%CE%B4%CF%85%CF%84%CE%AE_FINAL4.pdf',
  'SRC-670':
    'https://migration.gov.gr/en/anastoli-ekdosis-i-ananeosis-adeion-diamonis-ependytikoy-skopoy-gia-polites-tis-rosikis-omospondias-mechri-neoteras/',
  'SRC-671': 'https://api.et.gr/apiFEK/2/2024/2724/pdf',
  'SRC-672':
    'https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/21320240621060.htm',
  'SRC-673': 'https://www.moj.go.jp/isa/content/001356541.pdf#page=3',
  'SRC-676': 'https://opmanual.immigration.govt.nz/#/showid/30505',
  'SRC-677': 'https://opmanual.immigration.govt.nz/#/showid/30498',
  'SRC-678': 'https://opmanual.immigration.govt.nz/#/showid/30996',
  'SRC-679': 'https://opmanual.immigration.govt.nz/#/showid/45649',
  'SRC-688':
    'https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf',
  'SRC-689':
    'https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf',
  'SRC-690':
    'https://files.diariodarepublica.pt/1s/2014/05/08500/0260602637.pdf',
  'SRC-691':
    'https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf',
  'SRC-555': 'https://www.moj.go.jp/isa/03_00163.html',
  'SRC-556':
    'https://laws.e-gov.go.jp/api/2/law_data/356M50000010054_20270401_507M60000010045?response_format=xml&law_full_text_format=xml',
  'SRC-849':
    'https://laws.e-gov.go.jp/law/356M50000010054/20270319_507M60000010043',
  'SRC-850':
    'https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000298339',
  'SRC-560': 'https://www.legislation.gov.au/F2026L01503/asmade/text',
  'SRC-565':
    'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-colm-brophy-launches-new-immigration-permission-scheme-for-people-with-temporary-protection-status/',
  'SRC-566':
    'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/collections/a-new-permission-en/',
  'SRC-567':
    'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-17-december-2021/',
  'SRC-568':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-09-21/writtens/mul@/dbsect_423.xml',
  'SRC-569':
    'https://www.irishimmigration.ie/wp-content/uploads/2023/10/FORM8-CTZ3-Version-7.2-Oct2023.pdf',
  'SRC-570':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/non-economic-classes/family-class-spouse/pilot-exempt-r117-r125.html',
  'SRC-571': 'https://www.ontario.ca/laws/regulation/170422',
  'SRC-590':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-01/writtens/mul@/dbsect_322.xml',
  'SRC-826':
    'https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/initiated/b12226d.pdf',
  'SRC-827':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-16/debate/mul@/main.xml',
  'SRC-828':
    'https://data.oireachtas.ie/ie/oireachtas/bill/2026/105/eng/ver_a/b105a26d.pdf',
  'SRC-829':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/writtens/mul@/dbsect_296.xml',
  'SRC-600':
    'https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-601':
    'https://www.legislation.gov.au/F2026L01609/asmade/2026-11-27/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-630': 'https://www.moj.go.jp/isa/content/001416944.pdf',
  'SRC-631': 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa_00003.html',
  'SRC-650': 'https://fam.state.gov/FAM/09FAM/09FAM030213.html',
  'SRC-651':
    'https://www.govinfo.gov/content/pkg/FR-2024-12-09/pdf/2024-28718.pdf',
  'SRC-652': 'https://fam.state.gov/FAM/09FAM/09FAM050411.html',
  'SRC-653':
    'https://www.govinfo.gov/content/pkg/STATUTE-75/pdf/STATUTE-75-Pg527.pdf',
  'SRC-654':
    'https://www.govinfo.gov/content/pkg/FR-2006-06-15/pdf/E6-8165.pdf',
  'SRC-655':
    'https://www.landtag.sachsen-anhalt.de/fileadmin/files/plenum/wp8/058stzg.pdf',
  'SRC-656':
    'https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf',
  'SRC-657':
    'https://lv.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/Landesvertretung/LV/Bundesrat_Erlaeuterungen_Ergebnisse/2024/Erlaeuterungen_der_Vertretung_des_Landes_Sachsen-Anhalt_beim_Bund_zum_1041._BR.pdf',
  'SRC-658':
    'https://serviceportal-neuss.de/suche/-/egov-bis-detail/dokument/1562161/download?_9_WAR_vrportlet_priv_r_p_action=bisview-dienstleistung-show',
  'SRC-659':
    'https://travel.state.gov/content/travel/en/us-visas/study/exchange/waiver-of-the-exchange-visitor/exchange-waiver-faqs.html',
  'SRC-660':
    'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/02_GPI_ch3_sect1_PSTQ.pdf',
  'SRC-661':
    'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/acces-information/demandes-acces/2025/29342.pdf',
  'SRC-662':
    'https://irb-cisr.gc.ca/en/legal-policy/legal-concepts/Documents/SpoPar07_e.pdf#page=5',
  'SRC-830':
    'https://cdn-contenu.quebec.ca/cdn-contenu/immigration/publications/fr/TAB_frais_2027.pdf',
  'SRC-831':
    'https://gazette.gc.ca/rp-pr/p1/2026/2026-06-13/html/order-decret-eng.html',
  'SRC-832':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/fees-report/2025-2026.html',
  'SRC-833':
    'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html',
  'SRC-834':
    'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/GPI_ch3_sect6_Regroupement_familial.pdf',
  'SRC-856':
    'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2026/NPI_2025-001_Indexation_Baremes_2026.pdf',
  'SRC-680':
    'https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_1/document_1.html',
  'SRC-681':
    'https://immi.homeaffairs.gov.au/visas/already-have-a-visa/check-visa-details-and-conditions/waivers-and-permissions/no-further-stay-waiver',
  'SRC-682': 'https://www.legislation.gov.au/F2018L01092/latest/details',
  'SRC-683': 'https://www.legislation.gov.au/F2016L01916/latest/details',
  'SRC-819':
    'https://www.homeaffairs.gov.au/news-subsite/Pages/2026-Dec/new-skilled-visa-points-test-what-you-need-to-know.aspx',
  'SRC-684':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2022-03-08/writtens/mul@/dbsect_422.xml',
  'SRC-685':
    'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/latest-updates/archived-employment-permits-notices.html',
  'SRC-686': 'https://emn.ie/wp-content/uploads/2022/07/ARM-2020-Ireland.pdf',
  'SRC-700':
    'https://www.legislation.gov.au/F2016L01779/asmade/2016-11-18/text/original/pdf',
  'SRC-705':
    'https://www.immigration.govt.nz/formshelp/request-personal-information-about-me',
  'SRC-706': 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q42',
  'SRC-724':
    'https://laws.e-gov.go.jp/law/402M50000010016/20160722_428M60000010040',
  'SRC-725':
    'https://laws.e-gov.go.jp/law/402M50000010016/20230801_505M60000010028',
  'SRC-741':
    'https://laws.e-gov.go.jp/law/402M50000010016/20240426_506M60000010033',
  'SRC-742':
    'https://laws.e-gov.go.jp/law/402M50000010016/20260401_508M60000010012',
  'SRC-760':
    'https://laws.e-gov.go.jp/law/402M50000010016/20270401_507M60000010045',
  'SRC-761':
    'https://laws.e-gov.go.jp/law/507CO0000000341/20270401_000000000000000',
  'SRC-730':
    'https://aima.gov.pt/media/pages/documents/22249a7763-1752595470/modelo-1.pdf',
  'SRC-731':
    'https://files.diariodarepublica.pt/2s/2025/09/167000000/0002100023.pdf',
  'SRC-732':
    'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-11-04/writtens/mul@/dbsect_114.xml',
  'SRC-795':
    'https://www.federalregister.gov/api/v1/documents.json?conditions%5Bterm%5D=%22Proclamation+10949%22&conditions%5Btype%5D%5B%5D=PRESDOCU&conditions%5Bpublication_date%5D%5Bgte%5D=2025-06-09&conditions%5Bpublication_date%5D%5Blte%5D=2025-12-31&per_page=100',
  'SRC-796':
    'https://www.govinfo.gov/content/pkg/STATUTE-84/pdf/STATUTE-84-Pg116.pdf',
  'SRC-797':
    'https://www.govinfo.gov/content/pkg/STATUTE-90/pdf/STATUTE-90-Pg2243.pdf',
  'SRC-798':
    'https://www.govinfo.gov/content/pkg/USCODE-2023-title22/html/USCODE-2023-title22-chap18-subchapV-sec1461.htm',
  'SRC-799':
    'https://www.govinfo.gov/content/pkg/STATUTE-108/pdf/STATUTE-108-Pg4305.pdf',
  'SRC-800':
    'https://www.govinfo.gov/content/pkg/PLAW-104publ208/pdf/PLAW-104publ208.pdf',
  'SRC-801':
    'https://www.govinfo.gov/content/pkg/PLAW-107publ296/pdf/PLAW-107publ296.pdf',
  'SRC-802':
    'https://www.govinfo.gov/content/pkg/FR-1972-04-11/pdf/FR-1972-04-11.pdf',
  'SRC-803':
    'https://www.govinfo.gov/content/pkg/FR-1987-11-05/pdf/FR-1987-11-05.pdf',
  'SRC-804':
    'https://www.govinfo.gov/content/pkg/FR-1991-07-02/pdf/FR-1991-07-02.pdf',
  'SRC-810':
    'https://www.congress.gov/101/statute/STATUTE-104/STATUTE-104-Pg4978.pdf',
  'SRC-820':
    'https://files.diariodarepublica.pt/1s/2026/12/24400/0008900123.pdf',
  'SRC-844':
    'https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/147',
  'SRC-845':
    'https://aima.gov.pt/pt/noticias/aima-reforca-transformacao-digital-com-novos-servicos-para-cidadaos-estrangeiros',
  'SRC-846': 'https://api.et.gr/apiFEK/2/2026/7460/pdf',
  'SRC-847': 'https://api.et.gr/apiFEK/1/2025/121/pdf',
  'SRC-848':
    'https://aima.gov.pt/media/pages/documents/15677172d6-1738878548/titulos-de-residencia.pdf',
  'SRC-853':
    'https://files.diariodarepublica.pt/1s/2020/03/05201/0000200013.pdf',
  'SRC-854':
    'https://www.dgsi.pt/jtca.nsf/170589492546a7fb802575c3004c6d7d/d1a422f46a90bcb380258d060050df39?OpenDocument',
  'SRC-857':
    'https://www.presidencia.pt/atualidade/toda-a-atualidade/2026/12/presidente-da-republica-promulga-lei-do-orcamento-do-estado-para-2027-e-requer-a-fiscalizacao-sucessiva-de-normas-ao-tribunal-constitucional/',
  'SRC-858':
    'https://aima.gov.pt/pt/noticias/aima-disponibiliza-novo-servico-exclusivamente-online-para-pedidos-de-certidao-de-contagem-do-tempo-de-residencia',
  'SRC-859': 'https://www.gov.pt/servicos/pedir-a-nacionalidade-portuguesa',
  'SRC-860':
    'https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?artigo_id=109A0019&nid=109&tabela=leis',
  'SRC-873':
    'https://files.diariodarepublica.pt/1s/2003/08/194a00/54595464.pdf',
  'SRC-874':
    'https://files.diariodarepublica.pt/1s/2026/03/05002/0000200002.pdf',
  'SRC-875':
    'https://files.diariodarepublica.pt/1s/2022/03/04201/0000200003.pdf',
  'SRC-876':
    'https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/protecao-temporaria/9-os-beneficiarios-de-protecao-temporaria-podem-transitar-para-outros-regimes-legais-nacionais',
  'SRC-877':
    'https://www.gov.pt/guias/ucrania-informacoes-e-apoios-disponiveis-em-portugal',
  'SRC-878': 'https://aima.gov.pt/pt/noticias/dskhf',
};

export { sourcePages } from './source-pages';
