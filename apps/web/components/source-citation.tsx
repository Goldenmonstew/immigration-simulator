import type { ReactNode } from 'react';
import { useTranslation } from '../i18n/locale';
import { sourceArchiveUrls } from '../lib/sources';

export function SourceCitation({ url, children }: { url?: string; children: ReactNode }) {
  const { locale } = useTranslation();
  if (!url) return <span>{children}</span>;
  const [original, fragment] = url.split('#', 2);
  const archive = sourceArchiveUrls[original];
  if (archive)
    return (
      <span>
        {children}{' '}
        <a href={fragment ? `${archive}#${fragment}` : archive} target="_blank" rel="noreferrer">
          {locale === 'en' ? 'Official URL unavailable, archived copy' : '官方地址已失效，存档副本'}
        </a>
      </span>
    );
  return <a href={url} target="_blank" rel="noreferrer">{children}</a>;
}
