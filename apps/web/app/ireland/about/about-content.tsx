'use client';

import { AboutPage } from '../../../components/about-page';
import { irelandModule } from '../../../lib/ireland-module';

export default function AboutContent() {
  return <AboutPage country={irelandModule} />;
}
