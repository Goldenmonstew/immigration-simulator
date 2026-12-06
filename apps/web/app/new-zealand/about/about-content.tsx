'use client';

import { AboutPage } from '../../../components/about-page';
import { newZealandModule } from '../../../lib/new-zealand-module';

export default function AboutContent() {
  return <AboutPage country={newZealandModule} />;
}
