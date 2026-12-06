import type { Metadata } from 'next';
import { t } from '../../i18n';
import { ProgressPage } from '../../components/progress-page';

export const metadata: Metadata = {
  description: t('progress.intro'),
  openGraph: {
    title: t('site.progress'),
    description: t('progress.intro'),
    type: 'website',
  },
};

export default function Page() {
  return <ProgressPage />;
}
