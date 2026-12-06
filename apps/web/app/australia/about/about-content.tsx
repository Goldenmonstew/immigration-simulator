'use client';

import { AboutPage } from '../../../components/about-page';
import { australiaModule } from '../../../lib/australia-module';

export default function AboutContent() {
  return <AboutPage country={australiaModule} />;
}
