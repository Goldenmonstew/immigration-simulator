import type { Metadata } from 'next';
import { t } from '../../../i18n';
import AboutContent from './about-content';

const title = t('about.country.title').replace('{country}', t('gr.name'));
const description = t('about.country.description').replace(
  '{country}',
  t('gr.name'),
);

export const metadata: Metadata = {
  description,
  openGraph: { title, description, type: 'website' },
};

export default function Page() {
  return <AboutContent />;
}
