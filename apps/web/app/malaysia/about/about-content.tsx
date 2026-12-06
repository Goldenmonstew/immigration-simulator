'use client';

import { AboutPage } from '../../../components/about-page';
import { malaysiaModule } from '../../../lib/malaysia-module';

export default function AboutContent() {
  return <AboutPage country={malaysiaModule} />;
}
