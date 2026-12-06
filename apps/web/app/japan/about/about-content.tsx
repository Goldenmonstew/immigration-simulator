'use client';

import { AboutPage } from '../../../components/about-page';
import { japanModule } from '../../../lib/japan-module';

export default function AboutContent() {
  return <AboutPage country={japanModule} />;
}
