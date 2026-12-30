'use client';

import type { ReactNode } from 'react';
import { useTranslation } from '../i18n/locale';
import styles from '../app/uk/whatif/whatif.module.css';

/**
 * The questions the date of a comparison asks again (contracts §24), under
 * that date. They are the questionnaire's own.
 */
export function DatedQuestions({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <fieldset className={styles.dated}>
      <legend>{t('whatif.askedAgain')}</legend>
      <p className={styles.hint}>{t('whatif.askedAgainHint')}</p>
      {children}
    </fieldset>
  );
}
