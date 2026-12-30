// Official subpages transcribed from docs/SOURCES.md. A missing selector
// registers an address already selected explicitly on a SourceRef.
export const sourcePages: Record<
  string,
  readonly (readonly [locator: RegExp | undefined, url: string])[]
> = {
  'SRC-007': [
    [
      /\bAPP S(?:W|CU)/,
      'https://assets.publishing.service.gov.uk/media/69a9a1f58fd807b03bbe92e5/E03553349_-_HC_1691_-_Immigration_Rules_Changes__Web_Accessible_.pdf',
    ],
    [
      /^EM\b/,
      'https://assets.publishing.service.gov.uk/media/69a9a2b8ac93547152b9b1eb/E03553349_-__HC_1691__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf',
    ],
  ],
  'SRC-012': [
    [
      /^¶257$/,
      'https://assets.publishing.service.gov.uk/media/6821f334ced319d02c906103/restoring-control-over-the-immigration-system-web-optimised.pdf#page=71',
    ],
    [
      /^¶264$/,
      'https://assets.publishing.service.gov.uk/media/6821f334ced319d02c906103/restoring-control-over-the-immigration-system-web-optimised.pdf#page=72',
    ],
  ],
  'SRC-013': [
    [
      /^cover$/,
      'https://assets.publishing.service.gov.uk/media/691edda450b16caf978153d8/Command_Paper_final_-_reviewed7.pdf',
    ],
  ],
  'SRC-062': [
    [
      /^Sch 1/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text/original/epub/OEBPS/document_1/document_1.html',
    ],
    [
      /^\d{3}\./,
      'https://www.legislation.gov.au/F1996B03551/2026-11-03/2026-11-03/text/original/epub/OEBPS/document_2/document_2.html',
    ],
  ],
  'SRC-072': [
    [/\bRV2\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30505'],
    [/\bRV2\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46181'],
    [/\bRV1\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45649'],
    [/\bR5\.66(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44894'],
    [/\bRV1\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42631'],
    [/\bRV1\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45650'],
  ],
  'SRC-073': [
    [
      /Visa Pak 588/,
      'https://www.immigration.govt.nz/assets/inz/documents/visa-paks/visa-pak-588.pdf',
    ],
    [
      /Religious Worker Resident Visa/,
      'https://www.immigration.govt.nz/visas/religious-worker-resident-visa/',
    ],
    [
      /What are the presence requirements\?/,
      'https://www.dia.govt.nz/diawebsite.nsf/Files/OIA-releases/$file/OIA-2122-0423.pdf',
    ],
  ],
  'SRC-077': [
    [
      /Calculator FAQ/,
      'https://eservices.cic.gc.ca/rescalc/redir.do?redir=faq',
    ],
  ],
  'SRC-079': [
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1101/'],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1430/'],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1186a/'],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1186b/'],
    [undefined, 'https://uscode.house.gov/us/usc/t5/s6103/'],
  ],
  'SRC-080': [
    [
      /^8 CFR 211\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=211',
    ],
    [
      /^8 CFR 334\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=334',
    ],
    [
      /^8 CFR 216\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=216',
    ],
  ],
  'SRC-081': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-2',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-1-part-b-chapter-6',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-g-chapter-3',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-6',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-4',
    ],
  ],
  'SRC-082': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/n-400instr.pdf',
    ],
    [undefined, 'https://www.uscis.gov/i-829'],
    [undefined, 'https://www.uscis.gov/n-400'],
    [
      undefined,
      'https://www.uscis.gov/file-online/forms-available-to-file-online',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/fact-sheets/OP%26S_Family-BasedCPR_JointFiling.pdf',
    ],
  ],
  'SRC-083': [
    [
      /\bpp?\.?\s*\d+/,
      'https://www.boe.es/buscar/pdf/2024/BOE-A-2024-24099-consolidado.pdf',
    ],
  ],
  'SRC-084': [
    [
      /\bpp?\.?\s*\d+/,
      'https://www.boe.es/buscar/pdf/1889/BOE-A-1889-4763-consolidado.pdf',
    ],
  ],
  'SRC-085': [
    [
      /Hoja 49/,
      'https://inclusion.gob.es/web/migraciones/w/49.-autorizacion-de-residencia-de-larga-duracion-nacional',
    ],
  ],
  'SRC-086': [
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2023/20230100215.pdf',
    ],
  ],
  'SRC-087': [
    [
      /^ν\. 5100\/2024/,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100049.pdf',
    ],
    [
      /^ν\. 5275\/2026/,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2026/20260100017.pdf',
    ],
  ],
  'SRC-088': [
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2020/20200100053.pdf',
    ],
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2018/20180100062.pdf',
    ],
  ],
  'SRC-089': [
    [
      /Κώδικας Ελληνικής Ιθαγένειας/,
      'https://www.ypes.gr/wp-content/uploads/2025/09/20250917-KEI-NOMOS.pdf',
    ],
  ],
  'SRC-091': [
    [
      /\bpp?\.?\s*\d+/,
      'https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/pdf?annotations=true',
    ],
  ],
  'SRC-092': [
    [
      /^S\.I\. 389\/2023/,
      'https://www.irishstatutebook.ie/eli/2023/si/389/made/en/pdf',
    ],
  ],
  'SRC-095': [[undefined, 'https://irishimmigration.ie/residency-calculator']],
  'SRC-096': [
    [
      /Information on Stamp 4 upgrades|Determining the commencement of employment/,
      'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/information-on-stamp-4-upgrades/',
    ],
    [
      /Joining family FAQ/,
      'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/frequently-asked-questions-for-joining-family/',
    ],
    [
      /^Stamp 4 upgrades/,
      'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/information-on-stamp-4-upgrades/',
    ],
    [
      undefined,
      'https://www.irishimmigration.ie/update-to-eligibility-requirements-for-stamp-4-upgrades/',
    ],
    [
      undefined,
      'https://www.irishimmigration.ie/attention-eligible-spouses-and-partners-of-general-employment-permit-and-intra-corporate-transferee-irish-employment-permit-holders/',
    ],
  ],
  'SRC-097': [
    [
      /(?:application form|\bform) p1/,
      'https://www.irishimmigration.ie/wp-content/uploads/2026/02/Without-Conditions-as-to-Time-Stamp-5-editable-23-02-2026.pdf',
    ],
  ],
  'SRC-098': [
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/publications/general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/',
    ],
  ],
  'SRC-100': [
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__9.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__18c.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__18g.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__28.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__26.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__9a.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__9b.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__21.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__35.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__19c.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__51.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__2.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__104.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__18.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__25.html'],
    [undefined, 'https://www.gesetze-im-internet.de/aufenthg_2004/__85.html'],
  ],
  'SRC-101': [
    [undefined, 'https://www.gesetze-im-internet.de/stag/__12a.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__35a.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__10.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__9.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__12b.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__38.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__34.html'],
    [undefined, 'https://www.gesetze-im-internet.de/stag/__40a.html'],
  ],
  'SRC-102': [[undefined, 'https://www.gesetze-im-internet.de/bgb/__191.html']],
  'SRC-104': [
    [undefined, 'https://www.recht.bund.de/bgbl/1/2025/256/VO.html'],
    [
      undefined,
      'https://www.bmi.bund.de/SharedDocs/gesetzgebungsverfahren/DE/VII5/gesetz-6-aenderung-des-staatsangehoerigkeitsrechts.html',
    ],
  ],
  'SRC-105': [
    [
      /^Art\. 1 Nr\. 6|^StARModG Art\./,
      'https://www.recht.bund.de/bgbl/1/2024/104/regelungstext.pdf?__blob=publicationFile',
    ],
    [undefined, 'https://www.recht.bund.de/bgbl/1/2024/104/VO.html'],
  ],
  'SRC-109': [
    [
      undefined,
      'https://www.bamf.de/DE/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Migrathek/BlaueKarteEU/blauekarteeu-node.html',
    ],
    [
      undefined,
      'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Einbuergerung/einbuergerung-node.html',
    ],
  ],
  'SRC-112': [
    [
      /^行政機関の休日に関する法律/,
      'https://laws.e-gov.go.jp/law/363AC0000000091',
    ],
    [/^年齢計算ニ関スル法律/, 'https://laws.e-gov.go.jp/law/135AC1000000050'],
    [undefined, 'https://laws.e-gov.go.jp/law/323AC1000000178'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2019/rekiyou191.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2020/rekiyou201.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2021/rekiyou211.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2022/rekiyou221.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2023/rekiyou231.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2024/rekiyou241.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2025/rekiyou251.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou261.html'],
    [undefined, 'https://eco.mtk.nao.ac.jp/koyomi/yoko/2027/rekiyou271.html'],
    [undefined, 'https://www.nao.ac.jp/faq/a0301.html'],
  ],
  'SRC-114': [
    [/\bpp?\.?\s*\d+/, 'https://www.moj.go.jp/isa/content/001471577.pdf'],
    [
      undefined,
      'https://www.moj.go.jp/isa/applications/procedures/eizyuu_00001.html',
    ],
  ],
  'SRC-115': [
    [
      /第\d+号/,
      'https://public-comment.e-gov.go.jp/pcm/download?seqNo=0000321729',
    ],
  ],
  'SRC-116': [
    [undefined, 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html'],
    [undefined, 'https://www.moj.go.jp/isa/content/930003741.pdf'],
    [
      undefined,
      'https://www.moj.go.jp/isa/immigration/procedures/minashisainyukoku_00001.html',
    ],
  ],
  'SRC-118': [
    [
      /^参議院答弁書/,
      'https://www.sangiin.go.jp/japanese/joho1/kousei/syuisyo/221/touh/t221091.htm',
    ],
    [
      /^参議院法務委員会 No\.120/,
      'https://kokkai.ndl.go.jp/api/speech?issueID=122115206X00420260414&speechNumber=120&recordPacking=json',
    ],
  ],
  'SRC-120': [
    [
      /^art\. 6\(11\)–\(12\)$/,
      'https://files.diariodarepublica.pt/1s/2026/05/09500/0000200020.pdf',
    ],
  ],
  'SRC-123': [
    [
      /Lei 56\/2023/,
      'https://files.diariodarepublica.pt/1s/2023/10/19400/0000200050.pdf',
    ],
    [
      /Lei 9\/2025/,
      'https://files.diariodarepublica.pt/1s/2025/02/03100/0000600014.pdf',
    ],
    [
      /Lei 61\/2025/,
      'https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf',
    ],
    [
      /Lei 62\/2026/,
      'https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf',
    ],
    [
      /^Lei 18\/2022/,
      'https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf',
    ],
  ],
  'SRC-126': [
    [
      undefined,
      'https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o',
    ],
    [undefined, 'https://aima.gov.pt/pt/noticias/direito-de-residencia'],
    [
      undefined,
      'https://aima.gov.pt/pt/viver/aquisicao-do-estatuto-de-residente-de-longa-duracao-erld-art-125-o',
    ],
    [
      undefined,
      'https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari',
    ],
  ],
  'SRC-150': [
    [
      /BGBl\. 2025 I Nr\. 364/,
      'https://www.recht.bund.de/bgbl/1/2025/364/regelungstext.pdf?__blob=publicationFile',
    ],
    [
      undefined,
      'https://www.recht.bund.de/bgbl/1/2026/49/regelungstext.pdf?__blob=publicationFile',
    ],
    [undefined, 'https://dserver.bundestag.de/btd/21/030/2103079.pdf'],
  ],
  'SRC-200': [
    [
      /^Volumes 1/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text',
    ],
    [
      /^(?:Sch 1|regs? |vol 1)/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_1/document_1.html',
    ],
    [
      /^(?:vol 3|Sch (?:[3458]|6D)\b|(?:Sch 2 (?:cl |cls )?)?(?:858|820)\.)/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_3/document_3.html',
    ],
    [
      /^(?:vol 2|Sch 2|\d{3}\.)/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-12/2026-11-12/text/original/epub/OEBPS/document_2/document_2.html',
    ],
  ],
  'SRC-230': [
    [/\bRV3\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/43640'],
    [/\bR2\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46504'],
    [/\bR2\.40(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44893'],
    [/\bRV1\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/48291'],
    [/\bRV2\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44897'],
    [/\bRV3\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30496'],
    [/\bRV3\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30497'],
    [/\bRV3\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30498'],
    [/\bRV3\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30495'],
    [/\bRV4\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30500'],
    [/\bRV4\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42632'],
    [/\bRV4\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42633'],
    [/\bRV4\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/33732'],
    [/\bRV4\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30501'],
    [/\bRV1\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30489'],
    [/\bRA5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46518'],
  ],
  'SRC-232': [
    [
      /^Character requirements/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/character-requirements/',
    ],
    [
      /^Citizenship test/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/citizenship-test/',
    ],
    [
      /^Citizenship ceremon/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/how-to-apply-for-nz-citizenship/citizenship-ceremonies/',
    ],
    [
      /^Requirements if you.r[e] a child/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/requirements-if-youre-a-child/',
    ],
    [
      /^How to apply/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/how-to-apply-for-nz-citizenship/',
    ],
    [
      /^Language requirements/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/language-requirements/',
    ],
    [
      /^Privileges and responsibilities/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/privileges-and-responsibilities-of-a-citizen/',
    ],
    [
      /^If you don.t meet a requirement/,
      'https://www.govt.nz/browse/passports-citizenship-and-identity/nz-citizenship/requirements-for-nz-citizenship/if-you-dont-meet-a-requirement-but-feel-your-situation-is-special/',
    ],
  ],
  'SRC-233': [
    [/^A6\.11/, 'https://opmanual.immigration.govt.nz/content/en/59391.html'],
    [/\bA6\.11(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/59391'],
  ],
  'SRC-234': [
    [
      /^DIA release/,
      'https://www.dia.govt.nz/press.nsf/d77da9b523f12931cc256ac5000d19b6/3af634c887fcd7dfcc258e600013912c!OpenDocument',
    ],
  ],
  'SRC-235': [
    [/\bSR2\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77806'],
    [/\bR5\.110(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/64549'],
    [/\bSR1\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77803'],
    [/\bSR2\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/89954'],
    [/\bSR2\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77807'],
  ],
  'SRC-236': [
    [/\bSR3\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77811'],
    [
      /\bAppendix 21(?!\d)/,
      'https://opmanual.immigration.govt.nz/#/showid/89664',
    ],
    [
      /\bAppendix 22(?!\d)/,
      'https://opmanual.immigration.govt.nz/#/showid/89665',
    ],
    [
      /\bAppendix 23(?!\d)/,
      'https://opmanual.immigration.govt.nz/#/showid/89666',
    ],
    [/\bSR3\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77812'],
    [/\bSR3\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/79840'],
    [/\bSR3\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/80474'],
    [/\bSR3\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/80475'],
    [/\bSR3\.35(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/89966'],
    [/\bSR3\.40(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/89967'],
  ],
  'SRC-237': [
    [
      /\bAppendix 13(?!\d)/,
      'https://opmanual.immigration.govt.nz/#/showid/77204',
    ],
    [/\bSR4\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77817'],
    [/\bSR4\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77816'],
    [/\bSR5\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77822'],
    [/\bSR5\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77823'],
    [/\bSR5\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/80485'],
    [/\bSR5\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77820'],
  ],
  'SRC-238': [
    [/\bSR6\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78790'],
    [
      /\bAppendix 14(?!\d)/,
      'https://opmanual.immigration.govt.nz/#/showid/77205',
    ],
    [/\bSR6\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78791'],
    [/\bSR6\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78792'],
    [/\bSR7\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/87143'],
    [/\bSR7\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/79670'],
    [/\bSR7\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/79666'],
  ],
  'SRC-239': [
    [/\bA4\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46506'],
    [/\bA4\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46161'],
    [/\bA4\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46507'],
    [/\bA4\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44860'],
    [/\bA4\.60(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45636'],
  ],
  'SRC-240': [
    [/\bA5\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/35057'],
    [/\bA5\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/41439'],
    [/\bA5\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/35058'],
    [/\bA5\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/35059'],
    [/\bA5\.35(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/35060'],
    [/\bA5\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45181'],
    [/\bR5\.100(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44449'],
  ],
  'SRC-241': [
    [/\bSR2\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/77808'],
  ],
  'SRC-242': [
    [/\bF2\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46503'],
    [/\bF2\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46176'],
    [/\bF2\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46502'],
    [/\bF2\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30882'],
    [/\bF2\.40(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46515'],
    [/\bR5\.95(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/66589'],
    [/\bR5\.96(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44896'],
  ],
  'SRC-243': [
    [/\bF4\.35(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73244'],
    [/\bF4\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/44878'],
    [/\bF4\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73238'],
    [/\bF4\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73239'],
    [/\bF4\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73241'],
    [/\bF4\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73242'],
    [/\bF4\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73243'],
    [/\bF4\.45(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73246'],
    [/\bF4\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/73236'],
    [/\bR4\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30983'],
    [/\bR4\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46713'],
  ],
  'SRC-244': [
    [/\bBN3(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78330'],
    [/\bBM1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/63834'],
    [/\bBN10\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78361'],
    [/\bBN6(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78333'],
    [/\bBN6\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/89936'],
    [/\bBN7\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78345'],
    [/\bBN7\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/89938'],
    [/\bBN8\.15(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78351'],
    [/\bBN8\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78353'],
    [/\bBN8\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78349'],
    [/\bBN9\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/78356'],
  ],
  'SRC-245': [
    [/\bBI2\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88421'],
    [/\bBD2\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88541'],
    [/\bBD2\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88545'],
    [/\bBD2\.25(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88546'],
    [/\bBD2\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88547'],
    [/\bBI2\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88423'],
    [/\bBI2\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88422'],
    [/\bBI4\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88429'],
  ],
  'SRC-246': [
    [/\bRW7\.5(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42677'],
    [/\bRW5\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42669'],
    [/\bRW5\.40(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45652'],
    [/\bRW7\.10(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42672'],
    [/\bRW7\.20(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/42676'],
  ],
  'SRC-251': [
    [/\bBD3\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/88409'],
    [/\bE4\.1(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/46501'],
    [/\bE4\.50(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/45639'],
  ],
  'SRC-252': [
    [/\bR5\.125(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/91965'],
    [/\bR5\.30(?!\d)/, 'https://opmanual.immigration.govt.nz/#/showid/30996'],
  ],
  'SRC-260': [
    [
      /^Citizenship Regulations \(No\. 2\)/,
      'https://laws-lois.justice.gc.ca/eng/XML/SOR-2015-124.xml',
    ],
    [
      /^Citizenship Regulations (?:s\.|ss\.)/,
      'https://laws-lois.justice.gc.ca/eng/XML/SOR-93-246.xml',
    ],
  ],
  'SRC-261': [
    [/^IRPR/, 'https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml'],
  ],
  'SRC-262': [
    [
      /^(?:Guide )?CIT 0002/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0002.html',
    ],
    [
      /Minor application guides/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/minor-types.html',
    ],
    [
      /^Check if you are eligible/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html',
    ],
    [
      /^CRA:/,
      'https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/newcomers-canada-immigrants.html',
    ],
    [
      /^Who can apply/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who.html',
    ],
  ],
  'SRC-263': [
    [
      /^Citizenship test/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/test/study.html',
    ],
    [
      /^Check if you are eligible/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html',
    ],
  ],
  'SRC-264': [
    [
      /^2026 Right of citizenship fee adjustment/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/news/notices/right-citizenship-fee-increasing.html',
    ],
  ],
  'SRC-265': [
    [
      /^PR card guide/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5445-applying-permanent-resident-card-card-first-application-replacement-renewal-change-gender-identifier.html',
    ],
    [
      /^PRTD guide/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5529-applying-permanent-resident-travel-document.html',
    ],
  ],
  'SRC-266': [
    [
      /^Medical inadmissibility/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/medical-exams/requirements-permanent-residents.html',
    ],
    [
      /^Biometrics(?!.*IMM 0199)/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/biometrics/who-needs-to-give.html',
    ],
    [
      /^IMM 0199/,
      'https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0199/01-05-2026/imm0199e.pdf',
    ],
    [
      /^Hong Kong SAR/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/medical-police/police-certificates/how/hong-kong.html',
    ],
    [
      /IMM 0199 and IMM 5690, p\.3 item 11/,
      'https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0199/01-05-2026/imm0199e.pdf',
    ],
  ],
  'SRC-267': [
    [
      /^ee-cec/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/canadian-experience-class.html',
    ],
    [
      /^ee-fst/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/who-can-apply/federal-skilled-trades.html',
    ],
  ],
  'SRC-268': [
    [
      /^ee-language/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/language-test.html',
    ],
  ],
  'SRC-269': [
    [
      /^ee-lmia-policy/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/exempt-lmia-express-entry.html',
    ],
    [
      /^ee-rounds/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/rounds-invitations.html',
    ],
    [
      /^ee-amendment-2/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-application-management-system/amendment-2026-2.html',
    ],
  ],
  'SRC-270': [
    [
      /^aip-job/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/job-offer.html',
    ],
    [
      /^aip-funds/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/proof-funds.html',
    ],
    [
      /^aip-program, aip-settlement/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate.html',
    ],
    [
      /^aip-work/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/how-to-immigrate/work-experience.html',
    ],
    [
      /^aip-education/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/education-assessment.html',
    ],
    [
      /^aip-settlement/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/settlement-service-provider-organizations.html',
    ],
    [
      /^aip-institutions/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/atlantic-immigration/post-secondary-institutions.html',
    ],
  ],
  'SRC-271': [
    [
      /^Procedures at the Centralized Intake Office/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/publications-manuals/operational-bulletins-manuals/permanent-residence/economic-classes/procedures-centralized-intake-office-paper-based-non-applications.html',
    ],
    [
      /^Confirmation of provincial nomination/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/provincial-nominees/express-entry/get-confirm-nomination.html',
    ],
  ],
  'SRC-272': [
    [
      /^OINP application process/,
      'https://www.ontario.ca/page/oinp-application-process',
    ],
    [
      /^2026 program updates/,
      'https://www.ontario.ca/page/2026-ontario-immigrant-nominee-program-updates',
    ],
    [
      undefined,
      'https://www.ontario.ca/page/ontario-workforce-priority-stream',
    ],
  ],
  'SRC-273': [
    [
      /^Applying:/,
      'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/applying',
    ],
    [
      /^Financial self-sufficiency scale|quebec-funds\.pdf/,
      'https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/bareme_autonomie_financiere_programmes_immigration.pdf',
    ],
    [
      /^Québec-selected skilled workers/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/quebec-skilled-workers/apply.html',
    ],
    [
      undefined,
      'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements/knowledge-french',
    ],
  ],
  'SRC-274': [
    [
      /^Who you can sponsor/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/family-sponsorship/spouse-partner-children/who-you-can-sponsor.html',
    ],
    [
      /^Guide 5289/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/guide-5289-sponsor-your-spouse-common-law-partner-conjugal-partner-dependent-child-complete-guide.html',
    ],
    [
      /^IMM 1283/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm1283.html',
    ],
    [
      /^IMM 5533/,
      'https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5533/01-09-2022/imm5533e.pdf',
    ],
    [
      /^inland public policy/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/immigration-refugee-protection-act-spousal-policy.html',
    ],
  ],
  'SRC-275': [
    [
      /^(?:Application Intake Schedule|Application intake schedule|Reception period)/,
      'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/rules-reception-applications',
    ],
    [
      /^Calculating the amounts you need/,
      'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/calculating-income',
    ],
    [
      /^Spouse(?:\/child undertaking| \/ dependent child): Paying/,
      'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/submitting-undertaking-application',
    ],
    [
      /^Term of undertaking/,
      'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/responsibilities-undertaking',
    ],
  ],
  'SRC-276': [
    [
      /^Québec family reception/,
      'https://www.quebec.ca/en/immigration/permanent/rules-procedures',
    ],
  ],
  'SRC-277': [
    [
      /^ee-apply/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/apply-permanent-residence.html',
    ],
    [
      /^Police certificates for Express Entry/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/police-certificates.html',
    ],
    [
      /^ee-job-offers/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/job-offer.html',
    ],
  ],
  'SRC-278': [
    [
      /^Gazette, immigration procedure amendment/,
      'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2024F/84053.pdf',
    ],
    [
      /(?:PSTQ Gazette|Québec Gazette, PSTQ)/,
      'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/lois_reglements/2023F/80921.pdf',
    ],
    [
      undefined,
      'https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais',
    ],
  ],
  'SRC-279': [
    [
      /^IMM 0155/,
      'https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm0155/01-01-2025/imm0155e.pdf',
    ],
    [
      /^ee-doctors/,
      'https://www.canada.ca/en/immigration-refugees-citizenship/corporate/mandate/policies-operational-instructions-agreements/public-policies/physicians-4-2023.html',
    ],
    [
      /^Canada Gazette/,
      'https://gazette.gc.ca/rp-pr/p2/2026/2026-04-08/html/sor-dors63-eng.html',
    ],
  ],
  'SRC-830': [
    [
      /^Gazette officielle du Québec\b/,
      'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/avis_juridiques/2652.pdf',
    ],
  ],
  'SRC-834': [
    [
      /^Règlement\b/,
      'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/gazette/pdf_encrypte/gaz_entiere/1829-F.pdf',
    ],
  ],
  'SRC-831': [
    [
      /^Order No\. 3\b/,
      'https://gazette.gc.ca/rp-pr/p1/2026/2026-12-05/html/notice-avis-eng.html',
    ],
  ],
  'SRC-290': [
    [/^8 U\.S\.C\. 1429\b/, 'https://uscode.house.gov/us/usc/t8/s1429/'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-g-chapter-2',
    ],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1451/'],
  ],
  'SRC-292': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20251020-CivicsTest.pdf',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-3',
    ],
  ],
  'SRC-293': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/policy-alerts/08.15.2025-Restoring_a_Good_Moral_Character_Evaluation_Standard_for_Aliens_Applying_for_Naturalization-Policy_Memorandum_FINAL.pdf',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-4',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-f-chapter-5',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/policy-alerts/PM-602-201-GMCPublicBenefits-20261104.pdf',
    ],
  ],
  'SRC-294': [
    [/^8 U\.S\.C\. 1425\b/, 'https://uscode.house.gov/us/usc/t8/s1425/'],
    [/^8 U\.S\.C\. 1426\b/, 'https://uscode.house.gov/us/usc/t8/s1426/'],
    [
      /^8 CFR 313\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=313',
    ],
    [
      /^8 CFR 315\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=315',
    ],
  ],
  'SRC-295': [
    [undefined, 'https://uscode.house.gov/us/usc/t50/s3802/'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-7',
    ],
  ],
  'SRC-296': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-j-chapter-3',
    ],
  ],
  'SRC-297': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-i-chapter-2',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-i-chapter-3',
    ],
  ],
  'SRC-299': [
    [
      /^8 CFR 264\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=264',
    ],
    [
      /^8 CFR 265\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=265',
    ],
    [undefined, 'https://www.uscis.gov/alienregistration'],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1305/'],
  ],
  'SRC-300': [
    [
      /^22 CFR 42\.22\b/,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=42.22',
    ],
    [undefined, 'https://fam.state.gov/FAM/09FAM/09FAM050207.html'],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/returning-resident.html',
    ],
  ],
  'SRC-302': [
    [
      /^8 CFR 204\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=204',
    ],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1153/'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-b-chapter-7',
    ],
    [undefined, 'https://fam.state.gov/FAM/09FAM/09FAM050201.html'],
    [undefined, 'https://uscode.house.gov/us/usc/t8/s1154/'],
  ],
  'SRC-303': [
    [
      /^8 CFR 213a\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=213a',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-864instr.pdf',
    ],
  ],
  'SRC-304': [[undefined, 'https://www.uscis.gov/i-864p']],
  'SRC-305': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-6',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-e-chapter-4',
    ],
  ],
  'SRC-306': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-5',
    ],
  ],
  'SRC-307': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-526instr.pdf',
    ],
    [
      undefined,
      'https://www.uscis.gov/working-in-the-united-states/permanent-workers/employment-based-immigration-fifth-preference-eb-5/about-the-eb-5-visa-classification',
    ],
  ],
  'SRC-308': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-140ginstr.pdf',
    ],
  ],
  'SRC-309': [
    [
      /^8 CFR 245\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=245',
    ],
    [undefined, 'https://www.ecfr.gov/current/title-8/section-245.25'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-6',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/national-visa-center.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-3-pay-fees.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-6-complete-online-visa-application.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-1-submit-a-petition/step-2-begin-nvc-processing/ceac-faqs.html',
    ],
    [undefined, 'https://www.ecfr.gov/current/title-8/section-103.2'],
    [undefined, 'https://www.ecfr.gov/current/title-22/section-42.67'],
    [undefined, 'https://www.ecfr.gov/current/title-8/section-245.1'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-6',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-b-chapter-8',
    ],
    [undefined, 'https://www.ecfr.gov/current/title-8/section-245.2'],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-5-collect-financial-evidence-and-other-supporting-documents/step-7-collect-civil-documents.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-8-scan-collected-documents/step-9-upload-and-submit-scanned-documents.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/civil-documents-faq.html',
    ],
    [
      /^8 CFR 103\.2\(b\)\(1\), \(6\), \(13\)$/,
      'https://www.ecfr.gov/current/title-8/section-103.2#p-103.2(b)',
    ],
  ],
  'SRC-310': [
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-a-chapter-10',
    ],
  ],
  'SRC-311': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20260923-CriminalInadmissibility.pdf',
    ],
    [undefined, 'https://fam.state.gov/FAM/09FAM/09FAM050408.html'],
    [undefined, 'https://www.ecfr.gov/current/title-8/section-212.7'],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-601instr.pdf',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-8-part-o-chapter-5',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20261218-UnlawfulPresence.pdf',
    ],
  ],
  'SRC-312': [
    [
      /^PA-2025-08\b/,
      'https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20250611-I-693Validity.pdf',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/step-11-applicant-interview.html',
    ],
    [undefined, 'https://www.uscis.gov/i-693'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-8-part-b-chapter-9',
    ],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-693instr.pdf',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview/appointment.html',
    ],
    [
      undefined,
      'https://travel.state.gov/content/travel/en/us-visas/immigrate/the-immigrant-visa-process/step-10-prepare-for-the-interview.html',
    ],
  ],
  'SRC-313': [
    [undefined, 'https://fam.state.gov/FAM/09FAM/09FAM030208.html'],
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-485.pdf',
    ],
  ],
  'SRC-314': [
    [
      /^8 CFR 209\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=209',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-3',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-m-chapter-3',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-l-chapter-2',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-7-part-m-chapter-2',
    ],
  ],
  'SRC-315': [
    [/^8 U\.S\.C\. 1440\b/, 'https://uscode.house.gov/us/usc/t8/s1440/'],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-i-chapter-2',
    ],
    [
      undefined,
      'https://www.uscis.gov/policy-manual/volume-12-part-i-chapter-3',
    ],
  ],
  'SRC-316': [
    [
      undefined,
      'https://www.uscis.gov/sites/default/files/document/forms/i-912instr.pdf',
    ],
    [
      /^8 CFR 106\./,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=106',
    ],
  ],
  'SRC-319': [
    [
      /^91 FR 62540\b/,
      'https://www.federalregister.gov/documents/full_text/html/2026/10/01/2026-20187.html',
    ],
    [
      undefined,
      'https://www.federalregister.gov/documents/full_text/html/2025/10/16/2025-19564.html',
    ],
  ],
  'SRC-835': [
    [
      undefined,
      'https://www.cdc.gov/port-health/legal-authorities/evdorder.html',
    ],
  ],
  'SRC-323': [
    [
      /^Nota Ley 8\/2021/,
      'https://www.mjusticia.gob.es/documents/d/asset-library-280926/nota-entrada-en-vigor-ley-8-2021',
    ],
    [
      /^Nueva tasa/,
      'https://www.mjusticia.gob.es/es/atencion-ciudadano/avisos-centro-atencion/nueva-tasa-desde-enero-2015',
    ],
  ],
  'SRC-326': [
    [
      /^SEPE/,
      'https://www.sepe.es/HomeSepe/prestaciones-desempleo/Cuantias-anuales.html',
    ],
  ],
  'SRC-333': [
    [
      /^Hoja 54,/,
      'https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0-2',
    ],
  ],
  'SRC-335': [
    [
      /^Guía para la prueba CCSE/,
      'https://examenes.cervantes.es/sites/default/files/guia_prueba_ccse.pdf',
    ],
    [
      /^Términos y condiciones/,
      'https://examenes.cervantes.es/es/node/1142109',
    ],
  ],
  'SRC-337': [
    [/^RDL 3\/2026/, 'https://www.boe.es/buscar/act.php?id=BOE-A-2026-2548'],
  ],
  'SRC-340': [
    [/^RDL 2\/2015/, 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430'],
  ],
  'SRC-341': [
    [
      /^RD 157\/2022/,
      'https://www.boe.es/eli/es/rd/2022/03/01/157/con/20220302#a5',
    ],
    [
      /^Eurydice/,
      'https://eurydice.eacea.ec.europa.eu/eurypedia/spain/organisation-primary-education',
    ],
  ],
  'SRC-342': [
    [/^Ley 8\/2021/, 'https://www.boe.es/buscar/act.php?id=BOE-A-2021-9233'],
  ],
  'SRC-343': [
    [
      /Instrucción DGSJFP pp/,
      'https://www.mjusticia.gob.es/documents/d/asset-library-280926/instruccion-dgsjfp-notarias-declaraciones-nacionalidad-residencia',
    ],
  ],
  'SRC-345': [
    [
      undefined,
      'https://www.inclusion.gob.es/web/migraciones/w/51.-residencia-de-larga-duracion-en-espana-del-residente-de-larga-duracion-ue-en-otro-eemm-de-la-ue-duplicar-0',
    ],
  ],
  'SRC-350': [[undefined, 'https://api.et.gr/apiFEK/1/2012/85/pdf']],
  'SRC-360': [
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240201368.pdf',
    ],
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2024/20240204555.pdf',
    ],
    [
      undefined,
      'https://ia37rg02wpsa01.blob.core.windows.net/fek/02/2025/20250201093.pdf',
    ],
  ],
  'SRC-380': [
    [
      /^S\.I\. 498\/2023|^Form 11/,
      'https://www.irishstatutebook.ie/eli/2023/si/498/made/en/print',
    ],
  ],
  'SRC-381': [
    [
      /^Changes to citizenship for people granted/,
      'https://www.irishimmigration.ie/changes-to-citizenship-for-people-granted-international-protection/',
    ],
    [
      /Residency Affidavit/,
      'https://www.irishimmigration.ie/wp-content/uploads/citizenship/residency-affidavit-proof-form-citizenship-0092026.pdf',
    ],
    [
      /^Change of Address/,
      'https://www.irishimmigration.ie/how-to-become-a-citizen/change-of-address/',
    ],
  ],
  'SRC-383': [
    [
      /^S\.I\. 421\/2025/,
      'https://www.irishstatutebook.ie/eli/2025/si/421/made/en/print',
    ],
  ],
  'SRC-384': [
    [
      /^Registration FAQ/,
      'https://www.irishimmigration.ie/registering-your-immigration-permission/frequently-asked-questions-for-registration/',
    ],
    [
      /First Time Registrations|^First registration/,
      'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-register-your-immigration-permission-for-the-first-time/required-documents/',
    ],
  ],
  'SRC-388': [
    [
      /^In-State de facto|^De facto: Am I eligible/,
      'https://www.irishimmigration.ie/my-situation-has-changed-since-i-arrived-in-ireland/de-facto-partner-of-an-irish-or-non-eea-national/',
    ],
    [
      /^Overseas de facto|^How do I apply\?; Medical insurance/,
      'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-an-irish-national/de-facto-partner-of-an-irish-national/',
    ],
  ],
  'SRC-391': [
    [
      /^EUTR2/,
      'https://www.irishimmigration.ie/wp-content/uploads/2026/05/Form-EUTR2.pdf',
    ],
  ],
  'SRC-392': [
    [
      /^Agreement Arts?\./,
      'https://assets.publishing.service.gov.uk/media/5daaab7fed915d42a05eea12/Agreement_on_the_withdrawal_of_the_United_Kingdom_of_Great_Britain_and_Northern_Ireland_from_the_European_Union_and_the_European_Atomic_Energy_Community.pdf',
    ],
  ],
  'SRC-393': [
    [
      /S\.I\. 643\/2025.*\(pp9–11\)/,
      'https://www.irishstatutebook.ie/eli/2025/si/643/made/en/pdf',
    ],
    [
      /^S\.I\. 444\/2024/,
      'https://www.irishstatutebook.ie/eli/2024/si/444/made/en/print',
    ],
  ],
  'SRC-394': [
    [
      /^GEP:/,
      'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/general-employment-permit/',
    ],
    [
      /^ICT:/,
      'https://enterprise.gov.ie/en/what-we-do/workplace-and-skills/employment-permits/permit-types/intra-company-transfer-employment-permit/',
    ],
  ],
  'SRC-398': [
    [
      /application form.*\bp\d/,
      'https://www.irishimmigration.ie/wp-content/uploads/2023/07/Long-Term-Residency-Application-Form.pdf',
    ],
    [
      /medical doctor guidance/,
      'https://www.irishimmigration.ie/wp-content/uploads/2021/05/SHOs-and-registrars-with-5-years-work.pdf',
    ],
  ],
  'SRC-400': [
    [
      /^December 2025 guidance/,
      'https://www.irishimmigration.ie/wp-content/uploads/2025/12/IA-Guidance-footnote-updated-03-12-2025.pdf',
    ],
  ],
  'SRC-409': [
    [
      /^Join non-EEA family member/,
      'https://www.irishimmigration.ie/coming-to-join-family-in-ireland/joining-a-non-eea-non-swiss-national/join-non-eea-family-member/',
    ],
  ],
  'SRC-411': [
    [
      /^BT-Drs\. 20\/8575/,
      'https://dserver.bundestag.de/btd/20/085/2008575.pdf',
    ],
    [
      /^EinbTestV § 5$/,
      'https://www.gesetze-im-internet.de/einbtestv/__5.html',
    ],
  ],
  'SRC-423': [
    [/^SGB VI § 235/, 'https://www.gesetze-im-internet.de/sgb_6/__235.html'],
  ],
  'SRC-425': [
    [
      /^BAnz/,
      'https://www.bundesanzeiger.de/pub/publication/qiidOUvOxBc4NVmtxPl/content/qiidOUvOxBc4NVmtxPl/BAnz%20AT%2018.12.2025%20B2.pdf',
    ],
    [
      /^SVBezGrV 2024/,
      'https://www.gesetze-im-internet.de/svbezgrv_2024/BJNR1420A0023.html',
    ],
    [
      /^SVBezGrV 2027/,
      'https://www.recht.bund.de/bgbl/1/2026/387/regelungstext.pdf?__blob=publicationFile',
    ],
  ],
  'SRC-426': [
    [
      /^RBSFV 2026/,
      'https://www.gesetze-im-internet.de/rbsfv_2026/RBSFV_2026.pdf',
    ],
    [
      /BGBl\. 2026 I Nr\. 393/,
      'https://www.recht.bund.de/bgbl/1/2026/393/regelungstext.pdf?__blob=publicationFile',
    ],
  ],
  'SRC-432': [
    [
      /^LiD Durchführungshinweise/,
      'https://www.bamf.de/SharedDocs/Anlagen/DE/Integration/Integrationskurse/Kurstraeger/Traegerrundschreiben/Anlagen/2023/traegerrundschreiben-20230425-03-anlage2.pdf?__blob=publicationFile&v=3',
    ],
  ],
  'SRC-433': [
    [
      /^BGBl\. 2026 I Nr\. 31/,
      'https://www.recht.bund.de/bgbl/1/2026/31/regelungstext.pdf?__blob=publicationFile',
    ],
  ],
  'SRC-434': [
    [
      undefined,
      'https://www.recht.bund.de/bgbl/1/2023/290/regelungstext.pdf?__blob=publicationFile&v=2',
    ],
    [undefined, 'https://dserver.bundestag.de/btd/18/120/1812050.pdf'],
  ],
  'SRC-435': [[/^1 C 21\.09/, 'https://www.bverwg.de/161110U1C21.09.0']],
  'SRC-438': [
    [
      undefined,
      'https://rvrecht.deutsche-rentenversicherung.de/SharedDocs/rvRecht/05_Normen_und_Vertraege/02_A-B/AufenthG/0026/0026_2023_01_01.html',
    ],
  ],
  'SRC-444': [
    [/^Q11/, 'https://www.moj.go.jp/isa/applications/faq/01_00650.html'],
  ],
  'SRC-445': [
    [/^東京法務局/, 'https://houmukyoku.moj.go.jp/tokyo/page000001_00885.html'],
    [
      /静岡地方法務局/,
      'https://houmukyoku.moj.go.jp/shizuoka/content/000135122.pdf',
    ],
    [/^帰化のてびき/, 'https://houmukyoku.moj.go.jp/kofu/page000001_00305.pdf'],
  ],
  'SRC-448': [
    [/ポイント計算表/, 'https://www.moj.go.jp/isa/content/001447348.pdf'],
  ],
  'SRC-449': [[/^5-\(2\)/, 'https://www.moj.go.jp/isa/10_00228.html']],
  'SRC-450': [
    [/家族ルート/, 'https://www.moj.go.jp/isa/content/001422055.pdf'],
    [
      /^配偶者・実子等/,
      'https://www.moj.go.jp/isa/applications/procedures/zairyu_eijyu01.html',
    ],
    [
      /^永住申請4/,
      'https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00131.html',
    ],
  ],
  'SRC-452': [
    [
      /^経営・管理/,
      'https://www.moj.go.jp/isa/applications/resources/10_00237.html',
    ],
  ],
  'SRC-453': [
    [
      /^対日貢献ガイドライン/,
      'https://www.moj.go.jp/isa/content/930002484.pdf',
    ],
  ],
  'SRC-455': [[/決済手数料/, 'https://www.moj.go.jp/isa/11_00107.html']],
  'SRC-456': [
    [
      /^生活・就労ガイドブック$/,
      'https://www.moj.go.jp/isa/content/930004717.pdf',
    ],
  ],
  'SRC-458': [
    [/特定活動告示第/, 'https://www.moj.go.jp/isa/content/001476108.pdf'],
  ],
  'SRC-461': [
    [
      /^難民旅行証明書 第/,
      'https://www.moj.go.jp/isa/refugee/procedures/ryokou_00001.html',
    ],
  ],
  'SRC-472': [
    [
      /^DR 9\/2018/,
      'https://files.diariodarepublica.pt/1s/2018/09/17500/0471804757.pdf',
    ],
  ],
  'SRC-474': [
    [
      undefined,
      'https://files.diariodarepublica.pt/1s/2026/02/02300/0001400015.pdf',
    ],
    [
      undefined,
      'https://files.diariodarepublica.pt/gratuitos/1s/2009/09/18000.pdf',
    ],
    [
      undefined,
      'https://files.diariodarepublica.pt/gratuitos/1s/2026/07/14600.pdf',
    ],
  ],
  'SRC-480': [
    [
      /^Portaria 184\/2022/,
      'https://files.diariodarepublica.pt/1s/2022/07/14000/0000200004.pdf',
    ],
  ],
  'SRC-484': [
    [
      /^Quem pode requerer \/ Documentos necessários/,
      'https://aima.gov.pt/pt/nacionais-ue-e-familiares/familiares-de-nacionais-ue/cartao-de-residencia-permanente-para-familiares-de-nacionais-da-ue',
    ],
  ],
  'SRC-487': [
    [
      undefined,
      'https://files.diariodarepublica.pt/1s/1977/11/27301/00010050.pdf',
    ],
  ],
  'SRC-494': [
    [/\bpp?\.?\s*\d+/, 'https://eur-lex.europa.eu/eli/C/2023/1392/oj/eng/pdf'],
  ],
  'SRC-502': [
    [
      /^List of Amendments/,
      'https://lom.agc.gov.my/json-amendment-fc-2024.php',
    ],
  ],
  'SRC-509': [
    [
      /^Permohonan Baru/,
      'https://www.imi.gov.my/index.php/permohonan-baru-isteri-atau-suami-kepada-warganegara/',
    ],
    [
      /^Applications for extension/,
      'https://www.imi.gov.my/index.php/en/applications-for-extension-of-visit-for-citizens-spouses/',
    ],
  ],
  'SRC-512': [
    [
      /^Senarai Semak/,
      'https://www.jpn.gov.my/wp-content/uploads/2026/05/checklist_perkara19_2025.pdf',
    ],
  ],
  'SRC-513': [
    [
      /^Senarai Semak/,
      'https://www.jpn.gov.my/wp-content/uploads/2026/05/Checklist_Perkara_151.pdf',
    ],
  ],
  'SRC-514': [
    [
      /^Perkara 15A Syarat/,
      'https://www.jpn.gov.my/perkhidmatan/warganegara/permohonan-taraf-kewarganegaraan-di-bawah-perkara-15a-perlembagaan-persekutuan-pendaftaran-kewarganegaraan-dalam-keadaan-khas/',
    ],
  ],
  'SRC-524': [
    [
      /^Requirements and Regulations/,
      'https://www.mm2h.gov.my/apply/guidelines',
    ],
  ],
  'SRC-528': [
    [/^v10\b/, 'https://www.mdec.my/api/media/file/DE-Rantau_Pass_FAQ_v10.pdf'],
  ],
  'SRC-540': [
    [
      /^Ministry of Home Affairs FAQ\b/,
      'https://esd.imi.gov.my/portal/pdf/EN%20FAQ%20-%20NEW%20EXPATRIATE%20EMPLOYMENT%20POLICY%20%28EFFECTIVE%201%20JUNE%202026%29.pdf',
    ],
  ],
  'SRC-855': [
    [
      /^Announcement\b/,
      'https://www.mdec.my/expats-announcements/revised-expatriate-salary-and-employment-pass-policy-faq-and-briefing-deck',
    ],
  ],
  'SRC-542': [
    [
      /^Decisión 2022\/382.*\bp6\b/,
      'https://www.boe.es/doue/2022/071/L00001-00006.pdf',
    ],
    [
      /^Decisión 2025\/1460\b/,
      'https://www.boe.es/doue/2025/1460/L00001-00003.pdf',
    ],
    [
      /^Decisión 2026\/1912\b/,
      'https://www.boe.es/doue/2026/1912/L00001-00005.pdf',
    ],
  ],
  'SRC-843': [
    [
      /^Prueba CCSE/,
      'https://tienda.cervantes.org/?tab=centro&center=Sede%20central%20del%20Instituto%20Cervantes%20en%20Madrid&path=examenes%2Ccandidato%2CpruebaCcse',
    ],
  ],
  'SRC-555': [
    [
      /^施行期日を定める政令/,
      'https://www.moj.go.jp/isa/content/001447680.pdf',
    ],
  ],
  'SRC-567': [
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-temporary-extension-of-immigration-permissions/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-flanagan-announces-further-temporary-extension-of-immigration-permissions/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions/',
    ],
    [
      /^INIS Updates and Announcements 2020, 18 August notice/,
      'https://web.archive.org/web/20210923000821id_/http://www.inis.gov.ie/en/INIS/Pages/updates-announcements-2020',
    ],
    [
      undefined,
      'https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-announces-further-temporary-extension-of-immigration-permissions/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-3/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/minister-mcentee-announces-further-temporary-extension-of-immigration-permissions-2/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/ministers-humphreys-and-browne-announce-final-temporary-extension-of-immigration-permissions/',
    ],
    [
      undefined,
      'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/press-releases/statement-from-the-minister-for-justice-on-the-arrangements-for-the-renewal-and-registration-of-immigration-permissions-post-31-may-2022/',
    ],
  ],
  'SRC-568': [
    [
      undefined,
      'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2021-03-03/writtens/mul@/dbsect_601.xml',
    ],
  ],
  'SRC-590': [
    [
      undefined,
      'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-02-10/writtens/mul@/dbsect_557.xml',
    ],
  ],
  'SRC-826': [
    [
      /^Explanatory Memorandum/,
      'https://data.oireachtas.ie/ie/oireachtas/bill/2026/122/eng/memo/b12226d-memo.pdf',
    ],
  ],
  'SRC-827': [
    [
      /^Dáil 2026-12-15/,
      'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-12-15/debate/mul@/main.xml',
    ],
  ],
  'SRC-828': [
    [
      /^Budget 2027/,
      'https://www.gov.ie/en/department-of-social-protection/publications/budget-2027/',
    ],
    [
      /^Act 19 of 2025/,
      'https://www.irishstatutebook.ie/eli/2025/act/19/enacted/en/print',
    ],
  ],
  'SRC-650': [
    [
      undefined,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=40.202',
    ],
    [
      undefined,
      'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=41.63',
    ],
  ],
  'SRC-653': [
    [
      undefined,
      'https://www.govinfo.gov/content/pkg/FR-1961-10-10/pdf/FR-1961-10-10.pdf#page=23',
    ],
  ],
  'SRC-655': [
    [
      undefined,
      'https://www.landtag.sachsen-anhalt.de/fileadmin/files/drs/wp8/drs/d3609aan.pdf',
    ],
  ],
  'SRC-680': [
    [
      /^F2026L01742 ES\b/,
      'https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/es/original/epub/OEBPS/document_1/document_1.html',
    ],
    [
      /^F2026L01742\b/,
      'https://www.legislation.gov.au/F2026L01742/asmade/2026-12-15/text/original/epub/OEBPS/document_1/document_1.html',
    ],
    [
      /^vol 4\b/,
      'https://www.legislation.gov.au/F1996B03551/2026-11-13/2026-11-13/text/original/epub/OEBPS/document_4/document_4.html',
    ],
  ],
  'SRC-600': [
    [
      /^ES\b/,
      'https://www.legislation.gov.au/F2026L01607/asmade/2026-11-27/es/original/epub/OEBPS/document_1/document_1.html',
    ],
  ],
  'SRC-700': [
    [
      /^Register\b/,
      'https://www.legislation.gov.au/F2016L01779/latest/details',
    ],
  ],
  'SRC-656': [
    [
      undefined,
      'https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/19.pdf',
    ],
  ],
  'SRC-730': [
    [
      undefined,
      'https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf',
    ],
  ],
  'SRC-797': [
    [
      /^Pub\. L\. 95-83\b/,
      'https://www.govinfo.gov/content/pkg/STATUTE-91/pdf/STATUTE-91-Pg383.pdf',
    ],
    [
      /^43 FR 13504\b/,
      'https://www.govinfo.gov/content/pkg/FR-1978-03-31/pdf/FR-1978-03-31.pdf',
    ],
  ],
  'SRC-798': [
    [
      /^Pub\. L\. 97-241\b/,
      'https://www.govinfo.gov/content/pkg/STATUTE-96/pdf/STATUTE-96-Pg273.pdf',
    ],
    [
      /^Pub\. L\. 100-525\b/,
      'https://www.govinfo.gov/content/pkg/STATUTE-102/pdf/STATUTE-102-Pg2609.pdf',
    ],
    [
      /^Pub\. L\. 105-277\b/,
      'https://www.govinfo.gov/content/pkg/PLAW-105publ277/pdf/PLAW-105publ277.pdf',
    ],
  ],
  'SRC-799': [
    [
      /^Pub\. L\. 108-441\b/,
      'https://www.govinfo.gov/content/pkg/PLAW-108publ441/pdf/PLAW-108publ441.pdf',
    ],
    [
      /^Pub\. L\. 109-477\b/,
      'https://www.govinfo.gov/content/pkg/PLAW-109publ477/pdf/PLAW-109publ477.pdf',
    ],
  ],
  'SRC-800': [
    [
      /^Pub\. L\. 107-273\b/,
      'https://www.govinfo.gov/content/pkg/PLAW-107publ273/pdf/PLAW-107publ273.pdf',
    ],
  ],
  'SRC-801': [
    [
      /^68 FR 10922\b/,
      'https://www.govinfo.gov/content/pkg/FR-2003-03-06/pdf/03-5146.pdf',
    ],
  ],
  'SRC-802': [
    [
      /^37 FR 7156\b/,
      'https://www.govinfo.gov/content/pkg/FR-1972-04-11/pdf/FR-1972-04-11.pdf#page=20',
    ],
    [
      /^37 FR 8099\b/,
      'https://www.govinfo.gov/content/pkg/FR-1972-04-25/pdf/FR-1972-04-25.pdf#page=49',
    ],
    [
      /^37 FR 8117\b/,
      'https://www.govinfo.gov/content/pkg/FR-1972-04-25/pdf/FR-1972-04-25.pdf#page=67',
    ],
    [
      /^37 FR 17470\b/,
      'https://www.govinfo.gov/content/pkg/FR-1972-08-29/pdf/FR-1972-08-29.pdf#page=18',
    ],
  ],
  'SRC-803': [
    [
      /^64 FR 54539\b/,
      'https://www.govinfo.gov/content/pkg/FR-1999-10-07/pdf/99-26081.pdf',
    ],
    [
      /^2006 annual CFR\b/,
      'https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec41-63.pdf',
    ],
  ],
  'SRC-804': [
    [
      /^61 FR 59184\b/,
      'https://www.govinfo.gov/content/pkg/FR-1996-11-21/pdf/96-29564.pdf',
    ],
    [
      /^2006 annual CFR\b/,
      'https://www.govinfo.gov/content/pkg/CFR-2006-title22-vol1/pdf/CFR-2006-title22-vol1-sec40-202.pdf',
    ],
  ],
  'SRC-844': [
    [
      undefined,
      'https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/164',
    ],
  ],
  'SRC-848': [
    [
      undefined,
      'https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/titulos-de-residencia',
    ],
  ],
  'SRC-853': [
    [
      undefined,
      'https://files.diariodarepublica.pt/1s/2024/06/12401/0000200007.pdf',
    ],
  ],
  'SRC-856': [
    [
      undefined,
      'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2025/NPI_2025-001.pdf',
    ],
  ],
  'SRC-858': [[undefined, 'https://certidao.aima.gov.pt/']],
  'SRC-873': [
    [
      undefined,
      'https://files.diariodarepublica.pt/1s/2025/02/04001/0000200002.pdf',
    ],
  ],
  'SRC-878': [
    [
      /^Autorizações de Residência válidas\b/,
      'https://aima.gov.pt/pt/documentos-e-vistos-validos-e-aceites-ate-30-de-junho-de-2025-valid-and-accepted-documents-and-visas-until-30-june-2025',
    ],
    [
      /^Portal de Renovações\b/,
      'https://aima.gov.pt/pt/noticias/portal-de-renovacoes-aima-disponibiliza-renovacao-de-ari',
    ],
  ],
  'SRC-862': [
    [
      /^52594\b/,
      'https://questions-statements.parliament.uk/written-questions/detail/2026-12-14/52594',
    ],
    [
      /^50352\b/,
      'https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50352',
    ],
  ],
  'SRC-863': [
    [
      /^50506\b/,
      'https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50506',
    ],
  ],
  'SRC-864': [
    [
      /^42557\b/,
      'https://questions-statements.parliament.uk/written-questions/detail/2026-11-11/42557',
    ],
  ],
};
