'use client';

import { AboutPage } from '../../../components/about-page';
import { portugalModule } from '../../../lib/portugal-module';

export default function AboutContent() {
  return <AboutPage country={portugalModule} />;
}
