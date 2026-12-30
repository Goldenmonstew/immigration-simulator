/* global AbortSignal, fetch */

// Weekly source check: re-fetch every registered snapshot URL and compare it
// with the snapshot in policy-sources/, and look up the latest version of every
// law registered at a fixed version. Exit code 1 means a person has to look:
// official content changed, a law has a new version, the register and the
// snapshots disagree, the snapshot directory is missing, or no source was
// compared online at all.
// Markup-only changes and fetch failures are reported as warnings;
// --markup-details lists the markup-only snapshots one by one. The Check sources workflow
// runs this file without installing dependencies: use node: built-ins only.

import { Buffer } from 'node:buffer';
import console from 'node:console';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import process from 'node:process';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath, URL } from 'node:url';
import { TextDecoder } from 'node:util';

// WHATWG entities.json entries found in policy-sources, plus the frac12 case
// and a few common currency and quote marks. Others stay as written.
const namedEntities = new Map([
  ['amp', '&'],
  ['copy', '©'],
  ['euro', '€'],
  ['frac12', '½'],
  ['gt', '>'],
  ['laquo', '«'],
  ['ldquo', '“'],
  ['lt', '<'],
  ['nbsp', ' '],
  ['pound', '£'],
  ['quot', '"'],
  ['raquo', '»'],
  ['rdquo', '”'],
  ['rsquo', '’'],
  ['times', '×'],
]);
const windows1252 = new TextDecoder('windows-1252');

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function decodeEntities(text) {
  return text.replace(
    /&(?:#([0-9]+|[xX][0-9a-fA-F]+);?|([a-zA-Z][a-zA-Z0-9]+);)/g,
    (entity, number, name) => {
      // An unknown named entity stays as written, marked so that it cannot
      // equal the literal text that "&amp;name;" decodes to (one level only).
      if (name) return namedEntities.get(name) ?? `\u0001${entity}`;
      const codePoint = Number(number.replace(/^[xX]/, '0x'));
      if (
        codePoint === 0 ||
        codePoint > 0x10ffff ||
        (codePoint >= 0xd800 && codePoint <= 0xdfff)
      ) {
        return '\ufffd';
      }
      if (codePoint >= 0x80 && codePoint <= 0x9f) {
        return windows1252.decode(Uint8Array.of(codePoint));
      }
      return String.fromCodePoint(codePoint);
    },
  );
}

// Elements by name, matched with nesting, with their position and the names
// of their tracked ancestors. Elements that are never closed are left out, so
// a broken page loses no text.
function elements(html, names) {
  const found = [];
  const open = [];
  const tag = /<(\/?)([a-z][a-z\d:-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
  for (const match of html.matchAll(tag)) {
    const name = match[2].toLowerCase();
    if (!names.has(name)) continue;
    if (!match[1]) {
      open.push({ name, tag: match[0], start: match.index });
      continue;
    }
    const at = open.findLastIndex((element) => element.name === name);
    if (at === -1) continue;
    const [element] = open.splice(at, open.length - at);
    found.push({
      ...element,
      closeStart: match.index,
      end: match.index + match[0].length,
      ancestors: open.map((ancestor) => ancestor.name),
    });
  }
  return found;
}

// The attributes of an opening tag, parsed in order, so that text inside
// one attribute's value (title="id='x'") is never read as another attribute.
export function attributes(tag) {
  const result = new Map();
  const list = tag.replace(/^<[a-z][a-z\d:-]*/i, '').replace(/\/?>$/, '');
  for (const [, name, double, single, bare] of list.matchAll(
    /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g,
  )) {
    const key = name.toLowerCase();
    if (!result.has(key)) result.set(key, double ?? single ?? bare ?? '');
  }
  return result;
}

const hasId = (tag, id) => attributes(tag).get('id') === id;
const hasClass = (tag, name) =>
  (attributes(tag).get('class') ?? '').split(/\s+/).includes(name);

// The text nodes of the whole document in order: every run of text between
// two tags, with entities decoded, inner whitespace collapsed, and empty runs
// dropped. Only comments and the contents of script, style, noscript and
// template are left out. XML is compared as this sequence, so text moving from
// one element to another is a change; HTML pages go on to `runningText`.
export function normalizedBody(html) {
  const cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    // textarea and title hold text only: a "<" inside them is not a tag.
    .replace(
      /(<(textarea|title)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi,
      (all, open, name, text, close) =>
        open + text.replace(/</g, '&lt;') + close,
    );
  const nodes = [];
  for (const [index, part] of cleaned
    .split(/(<\/?[a-z!][^"'<>]*(?:(?:"[^"]*"|'[^']*')[^"'<>]*)*>)/gi)
    .entries()) {
    if (index % 2) {
      // Every table cell starts a slot, even an empty one, so text moving
      // into a neighbouring empty cell is a change.
      if (/^<t[dh]\b/i.test(part)) nodes.push('\u0002cell');
      continue;
    }
    // Zero-width characters (U+200B to U+200D, U+FEFF) are editor residue.
    const node = decodeEntities(part)
      .replace(/[\u200b-\u200d\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (node) nodes.push(node);
  }
  return JSON.stringify(nodes);
}

// Registered dynamic parts. Each rule names a site, selects an element and
// gives a pattern for the dynamic text, which is blanked (or rewritten by the
// rule's `replace`). A rule can target a child element within the match. A
// change confined to these parts is `markup-only`.
const day = String.raw`\d{1,2} [A-Z][a-z]+ \d{4}`;
const isoDate = String.raw`\d{4}-\d{2}-\d{2}`;
const dottedDate = String.raw`\d{2}\.\d{2}\.\d{4}`;
const govukSpace = String.raw`(?:\s|&nbsp;|&#160;|&#[xX]0*[aA]0;)+`;
const govukDay = day.replaceAll(' ', govukSpace);
const metadataDefinition = String.raw`<dd\b[^>]*>(?:(?!</?d[dt]\b).)*</dd>`;
const citationAttributes = String.raw`(?: [\w:-]+=(?:"[^"]*"|'[^']*'))*`;
const ecli = String.raw`\[ECLI:DE:BVerwG:[A-Za-z0-9:.]+\]`;
// While a law is not yet classified, OLRC adds ", except for Public Law <n>"
// (or "Public Laws <n> and <n>") after the version line.
const usCodeVersion = String.raw`Public Law \d+-\d+ \([A-Z][a-z]+ \d{1,2}, \d{4}\)(?:, except for Public Laws? \d+-\d+(?:(?:,| and|, and) \d+-\d+)*)?`;
const monthName = String.raw`(?:January|February|March|April|May|June|July|August|September|October|November|December)`;
// bmas.de writes the month of a page date in German or in English, in turn:
// either spelling reads as the month's number.
const bmasMonths = new Map(
  [
    ['Januar', 'January'],
    ['Februar', 'February'],
    ['März', 'March'],
    ['April'],
    ['Mai', 'May'],
    ['Juni', 'June'],
    ['Juli', 'July'],
    ['August'],
    ['September'],
    ['Oktober', 'October'],
    ['November'],
    ['Dezember', 'December'],
  ].flatMap((names, index) => names.map((name) => [name, `${index + 1}`])),
);
// Québec attachments checked separately by bytes: the French score table
// (SRC-278i) and the list of achievements (SRC-273l).
const quebecCheckedPdfs = new Set([
  'https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/TAB_PSTQ_Correspondance_niveaux_francais.pdf',
  'https://cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/LIS_PSTQ_Accomplissements_exceptionnels.pdf',
]);
const renderedElements = [
  // "… is up to date with all changes known to be in force on or before <date>."
  {
    hosts: ['www.legislation.gov.uk'],
    tag: 'p',
    match: (tag) => hasClass(tag, 'intro'),
    pattern: new RegExp(`(?<=in force on or before )${day}`, 'g'),
  },
  // LRC's check date moves independently of the Act's "Updated to" date.
  {
    hosts: ['revisedacts.lawreform.ie'],
    tag: 'p',
    match: (tag) => hasClass(tag, 'banner-up-to-date'),
    pattern: new RegExp(`(?<=as of )${day}(?=, this Act is up to date)`, 'g'),
  },
  // "The United States Code Online is current through Public Law <n> (<date>)"
  // in the site notice, and each section's "Text contains those laws in
  // effect through Public Law <n> (<date>)", each with any "except" clause.
  {
    hosts: ['uscode.house.gov'],
    tag: 'div',
    match: (tag) => hasId(tag, 'notice-banner'),
    pattern: new RegExp(`(?<=current through )${usCodeVersion}`, 'g'),
  },
  {
    hosts: ['uscode.house.gov'],
    tag: 'span',
    match: (tag) => hasClass(tag, 'lawsInEffect'),
    pattern: new RegExp(`(?<=in effect through )${usCodeVersion}`, 'g'),
  },
  // Pagefind search markup in the heading: the hidden filter value.
  {
    hosts: ['uscode.house.gov'],
    tag: 'span',
    match: (tag) =>
      attributes(tag).has('data-pagefind-filter') &&
      /^display:\s*none;?$/i.test(attributes(tag).get('style') ?? ''),
    pattern: /[\s\S]+/g,
  },
  // "Act current to <date> and last amended on <date>": only the consolidation
  // date; the amendment date still counts. File sizes of the full-document
  // downloads; "Date modified".
  {
    hosts: ['laws-lois.justice.gc.ca'],
    tag: 'p',
    match: (tag) => hasId(tag, 'assentedDate'),
    pattern: new RegExp(`(?<=current to )${isoDate}`, 'g'),
  },
  {
    hosts: ['laws-lois.justice.gc.ca'],
    tag: 'span',
    match: (tag) => hasClass(tag, 'fileSize'),
    pattern: /(?<=\[)\d+(?=\s*KB\])/g,
  },
  // Size labels on links to the attachments checked separately by bytes.
  {
    hosts: ['www.quebec.ca'],
    tag: 'a',
    match: (tag, url) => {
      const href = attributes(tag).get('href');
      return (
        href &&
        quebecCheckedPdfs.has(URL.parse(decodeEntities(href), url)?.href)
      );
    },
    child: { tag: 'span', match: (tag) => hasClass(tag, 'infoFichier') },
    pattern: /\b\d+(?:[.,]\d+)?(?=(?:\s|&nbsp;)*(?:Kb|Ko|Mb|Mo)\))/g,
  },
  {
    hosts: ['laws-lois.justice.gc.ca', 'www.canada.ca'],
    tag: 'dl',
    match: (tag) => hasId(tag, 'wb-dtmd'),
    pattern: new RegExp(isoDate, 'g'),
  },
  {
    hosts: ['www.canada.ca'],
    tag: 'gcds-date-modified',
    match: () => true,
    pattern: new RegExp(isoDate, 'g'),
  },
  // Page date in the title's meta line (which also holds format and topic).
  {
    hosts: ['www.bamf.de'],
    tag: 'span',
    match: (tag) => hasClass(tag, 'c-meta'),
    pattern: new RegExp(dottedDate, 'g'),
  },
  // The site-wide pop-up banner, which rotates between announcements.
  {
    hosts: ['www.bamf.de'],
    tag: 'div',
    match: (tag) => hasId(tag, 'infobanner'),
    pattern: /[\s\S]+/g,
  },
  // The page date in <time>: only the language of the month name; the day,
  // the year and the month itself still count.
  {
    hosts: ['www.bmas.de'],
    tag: 'time',
    match: () => true,
    pattern: new RegExp(
      String.raw`\b(?:${[...bmasMonths.keys()].join('|')})\b`,
      'g',
    ),
    replace: (month) => bmasMonths.get(month),
  },
  {
    hosts: ['justica.gov.pt'],
    tag: 'p',
    match: (tag) => hasClass(tag, 'Hero_LastModifiedOnDate'),
    pattern: new RegExp(`(?<=Atualizado em )${dottedDate}`, 'g'),
  },
  // Server clock in the header.
  {
    hosts: ['sede.mjusticia.gob.es'],
    tag: 'div',
    match: (tag) => hasClass(tag, 'date-hour'),
    pattern:
      /(?:lunes|martes|miércoles|jueves|viernes|sábado|domingo), \d{1,2} [a-zé]+ \d{4}|\b\d{1,2}:\d{2}\b/g,
  },
  {
    hosts: ['www.imi.gov.my'],
    tag: 'p',
    match: (tag) => hasClass(tag, 'sfcd-date'),
    pattern:
      /\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Isnin|Selasa|Rabu|Khamis|Jumaat|Sabtu|Ahad) : (?:January|February|March|April|May|June|July|August|September|October|November|December|Januari|Februari|Mac|Mei|Jun|Julai|Ogos|Oktober|Disember) \d{1,2}, \d{4} - \d{1,2}\.\d{2} [ap]m\b/g,
  },
  // USCIS Policy Manual: "Current as of <date>" above each chapter.
  {
    hosts: ['www.uscis.gov'],
    tag: 'span',
    match: (tag) => hasClass(tag, 'current-date__value'),
    pattern: /[A-Z][a-z]+ \d{1,2}, \d{4}/g,
  },
  // irishstatutebook.ie legislation directories: "Updated to <date> (Act
  // No. <n> of <year> and S.I. No. <n> of <year>)", the site-wide
  // consolidation point; the div.outline-lead holding an Act's own title
  // and number still counts.
  {
    hosts: ['www.irishstatutebook.ie'],
    tag: 'div',
    match: (tag) => hasClass(tag, 'outline-lead'),
    text: /Updated to \d/,
    pattern: new RegExp(
      `(?<=Updated to )${day}|(?<=No\\. )\\d+ of \\d{4}`,
      'g',
    ),
  },
  // ISD renewal page, updated weekly: the submission date of each stamp
  // category in the processing table (only cells that are a date and
  // nothing else) and the date of the resubmitted applications queue. The
  // categories and the rest of the sentence still count.
  {
    hosts: ['www.irishimmigration.ie'],
    tag: 'table',
    match: (tag) => hasId(tag, 'tablepress-19'),
    pattern: /^\s*\d{2}\/\d{2}\/\d{2}\s*$/g,
  },
  {
    hosts: ['www.irishimmigration.ie'],
    tag: 'strong',
    match: () => true,
    text: /^\["We are currently processing resubmitted applications received from \d{2}\/\d{2}\/\d{4}\."\]$/,
    pattern: /\d{2}\/\d{2}\/\d{4}/g,
  },
  // bverwg.de decisions: only the citation widget can carry the dynamic
  // "BVerwG-RD" suffix. A list item in the reasons can have the same text.
  {
    hosts: ['www.bverwg.de'],
    tag: 'li',
    match: () => true,
    text: new RegExp(
      String.raw`^\["Zitiervorschlag","BVerwG, [A-Za-z]+ vom ${dottedDate} - \d+ [A-Za-z]+ \d+\.\d+ -(?: BVerwG-RD)?","${ecli}"\]$`,
    ),
    inner: new RegExp(
      String.raw`^<h5>Zitiervorschlag</h5> *<div${citationAttributes} class="text-wrapper"${citationAttributes}> *<p>[^<>]+<span class="inconsolata">${ecli}</span> *</p> *</div>$`,
    ),
    pattern: /(?<= - )BVerwG-RD(?=\s*$)/,
  },
  // GOV.UK manuals: every Statement of Changes moves the "Updated:" date of
  // every page in the Immigration Rules at once. Require exactly three
  // metadata pairs, with a date-and-dash text node only in the last one.
  {
    hosts: ['www.gov.uk'],
    tag: 'dl',
    match: (tag) => hasClass(tag, 'gem-c-metadata__list'),
    // The text alone cannot distinguish organisation names from an extra pair.
    inner: new RegExp(
      String.raw`^<dt\b[^>]*> *From: *</dt> *${metadataDefinition} *<dt\b[^>]*> *Published: *</dt> *${metadataDefinition} *<dt\b[^>]*> *Updated: *</dt> *${metadataDefinition}$`,
    ),
    text: new RegExp(
      String.raw`^\["From:",(?:"(?!${day} -")[^"]+",)+"Published:","${day}","Updated:","${day} -","See all updates"\]$`,
    ),
    pattern: new RegExp(String.raw`^\s*${govukDay}(?=${govukSpace}-\s*$)`),
  },
  // Visitor counters and the site-wide "Last updated".
  {
    hosts: ['www.jpn.gov.my'],
    tag: 'div',
    match: (tag) => hasClass(tag, 'jpn-visitor-stats'),
    // Only text nodes that are a count and nothing else.
    pattern: /^\s*\d[\d,]*\s*$/g,
  },
  // The counter box in the footer: the div.details that holds "Today
  // Visitors" (other div.details hold contact details and stay as text).
  {
    hosts: ['www.mm2h.gov.my'],
    tag: 'div',
    match: (tag) => hasClass(tag, 'details'),
    text: /Today Visitors :/,
    // Only text nodes that are a count and nothing else (the counts sit in
    // their own <span>); the labels, years included, still count.
    pattern: /^\s*\d[\d,]*\s*$/g,
  },
  {
    hosts: ['www.jpn.gov.my'],
    tag: 'span',
    match: (tag) => hasClass(tag, 'jpn-last-updated'),
    pattern: new RegExp(day, 'g'),
  },
  // LOM footer: the servers behind the site separate the footer links with
  // "||" or "|" in turn. Only text nodes that are bars and nothing else.
  {
    hosts: ['lom.agc.gov.my'],
    tag: 'div',
    match: (tag) => hasClass(tag, 'copyright-links'),
    pattern: /^\s*\|+\s*$/g,
  },
  // GOV.UK HTML publications get a "Skip past table <n>" link before each
  // table as their pages are rendered again.
  {
    hosts: ['www.gov.uk'],
    tag: 'a',
    match: (tag) =>
      hasClass(tag, 'gem-c-skip-link') &&
      attributes(tag).get('href')?.startsWith('#table-skip-'),
    pattern: /^\s*Skip past table \d+\s*$/g,
  },
  // SEPE's main menu changes every few weeks; the breadcrumb and the page
  // body, with the IPREM and SMI tables, still count.
  {
    hosts: ['www.sepe.es'],
    tag: 'nav',
    match: (tag) => hasClass(tag, 'se-navmain'),
    pattern: /[\s\S]+/g,
  },
  // INZ visa pages: the processing time in the page header, updated about
  // monthly. Only text that is a duration and nothing else; the label
  // ("80% within") still counts.
  {
    hosts: ['www.immigration.govt.nz'],
    tag: 'li',
    match: (tag) => hasClass(tag, 'hero__visa-attributes-list-item--time'),
    pattern: /^\s*\d+(?:\.\d+)? (?:days?|weeks?|months?)\s*$/g,
  },
  // Québec undertaking pages: the receipt date of the applications under
  // review, updated every few weeks. Only the month, day (with any ordinal
  // suffix, also in its own <sup>) and year in that paragraph.
  {
    hosts: ['www.quebec.ca'],
    tag: 'p',
    match: () => true,
    text: /^\["We are currently reviewing the (?:new )?undertaking applications /,
    pattern: new RegExp(
      String.raw`\b${monthName}\b|\b\d{1,2}(?:st|nd|rd|th)?\b|^(?:st|nd|rd|th)$|\b\d{4}\b`,
      'g',
    ),
  },
];

// Letters and digits in a row are one word, any other sign a word of its own.
const words = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*|\S/gu;

// The year of a copyright notice in text split into words, one node a line:
// "© 2027", "© Crown copyright 2027", "© 1996 - 2027", "2027 © Crown". Only the
// holder's name may stand between the sign and the year, not a full stop. The
// sign can stand in a node of its own, and a range can be split over several.
const copyrightYear =
  /(?<=©[ \n](?:[\p{L}\p{M} ,'’(]{0,40} )?)(?:19|20)\d{2}(?:[ \n][-–](?:[ \n]to)?[ \n](?:(?:19|20)\d{2}|\d{2}(?!.)))?(?!\S)|^(?:19|20)\d{2}(?= ©)/gmu;

// A link that starts or ends inside a word: "15 U.S.C. 77</a>a".
const linkInsideWord =
  /(?<=[\p{L}\p{N}])<\/?a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>(?=[\p{L}\p{N}])/giu;

// A page's text word by word, with only the table cells kept apart: the same
// words split at other tags, such as a citation turned into a link, read the
// same, but two words joined into one do not.
const runningText = (html) =>
  JSON.parse(normalizedBody(html.replace(linkInsideWord, '')))
    .map((node) => node.match(words).join(' '))
    .join('\n')
    .replace(copyrightYear, '')
    .replace(/\s+/g, ' ')
    .trim();

export function normalizedHtml(html, url) {
  const host = url ? new URL(url).hostname : '';
  // Home Affairs keeps most pages' text as JSON in a hidden field and renders
  // it with a script: put every string of that JSON, text or HTML, in the
  // field's place. Some pages have their text in the HTML and no value here.
  if (host === 'immi.homeaffairs.gov.au') {
    html = html.replace(/<input\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, (tag) => {
      const value =
        hasId(tag, 'ctl00_PlaceHolderMain_PageSchemaHiddenField_Input') &&
        attributes(tag).get('value');
      if (!value) return tag;
      const texts = [];
      JSON.parse(decodeEntities(value), (key, item) => {
        if (typeof item === 'string') texts.push(item);
        return item;
      });
      return texts.join('<br>');
    });
  }
  const ranges = [];
  for (const rule of renderedElements) {
    if (!rule.hosts.includes(host)) continue;
    for (const element of elements(html, new Set([rule.tag]))) {
      if (!rule.match(element.tag, url)) continue;
      const markup = html.slice(element.start, element.end);
      if (rule.text && !rule.text.test(normalizedBody(markup))) continue;
      if (
        rule.inner &&
        !rule.inner.test(
          html
            .slice(element.start + element.tag.length, element.closeStart)
            .replace(/\s+/g, ' ')
            .trim(),
        )
      )
        continue;
      if (rule.child) {
        for (const child of elements(markup, new Set([rule.child.tag]))) {
          if (!rule.child.match(child.tag)) continue;
          ranges.push({
            tag: child.tag,
            start: element.start + child.start,
            end: element.start + child.end,
            rule,
          });
        }
      } else {
        ranges.push({ ...element, rule });
      }
    }
  }
  let result = '';
  let at = 0;
  for (const { start, end, tag, rule } of ranges.sort(
    (a, b) => a.start - b.start,
  )) {
    if (start < at) continue;
    // Blank the dynamic part in the element's text, not in its tags.
    const inner = html
      .slice(start + tag.length, end)
      .split(/(<[^>]*>)/)
      .map((part, index) =>
        index % 2 ? part : part.replace(rule.pattern, rule.replace ?? ''),
      )
      .join('');
    result += html.slice(at, start) + tag + inner;
    at = end;
  }
  return runningText(result + html.slice(at));
}

// Decode an HTML page with the encoding it declares for itself: a byte order
// mark, else the HTTP Content-Type header (only for the fetched copy), else
// <meta charset> / <meta http-equiv>, else the site's registered encoding,
// else UTF-8. Undefined when the bytes
// cannot be decoded strictly with it (including unknown encoding names), so
// the caller compares bytes.
// Sites whose pages declare no encoding at all, with the encoding confirmed
// for them. Used only when a page has no BOM, header or <meta charset>.
// www.pgdlisboa.pt: legacy pages without <meta charset>, served with
// "charset=iso-8859-1" (decoded as windows-1252, as browsers do).
const siteEncodings = new Map([['www.pgdlisboa.pt', 'windows-1252']]);

export function decodeHtml(bytes, contentType, url) {
  const declared = (text) => text?.match(/charset\s*=\s*["']?([\w:.-]+)/i)?.[1];
  const bom =
    bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf
      ? 'utf-8'
      : bytes[0] === 0xff && bytes[1] === 0xfe
        ? 'utf-16le'
        : bytes[0] === 0xfe && bytes[1] === 0xff
          ? 'utf-16be'
          : undefined;
  const head = bytes.subarray(0, 4096).toString('latin1');
  const meta = head.match(/<meta\b[^>]*charset[^>]*>/i)?.[0];
  const site = url ? siteEncodings.get(new URL(url).hostname) : undefined;
  const label =
    bom ?? declared(contentType) ?? declared(meta) ?? site ?? 'utf-8';
  try {
    return new TextDecoder(label, { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

export function hansardBody(json) {
  return JSON.parse(json)
    .Items.filter((item) => item.ItemType === 'Contribution')
    .map((item) => item.Value)
    .join('\n');
}

export function writtenQuestionBody(json) {
  const { uin, dateTabled, dateAnswered, questionText, answerText } =
    JSON.parse(json).value;
  if (typeof questionText !== 'string' || typeof answerText !== 'string') {
    throw new Error('Written question JSON has no question or answer text');
  }
  return JSON.stringify({
    uin,
    dateTabled,
    dateAnswered,
    questionText,
    answerText,
  });
}

// GOV.UK Content API: every Statement of Changes bumps `updated_at` and the
// linked manual's `public_updated_at` on every page; everything else counts.
export function govukContentBody(json) {
  const content = JSON.parse(json);
  delete content.updated_at;
  const manual = content.links?.manual;
  if (Array.isArray(manual)) {
    for (const item of manual) {
      if (item !== null && typeof item === 'object') {
        delete item.public_updated_at;
      }
    }
  }
  return JSON.stringify(content);
}

// The second comparison layer when the bytes differ: the content a reader
// sees. Undefined means bytes only (PDF, other XML, other JSON, plain text),
// with just two results, unchanged or changed.
export function normalizerFor(snapshot, url) {
  if (snapshot.endsWith('.json')) {
    if (url.startsWith('https://hansard-api.parliament.uk/')) {
      return hansardBody;
    }
    if (url.startsWith('https://questions-statements-api.parliament.uk/')) {
      return writtenQuestionBody;
    }
    if (url.startsWith('https://www.gov.uk/api/content/')) {
      return govukContentBody;
    }
    return undefined;
  }
  if (/\.html?$/.test(snapshot)) return (html) => normalizedHtml(html, url);
  // Oireachtas reissues a day's written answers with a new publication date
  // and renumbered eIds: compare the text nodes, not the attributes.
  if (
    snapshot.endsWith('.xml') &&
    url.startsWith('https://data.oireachtas.ie/')
  ) {
    return normalizedBody;
  }
  return undefined;
}

function jsonSnapshotUrl(notes) {
  const urls = notes?.match(/https:\/\/[^\s`）)]+/g);
  return urls?.find((url) => {
    const { hostname, pathname } = new URL(url);
    return (
      (hostname === 'hansard-api.parliament.uk' &&
        pathname.endsWith('.json')) ||
      (hostname === 'questions-statements-api.parliament.uk' &&
        pathname.startsWith('/api/writtenquestions/questions/')) ||
      (hostname === 'www.gov.uk' && pathname.startsWith('/api/content/'))
    );
  });
}

// A source whose status column contains `dynamic（…）` is not compared online
// (only the local snapshot and its SHA-256 are checked). When the parenthesis
// names snapshot files, only those are dynamic; otherwise the whole row is.
function dynamicSnapshots(status) {
  const marker = status.match(/dynamic（([^）]*)）/);
  if (!marker) return () => undefined;
  const reason = marker[1].replace(/`policy-sources\/[^`]+`[、，；\s]*/g, '');
  const listed = [...marker[1].matchAll(/`(policy-sources\/[^`]+)`/g)].map(
    ([, snapshot]) => snapshot,
  );
  return (snapshot) =>
    listed.length === 0 || listed.includes(snapshot)
      ? reason.replace(/^[：:]\s*/, '') || 'dynamic'
      : undefined;
}

export function parseRegister(register) {
  const primarySources =
    register.split('## 一级来源')[1]?.split('\n## ')[0] ?? '';
  const noteSections = register.split(/^#{2,3} /m);
  const entries = [];
  for (const row of primarySources.match(/^\| SRC-\d+ \|.*$/gm) ?? []) {
    const columns = row.split('|').map((column) => column.trim());
    const id = columns[1];
    const notes = noteSections.find((section) => section.startsWith(`${id} `));
    const snapshotUrls = new Map(
      Array.from(
        notes?.matchAll(
          /^- `(policy-sources\/[^`]+)` → <(https:\/\/[^>\s]+)>/gm,
        ) ?? [],
        ([, snapshot, url]) => [snapshot, url],
      ),
    );
    const urls = columns[4]?.match(/https:\/\/[^\s；，（）]+/g) ?? [];
    const pdfUrls = urls.filter((url) => url.endsWith('.pdf'));
    const dynamic = dynamicSnapshots(columns[8] ?? '');
    const snapshots = [
      ...columns[7].matchAll(
        // Every snapshot named in the column, with or without a well-formed
        // hash: a missing or malformed hash is a register mismatch, never a
        // silently skipped snapshot.
        /`(policy-sources\/[^`]+)`(?:（sha256 `([^`]*)`）)?/g,
      ),
    ];
    let pdfIndex = 0;
    for (const [index, [, snapshot, expected]] of snapshots.entries()) {
      // Without a notes mapping, the n-th PDF snapshot is the n-th .pdf URL
      // and any other snapshot the URL at its own position.
      let url = snapshotUrls.get(snapshot);
      if (snapshot.endsWith('.pdf')) url ??= pdfUrls[pdfIndex];
      else if (snapshot.endsWith('.json')) url ??= jsonSnapshotUrl(notes);
      if (snapshot.endsWith('.pdf')) pdfIndex++;
      url ??= urls[index];
      entries.push({
        id,
        snapshot,
        expected: expected ?? '',
        url,
        dynamic: dynamic(snapshot),
      });
    }
  }
  return entries;
}

// The table「法规版本核对」: laws registered at a fixed, dated version, whose own
// address never changes. Each row has an official address that shows the latest
// version, a pattern for the version value in the response, and the value when
// the row was last handled.
export function parseVersions(register) {
  const table = register.split('\n## 法规版本核对')[1]?.split('\n## ')[0] ?? '';
  return (table.match(/^\| SRC-.*$/gm) ?? []).map((row) => {
    // "\|" is a "|" inside a cell; the other cells are <address> and `code`.
    const [, id, url, pattern, expected] = row
      .split(/(?<!\\)\|/)
      .map((cell) => cell.trim().replaceAll('\\|', '|'));
    return {
      id,
      url: url.slice(1, -1),
      pattern: pattern.slice(1, -1),
      expected: expected.slice(1, -1),
    };
  });
}

// One short reason per fetch failure, so a site that is down or blocks the
// runner shows up as one group instead of one line per page.
export function failureReason(error) {
  if (error.challenge) return '人机验证页';
  const cause = error.cause ?? error;
  const code = cause.code ?? '';
  const message = cause.message ?? String(cause);
  if (/^HTTP \d+/.test(error.message))
    return error.message.split(' ', 2).join(' ');
  if (code === 'UND_ERR_CONNECT_TIMEOUT' || /Connect Timeout/.test(message)) {
    return 'connect timeout';
  }
  if (cause.name === 'TimeoutError' || /aborted due to timeout/.test(message)) {
    return 'timeout';
  }
  if (/certificate|CERT_|SSL|TLS/i.test(`${code} ${message}`)) {
    return `TLS (${code || message})`;
  }
  if (/NGHTTP2|HTTP\/2/i.test(`${code} ${message}`))
    return 'HTTP/2 stream error';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'DNS';
  // Other socket errors (ECONNRESET, EPERM, ...) without the address.
  if (/^E[A-Z]+$/.test(code)) return code;
  return message || error.message;
}

// The default user agent ("node") is refused by several government sites
// (canada.ca resets the HTTP/2 stream, inclusion.gob.es answers 403). The BOE
// open-data API answers 400 unless XML is asked for by name.
function requestHeaders(snapshot) {
  return {
    'user-agent':
      'Mozilla/5.0 (compatible; immigration-simulator-source-check/1.0)',
    accept: snapshot.endsWith('.xml') ? 'application/xml, */*;q=0.8' : '*/*',
  };
}

// GitHub-hosted runners timed out on the larger PDFs at 30 s: allow 120 s
// and retry once.
async function fetchWithRetry(url, headers) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(120000),
      });
      // AWS WAF answers scripted requests with an empty 202 challenge;
      // Cloudflare's managed challenge answers 403 with `cf-mitigated:
      // challenge` and a challenge page.
      if (response.status !== 200) {
        throw Object.assign(
          new Error(`HTTP ${response.status} ${response.statusText}`),
          {
            finalUrl: response.url,
            challenge:
              response.headers.get('cf-mitigated') === 'challenge' ||
              isChallengePage(await response.text()),
          },
        );
      }
      return response;
    } catch (error) {
      if (attempt > 0 || /^HTTP [24]\d\d/.test(error.message)) throw error;
    }
  }
}

// fam.state.gov is registered with its https address, but port 443 has given
// no answer since December 2026; the same server answers on plain http.
const requestUrl = (url) =>
  url.replace(/^https:(?=\/\/fam\.state\.gov\/)/, 'http:');

async function fetchBytes(url, snapshot) {
  const response = await fetchWithRetry(
    requestUrl(url),
    requestHeaders(snapshot),
  );
  if (
    url.startsWith('https://committees-api.parliament.uk/api/') &&
    new URL(url).pathname.includes('/Document/')
  ) {
    return {
      bytes: Buffer.from((await response.json()).data, 'base64'),
      finalUrl: response.url,
      contentType: undefined,
    };
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  // www.pgdlisboa.pt now and then answers 200 with this line alone, when its
  // own database query failed.
  if (bytes.subarray(0, 15).toString('latin1') === 'A query falhou!') {
    throw new Error('官网数据库查询失败');
  }
  return {
    bytes,
    finalUrl: response.url,
    contentType: response.headers.get('content-type') ?? undefined,
  };
}

// Whether a redirect left the requested page (not just a trailing slash or
// a scheme change).
export function movedTo(url, finalUrl) {
  const page = (value) => {
    const { hostname, pathname } = new URL(value);
    return `${hostname}${pathname.replace(/\/$/, '')}`;
  };
  return finalUrl && page(url) !== page(finalUrl) ? finalUrl : undefined;
}

// A bot-challenge interstitial: its title is a known challenge title, or it
// loads an Incapsula / AWS WAF challenge script or iframe and has no visible
// text at all besides that iframe. Real pages may load the same scripts and
// mention challenge pages or incident IDs in their text.
export function isChallengePage(html) {
  const page = html.replace(/<!--[\s\S]*?-->/g, '');
  const title = decodeEntities(
    page.match(/<title\b[^>]*>([^<]*)<\/title\s*>/i)?.[1] ?? '',
  ).trim();
  if (
    /^(Just a moment\.\.\.|Radware Page|Attention Required! \| Cloudflare)$/.test(
      title,
    )
  ) {
    return true;
  }
  const challengeAsset =
    /<(?:script|iframe)\b[^>]*\ssrc\s*=\s*["'][^"']*(?:_Incapsula_Resource|\/challenge\.js)/i.test(
      page,
    ) || /<script\b[^>]*>[^<]*\bawsWafCookieDomainList\b/i.test(page);
  if (!challengeAsset) return false;
  const text = page
    .replace(/<head\b[\s\S]*?<\/head\s*>/i, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi, '');
  return normalizedBody(text) === '[]';
}

// A 200 response that is not the document: a bot challenge page, or a PDF
// address that no longer starts with the %PDF- magic number (moved, retired,
// or blocked). Reported as a fetch failure, not as a content change.
// movedTo is where a redirect went.
export function blockedResponse(snapshot, local, remote, movedTo) {
  if (
    snapshot.endsWith('.pdf') &&
    remote.subarray(0, 5).toString('latin1') !== '%PDF-'
  ) {
    return movedTo
      ? `响应不是 PDF（跳转到 ${movedTo}）`
      : '响应不是 PDF（未跳转，可能被拦截或地址已改作网页）';
  }
  if (
    /\.html?$/.test(snapshot) &&
    isChallengePage(remote.toString('latin1')) &&
    !isChallengePage(local.toString('latin1'))
  ) {
    return '人机验证页';
  }
  return undefined;
}

// A fetch that threw. 404 and 410 mean the address is gone and has to be
// registered again; keep where a redirect ended.
export function fetchFailure(error, url) {
  const reason = failureReason(error);
  const retired = /^HTTP 4(04|10)$/.test(reason);
  const moved = movedTo(url, error.finalUrl);
  return {
    status: 'failed',
    detail: retired && moved ? `${reason}（跳转到 ${moved}）` : reason,
    retired,
  };
}

// Compare one snapshot with its fetched bytes, in two layers:
// 1. bytes, exactly: equal → unchanged (nothing else is unchanged, not even
//    a line-ending change);
// 2. what a reader sees (the text of a page, Hansard / written question
//    fields): different → changed; equal → markup-only, a warning that the
//    bytes changed while the text did not.
// contentType is the response's Content-Type header (fetched copy only).
export function compare(entry, local, remote, contentType) {
  if (sha256(remote) === entry.expected) {
    return { status: 'unchanged', detail: '原始 hash 一致' };
  }
  const rawChange = `原始 hash 变 (actual ${sha256(remote)})`;
  const normalize = normalizerFor(entry.snapshot, entry.url);
  if (!normalize) return { status: 'changed', detail: rawChange };
  let before = local.toString('utf8');
  let after = remote.toString('utf8');
  if (/\.html?$/.test(entry.snapshot)) {
    before = decodeHtml(local, undefined, entry.url);
    after = decodeHtml(remote, contentType, entry.url);
    if (before === undefined || after === undefined) {
      return {
        status: 'changed',
        detail: `${rawChange}；无法确定页面编码，按字节比较`,
      };
    }
  }
  try {
    before = normalize(before);
    after = normalize(after);
  } catch (error) {
    return { status: 'changed', detail: `无法解析正文：${error.message}` };
  }
  if (before === after) {
    return { status: 'markup-only', detail: '正文一致、标记变化' };
  }
  return {
    status: 'changed',
    detail: `正文变 (normalized sha256 expected ${sha256(before)}, actual ${sha256(after)})`,
  };
}

// The version value is every match of the row's pattern, joined by spaces. No
// match at all is reported like a new version, never as unchanged.
async function checkVersion({ url, pattern, expected }) {
  let fetched;
  try {
    fetched = await fetchBytes(url, '');
  } catch (error) {
    return fetchFailure(error, url);
  }
  const text = decodeHtml(fetched.bytes, fetched.contentType, url) ?? '';
  if (isChallengePage(text)) return { status: 'failed', detail: '人机验证页' };
  const value = text.match(new RegExp(pattern, 'g'))?.join(' ');
  if (value === expected) return { status: 'unchanged', detail: '版本值一致' };
  return {
    status: 'version',
    detail: value
      ? `有新版本：登记值 ${expected}，现值 ${value}`
      : `取不到版本值：正则没有匹配到内容，登记值 ${expected}`,
  };
}

export async function checkEntry(entry, root) {
  if (entry.pattern) return checkVersion(entry);
  if (!/^[a-f0-9]{64}$/.test(entry.expected)) {
    return {
      status: 'register',
      detail: '登记的 sha256 缺失或格式错误（应为 64 位小写十六进制）',
    };
  }
  const path = new URL(entry.snapshot, root);
  if (!existsSync(path)) {
    return { status: 'register', detail: '快照文件不存在' };
  }
  const local = readFileSync(path);
  if (sha256(local) !== entry.expected) {
    return {
      status: 'register',
      detail: `快照 sha256 与登记不符 (snapshot ${sha256(local)})`,
    };
  }
  if (entry.dynamic) return { status: 'dynamic', detail: entry.dynamic };
  if (!entry.url) {
    return { status: 'register', detail: '登记表里找不到该快照的 URL' };
  }
  let fetched;
  try {
    fetched = await fetchBytes(entry.url, entry.snapshot);
  } catch (error) {
    return fetchFailure(error, entry.url);
  }
  // gov.uk redirects a replaced attachment to its new version, so a redirect
  // is not by itself a failure; say where it went so the reader can tell a
  // new version from a retired address.
  const moved = movedTo(entry.url, fetched.finalUrl);
  const blocked = blockedResponse(entry.snapshot, local, fetched.bytes, moved);
  if (blocked) {
    return {
      status: 'failed',
      detail: blocked,
      retired: blocked.startsWith('响应不是 PDF'),
    };
  }
  const result = compare(entry, local, fetched.bytes, fetched.contentType);
  if (result.status === 'changed' && moved) {
    result.detail += `；跳转到 ${moved}`;
  }
  return result;
}

// Check different hosts in parallel and each host's pages one at a time. Law
// version rows are spaced out, and a failed one gets a second try after the
// host's other pages: www.pgdlisboa.pt resets the connection after a few quick
// requests, and now and then its own database query fails.
export async function checkAll(entries, root, concurrency = 6) {
  const results = new Array(entries.length);
  const queues = new Map();
  for (const [index, entry] of entries.entries()) {
    const host = entry.url ? new URL(entry.url).hostname : '';
    if (!queues.has(host)) queues.set(host, []);
    queues.get(host).push(index);
  }
  const pending = [...queues.values()];
  async function worker() {
    while (pending.length) {
      const queue = pending.shift();
      for (const index of queue) {
        const entry = entries[index];
        const again = index in results;
        if (entry.pattern) await pause(2000);
        const result = await checkEntry(entry, root);
        results[index] = result;
        if (entry.pattern && !again && result.status === 'failed')
          queue.push(index);
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

// Report sections in order. Markup-only changes and fetch failures are
// warnings, grouped by site. Fetch failures are split: addresses that are
// gone (404/410, a PDF address now serving a web page) need someone to
// register the new address; the rest are usually transient or site-wide.
const sections = [
  ['version', '法规有新版本，或取不到版本值（见 docs/versioning.md §2.1）'],
  ['changed', '内容变化（需要人工核对，见 docs/versioning.md §2）'],
  ['register', '登记表与快照不一致（需要修正登记或快照）'],
  [
    'markup-only',
    '仅标记变化（告警：正文文字没变，页面标记有变化，按站点抽查）',
  ],
  ['retired', '地址失效（告警，需要人工重新登记地址）'],
  ['failed', '抓取失败（告警，不计入失败）'],
  ['dynamic', '无法自动核对（只做本地一致性检查）'],
];

const section = (result) =>
  result.status === 'failed' && result.retired ? 'retired' : result.status;

const hostOf = (entry) => new URL(entry.url).hostname;

function failureGroups(entries, results, name) {
  const lines = [];
  const groups = new Map();
  for (const [index, entry] of entries.entries()) {
    if (section(results[index]) !== name) continue;
    const key = `${hostOf(entry)} — ${results[index].detail}`;
    if (!groups.has(key)) groups.set(key, { host: hostOf(entry), entries: [] });
    groups.get(key).entries.push(entry);
  }
  for (const [key, group] of groups) {
    const total = entries.filter(
      (entry) => entry.url && hostOf(entry) === group.host,
    ).length;
    const ids = [...new Set(group.entries.map((entry) => entry.id))];
    lines.push(
      `- ${key}：${group.entries.length}/${total} 项（${ids.join('、')}）`,
    );
    if (group.entries.length <= 3) {
      for (const entry of group.entries) lines.push(`  ${entry.url}`);
    }
  }
  return lines;
}

// One line per site with a count; with markupDetails, the snapshots too.
function markupGroups(entries, results, markupDetails) {
  const groups = new Map();
  for (const [index, entry] of entries.entries()) {
    if (results[index].status !== 'markup-only') continue;
    if (!groups.has(hostOf(entry))) groups.set(hostOf(entry), []);
    groups.get(hostOf(entry)).push(entry);
  }
  const lines = [];
  for (const [host, group] of [...groups].sort(
    (a, b) => b[1].length - a[1].length,
  )) {
    const ids = [...new Set(group.map((entry) => entry.id))];
    lines.push(`- ${host}：${group.length} 个快照（${ids.join('、')}）`);
    if (markupDetails) {
      for (const entry of group) {
        lines.push(`  - ${entry.id} ${entry.snapshot}`, `    ${entry.url}`);
      }
    }
  }
  return lines;
}

// Group warnings by site; list every other result per line.
export function report(entries, results, { markupDetails = false } = {}) {
  const counts = {
    unchanged: 0,
    changed: 0,
    version: 0,
    'markup-only': 0,
    register: 0,
    retired: 0,
    failed: 0,
    dynamic: 0,
  };
  for (const result of results) counts[section(result)]++;
  const lines = [];
  for (const [name, title] of sections) {
    if (!counts[name]) continue;
    lines.push('', `## ${title}：${counts[name]}`);
    if (name === 'retired' || name === 'failed') {
      lines.push(...failureGroups(entries, results, name));
      continue;
    }
    if (name === 'markup-only') {
      lines.push(...markupGroups(entries, results, markupDetails));
      continue;
    }
    for (const [index, entry] of entries.entries()) {
      if (results[index].status !== name) continue;
      // A law version row has no snapshot.
      const label = entry.snapshot ? `${entry.id} ${entry.snapshot}` : entry.id;
      lines.push(`- ${label}: ${results[index].detail}`);
      if (name === 'changed' || name === 'version')
        lines.push(`  ${entry.url}`);
    }
  }
  const summary = `Summary: ${counts.unchanged} unchanged / ${counts.changed} changed / ${counts.version} new law version / ${counts['markup-only']} markup-only (warning) / ${counts.register} register mismatch / ${counts.retired + counts.failed} fetch failed (warning; ${counts.retired} retired address) / ${counts.dynamic} dynamic`;
  let exitCode = counts.changed || counts.version || counts.register ? 1 : 0;
  // No source compared online at all (offline, blocked everywhere, or a
  // register with nothing to fetch): the run proves nothing.
  const compared =
    counts.unchanged + counts.changed + counts.version + counts['markup-only'];
  if (compared === 0) {
    lines.push(
      '',
      '没有任何来源完成联网比较：网络不可用、被整体拦截，或登记表里没有可联网核对的来源；本次核对无效。',
    );
    exitCode = 1;
  }
  lines.push('', summary);
  return { text: lines.join('\n').trimStart(), exitCode };
}

async function main() {
  const root = new URL('../../../', import.meta.url);
  if (!existsSync(new URL('policy-sources/', root))) {
    console.error(
      'policy-sources/ not found: clone the private source snapshot repository to policy-sources/ at the repository root first.',
    );
    process.exit(1);
  }
  const register = readFileSync(new URL('docs/SOURCES.md', root), 'utf8');
  const entries = [...parseRegister(register), ...parseVersions(register)];
  const results = await checkAll(entries, root);
  const { text, exitCode } = report(entries, results, {
    markupDetails: process.argv.includes('--markup-details'),
  });
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `# Check sources\n\n${text.replace(/^Summary: .*$/m, '**$&**')}\n`,
    );
  }
  process.exitCode = exitCode;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
