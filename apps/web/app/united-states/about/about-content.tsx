'use client';

import { AboutPage } from '../../../components/about-page';
import { unitedStatesModule } from '../../../lib/united-states-module';

export default function AboutContent() {
  return <AboutPage country={unitedStatesModule} />;
}
