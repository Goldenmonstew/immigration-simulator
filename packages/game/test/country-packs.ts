/// <reference types="node" />

import { readFileSync } from 'node:fs';
import type { GameContentPack } from '../src';

// Every country pack but the UK's (the package root), read from the package
// exports, so a new pack joins the tests that use this without a list to edit.
const { exports } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { exports: Record<string, string> };
export const countries = Object.values(exports).flatMap(
  (file) => /^\.\/src\/packs\/(\w+)\/index\.ts$/.exec(file)?.[1] ?? [],
);

export const loadPack = async (
  country: string,
): Promise<GameContentPack<unknown, unknown>> =>
  (await import(`../src/packs/${country}/index.ts`))[`${country}GameContent`];
