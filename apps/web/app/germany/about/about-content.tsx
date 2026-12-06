'use client';

import { AboutPage } from '../../../components/about-page';
import { germanyModule } from '../../../lib/germany-module';

export default function AboutContent() {
  return <AboutPage country={germanyModule} />;
}
