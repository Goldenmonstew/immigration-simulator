import type { SourceRef } from '@uk-immigration/policy-data';
import {
  secondarySources,
  sourceArchiveUrls,
  sourcePages,
  sourceUrls,
} from './sources';

// The INZ manual uses its fragment as the document address.
export function sourceDocumentUrl(url: string) {
  return url.startsWith('https://opmanual.immigration.govt.nz/#/')
    ? url
    : url.split('#', 1)[0];
}

const pageNumber =
  /(?:\b(?:pp?\.?|pages?)\s*([1-9]\d*)\b|第\s*([1-9]\d*)\s*页|\bDruckseite\s+([1-9]\d*)\b)/i;

export function sourceLocatorPage(locator: string) {
  // Some gazette citations give both printed and physical page numbers.
  const physical = /\bPDF\s+pp?\.?\s*([1-9]\d*)\b/i.exec(locator);
  const page = pageNumber.exec(locator);
  return (
    Number(physical?.[1] ?? page?.[1] ?? page?.[2] ?? page?.[3]) || undefined
  );
}

// The path of an absolute URL, read from the string: the iOS app's
// JavaScriptCore has no URL object.
function urlPath(url: string) {
  const rest = url.replace(/^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i, '');
  return rest.split(/[?#]/, 1)[0] || '/';
}

const ecfrApi =
  /^https:\/\/www\.ecfr\.gov\/api\/versioner\/v1\/full\/([\d-]+)\/title-(\d+)\.xml\?(part|section)=(.+)$/;

/**
 * The address a reader opens. The eCFR addresses registered for the snapshots
 * return XML, which a phone shows as one block of text, so this gives the web
 * page of the same day, at the first provision of that part or section the
 * locator cites. A range of sections, or none cited, opens the whole part.
 */
export function readableUrl(url: string, locator = '') {
  const [, date, title, unit, number] = ecfrApi.exec(url) ?? [];
  if (!number) return url;
  const page = `https://www.ecfr.gov/on/${date}/title-${title}`;
  // A section, its paragraphs and whether a range of sections starts there.
  const cited = [
    ...locator.matchAll(/(\d+[a-z]?\.\d+)((?:\(\w+\))*)(–\d)?/g),
  ].find(([, section]) =>
    unit === 'part' ? section.startsWith(`${number}.`) : section === number,
  );
  if (unit === 'part' && (!cited || cited[3])) return `${page}/part-${number}`;
  const [, section = number, paragraphs] = cited ?? [];
  return `${page}/section-${section}${paragraphs ? `#p-${section}${paragraphs}` : ''}`;
}

export function isPdfSource(srcId: string, url: string) {
  const path = urlPath(url);
  return (
    /(?:\.pdf|\/pdf)\/?$/i.test(path) ||
    /\/TXT\/PDF\//i.test(path) ||
    (['SRC-115', 'SRC-850'].includes(srcId) && path === '/pcm/download') ||
    (srcId === 'SRC-323' &&
      path.endsWith('/nota-entrada-en-vigor-ley-8-2021')) ||
    (srcId === 'SRC-343' &&
      path.endsWith(
        '/instruccion-dgsjfp-notarias-declaraciones-nacionalidad-residencia',
      )) ||
    srcId === 'SRC-505' ||
    srcId === 'SRC-658' ||
    (path.startsWith('/doc/') && ['SRC-550', 'SRC-665'].includes(srcId))
  );
}

/** Convert printed gazette pages to physical PDF pages using the registered copies. */
function physicalPage(srcId: string, locator: string, url: string) {
  if (srcId === 'SRC-007' && /^EM\b/.test(locator)) return 13;
  if (srcId === 'SRC-115' && /^第69号(?:\s|$)/.test(locator)) return 7;
  if (srcId === 'SRC-107' && locator === 'Nr. 18c.1.1.5, Druckseite 117')
    return 116;
  if (srcId === 'SRC-107' && locator === 'Nr. 18c.2.1.3 (p117–p118)')
    return 118;
  if (srcId === 'SRC-120' && locator === 'art. 6(11)–(12)') return 3;
  // The Gazette locator can give the range for the whole PSTQ amendment.
  // Open the page where the first cited article starts instead.
  if (srcId === 'SRC-278' && url.endsWith('/2023F/80921.pdf')) {
    const firstArticle =
      /^(?:PSTQ Gazette, |Québec Gazette, PSTQ )arts?\.32\.(1[0-4]|[1-9])\b/.exec(
        locator,
      );
    if (firstArticle) {
      const article = Number(firstArticle[1]);
      return article === 1 ? 3 : article <= 6 ? 4 : 5;
    }
  }
  if (srcId === 'SRC-661' && locator.includes('(Q45)')) return 19;
  const page = sourceLocatorPage(locator);
  if (page === undefined) return undefined;
  if (srcId === 'SRC-411' && locator.includes('Druckseite')) return page + 6;
  if (srcId === 'SRC-491' && page >= 7) return page - 6;
  if (srcId === 'SRC-360' && page === 9379) return 11;
  if (srcId === 'SRC-379' && page === 430) return 2;
  if (srcId === 'SRC-478' && page >= 5717) return page - 5716;
  if (srcId === 'SRC-086' && page >= 4103) return page - 4102;
  if (srcId === 'SRC-087' && url.endsWith('20240100049.pdf') && page >= 1151)
    return page - 1150;
  if (srcId === 'SRC-087' && url.endsWith('20260100017.pdf') && page >= 433)
    return page - 432;
  if (srcId === 'SRC-350' && page >= 2977) return page - 2976;
  if (srcId === 'SRC-350' && page >= 2271) return page - 2270;
  if (srcId === 'SRC-352' && page >= 35507) return page - 35506;
  if (srcId === 'SRC-356' && page >= 16483) return page - 16482;
  if (srcId === 'SRC-375' && page >= 75063) return page - 75062;
  return page;
}

export function sourceLink(
  source: SourceRef,
  urls: Readonly<Record<string, string>>,
) {
  const { srcId, locator } = source;
  const candidates = sourcePages[srcId] ?? [];
  // The 2024 StARModG overview and the PDF are the same enactment.
  let url =
    srcId === 'SRC-105' && locator.startsWith('StARModG Art.')
      ? undefined
      : source.url;
  if (!url && candidates.length) {
    // INZ manual entries are ordered by where the instruction is cited.
    const isInzManual = candidates[0][1].startsWith(
      'https://opmanual.immigration.govt.nz/#/',
    );
    let firstMatch = Infinity;
    for (const [pattern, pageUrl] of candidates) {
      if (!pattern) continue;
      const match = locator.search(pattern);
      if (match < 0 || match >= firstMatch) continue;
      url = pageUrl;
      firstMatch = match;
      if (!isInzManual) break;
    }
  }
  url ??= urls[srcId] ?? sourceUrls[srcId];
  // These Diavgeia endpoints serve the PDFs as attachments.
  if (
    !url ||
    !isPdfSource(srcId, url) ||
    url.includes('#') ||
    ['SRC-550', 'SRC-665'].includes(srcId)
  )
    return url && readableUrl(url, locator);
  const page = physicalPage(srcId, locator, url);
  return page === undefined ? url : `${url}#page=${page}`;
}

/** The archived copy for a link whose official URL no longer works. */
export function archivedLink(url: string) {
  const [original, fragment] = url.split('#', 2);
  const archive = sourceArchiveUrls[original];
  return archive && (fragment ? `${archive}#${fragment}` : archive);
}

/**
 * Each source once, in order: rules put together in one check can cite the
 * same provision. The pages and the app's results both list sources this way.
 */
export function uniqueSources(sources: readonly SourceRef[]) {
  return sources.filter(
    ({ srcId, locator }, index) =>
      sources.findIndex(
        (source) => source.srcId === srcId && source.locator === locator,
      ) === index,
  );
}

/** A cited source with its link resolved, as a result shows it. */
export interface SourceView {
  srcId: string;
  locator: string;
  /** The link to open: the archived copy when the official URL is inactive. */
  url?: string;
  /** The inactive official URL that `url` replaces. */
  officialUrl?: string;
  kind: 'official' | 'archive' | 'secondary';
}

export function sourceView(
  source: SourceRef,
  urls: Readonly<Record<string, string>> = {},
): SourceView {
  const { srcId, locator } = source;
  const link = sourceLink(source, urls);
  const archive = link && archivedLink(link);
  const url = archive || link;
  return {
    srcId,
    locator,
    ...(url && { url }),
    ...(archive && { officialUrl: link }),
    kind:
      archive || url?.startsWith('https://web.archive.org/')
        ? 'archive'
        : secondarySources.has(srcId)
          ? 'secondary'
          : 'official',
  };
}
