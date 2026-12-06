'use client';

import { AboutPage } from '../../../components/about-page';
import { ukModule } from '../../../lib/uk-module';

export default function AboutContent() {
  return <AboutPage country={ukModule} />;
}
