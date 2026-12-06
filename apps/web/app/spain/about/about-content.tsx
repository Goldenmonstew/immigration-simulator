'use client';

import { AboutPage } from '../../../components/about-page';
import { spainModule } from '../../../lib/spain-module';

export default function AboutContent() {
  return <AboutPage country={spainModule} />;
}
