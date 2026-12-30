'use client';

import type { ComponentProps } from 'react';
import {
  MachineQuestions,
  type MachineTexts,
} from '../../canada/simulate/fields';

// The Japan questionnaire's own words around the questions.
const texts: MachineTexts = {
  choose: 'jp.form.choose',
  unknown: 'jp.form.unknown',
  add: 'jp.form.add',
  remove: 'jp.form.remove',
  noRecords: 'jp.form.noRecords',
  resetRecords: 'jp.form.resetRecords',
  emptyConfirmed: 'jp.form.emptyConfirmed',
};

export const JapanQuestions = (
  props: Omit<ComponentProps<typeof MachineQuestions>, 'texts'>,
) => <MachineQuestions {...props} texts={texts} />;
