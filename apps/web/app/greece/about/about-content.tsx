'use client';

import { AboutPage } from '../../../components/about-page';
import { greeceModule } from '../../../lib/greece-module';

export default function AboutContent() {
  return <AboutPage country={greeceModule} />;
}
