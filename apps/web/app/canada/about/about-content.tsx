'use client';

import { AboutPage } from '../../../components/about-page';
import { canadaModule } from '../../../lib/canada-module';

export default function AboutContent() {
  return <AboutPage country={canadaModule} />;
}
