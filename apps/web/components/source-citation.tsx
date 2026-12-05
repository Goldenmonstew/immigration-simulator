import type { ReactNode } from 'react';
import { useTranslation } from '../i18n/locale';
import { archivedLink } from '../lib/source-link';

export function SourceCitation({ url, children }: { url?: string; children: ReactNode }) {
  const { locale } = useTranslation();
  if (!url) return <span>{children}</span>;
  const archive = archivedLink(url);
  if (archive)
    return (
      <span>
        {children}{' '}
        <a href={archive} target="_blank" rel="noreferrer">
          {locale === 'en' ? 'Official URL unavailable, archived copy' : '官方地址已失效，存档副本'}
        </a>
      </span>
    );
  return <a href={url} target="_blank" rel="noreferrer">{children}</a>;
}
