import type { CountryResult } from '@uk-immigration/engine';
import { createGame } from '../../game';
import type { GameContentPack } from '../../content-pack';
import { ieBalance as b } from './balance';
import { ieCharacters, ieProfiles } from './characters';
import { ieEvents, ieSystemEvents } from './events';
import * as hooks from './hooks';
import { ieNpcs } from './npcs';
import {
  ieRules,
  type IeColumn,
  type IeEffect,
  type IeFestival,
  type IeOutcome,
  type IeTimeline,
} from './rules';
import {
  ieActions,
  ieFestivals,
  ieFurnishingNames,
  ieItems,
  ieNotices,
  iePlaces,
  ieRecipes,
} from './town';

export const ieGameContent: GameContentPack<
  IeTimeline,
  CountryResult,
  IeEffect,
  IeColumn,
  IeOutcome,
  IeFestival
> = {
  characters: ieProfiles,
  loadCharacter: async (id) => hooks.characterOf(id),
  characterOf: hooks.characterOf,
  fishingSpot: { zhCN: '运河船闸', en: 'the canal lock' },
  harvestSpot: { zhCN: '社区菜园', en: 'the allotments' },
  places: iePlaces,
  actions: ieActions,
  informationAction: { id: 'assessment', place: 'council' },
  // Dates in the assessment (IRP expiry, time requirements) are read on the
  // day being played.
  dailyEvaluation: true,
  npcs: ieNpcs,
  events: ieEvents,
  systemEvents: ieSystemEvents,
  items: ieItems,
  recipes: ieRecipes,
  festivals: ieFestivals,
  notices: ieNotices,
  achievements: hooks.ieAchievements,
  balance: b,
  rules: ieRules,
  endingText: hooks.endingText,
  calendar: hooks.calendar,
  actionAvailable: hooks.actionAvailable,
  actionDetails: hooks.actionDetails,
  beforeAction: hooks.beforeAction,
  afterAction: hooks.afterAction,
  afterQuarter: hooks.afterQuarter,
  quarterEffects: (played) => [
    { type: 'stat', key: 'english', delta: played % 2 ? 0 : -b.englishDecay },
  ],
  routine: hooks.routine,
  shopStock: hooks.shopStock,
  catchItem: hooks.catchItem,
  ledgerText: hooks.ledgerText,
};

export const {
  newGame,
  activities,
  doActivity,
  enter,
  approachSurprise,
  tick,
  talk,
  gift,
  buy,
  plant,
  cropDaysToMaturity,
  water,
  harvest,
  fish,
  cook,
  eat,
  readMail,
  sleep,
  fastForward,
  mailbox,
  shop,
  townsfolk,
  npcAt,
  peopleAt,
  hearts,
  currentEvent,
  resolve,
  endQuarter,
  progress,
  isOver,
  narrative,
  visaMonthsLeft,
} = createGame(ieGameContent);
export const characters = ieProfiles;
export const {
  characterOf,
  filingMissed,
  lastFilingTime,
  officeTimeLeft,
  renewalOutlook,
} = hooks;
export const loadCharacter = ieGameContent.loadCharacter;
export const places = iePlaces;
export const npcs = ieNpcs;
export const items = ieItems;
export const recipes = ieRecipes;
export const festivals = ieFestivals;
export const achievements = hooks.ieAchievements;
export { ieCharacters, ieFurnishingNames, ieRules };
export {
  assessmentDay,
  awaitingIsdOnly,
  baseFestival,
  columnPathway,
  evaluateIe,
  ieAnswers,
  ieRequest,
  isAbroad,
  isGep,
  pathwayOf,
  renewalOpens,
  type IeAnswers,
  type IeColumn,
  type IeEffect,
  type IeFestival,
  type IeOutcome,
  type IeState,
  type IeTimeline,
} from './rules';
