import type { CountryResult } from '@uk-immigration/engine';
import { createGame } from '../../game';
import type { GameContentPack } from '../../content-pack';
import { myBalance as b } from './balance';
import { myCharacters, myProfiles } from './characters';
import { myEvents, myHeartEvents, mySystemEvents } from './events';
import * as hooks from './hooks';
import { myNpcs } from './npcs';
import {
  myRules,
  type MyColumn,
  type MyEffect,
  type MyFestival,
  type MyOutcome,
  type MyTimeline,
} from './rules';
import {
  myActions,
  myFestivals,
  myFurnishingNames,
  myItems,
  myNotices,
  myPlaces,
  myRecipes,
} from './town';

export const myGameContent: GameContentPack<
  MyTimeline,
  CountryResult,
  MyEffect,
  MyColumn,
  MyOutcome,
  MyFestival
> = {
  characters: myProfiles,
  loadCharacter: async (id) => hooks.characterOf(id),
  characterOf: hooks.characterOf,
  fishingSpot: { zhCN: '巴尤湖', en: 'Tasik Bayu' },
  harvestSpot: { zhCN: '社区菜园', en: 'the community garden' },
  places: myPlaces,
  actions: myActions,
  informationAction: { id: 'assessment', place: 'council' },
  npcs: myNpcs,
  events: myEvents,
  systemEvents: mySystemEvents,
  heartEvents: myHeartEvents,
  items: myItems,
  recipes: myRecipes,
  festivals: myFestivals,
  notices: myNotices,
  achievements: hooks.myAchievements,
  balance: b,
  rules: myRules,
  endingText: hooks.endingText,
  calendar: hooks.calendar,
  actionAvailable: hooks.actionAvailable,
  actionVenue: hooks.actionVenue,
  actionDetails: hooks.actionDetails,
  beforeAction: hooks.beforeAction,
  afterAction: hooks.afterAction,
  afterActionAwards: hooks.afterActionAwards,
  quarterEffects: (played) => [
    { type: 'stat', key: 'malay', delta: played % 2 ? 0 : -b.malayDecay },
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
} = createGame(myGameContent);
export const characters = myProfiles;
export const { characterOf, isEmployee, renewalNotice, renewalPlace } = hooks;
export const loadCharacter = myGameContent.loadCharacter;
export const places = myPlaces;
export const npcs = myNpcs;
export const items = myItems;
export const recipes = myRecipes;
export const festivals = myFestivals;
export const achievements = hooks.myAchievements;
export { myCharacters, myFurnishingNames, myRules };
export {
  currentPass,
  pathwayOf,
  passExpired,
  quarterWorkday,
  readyToFile,
  requestOn,
  type MyColumn,
  type MyEffect,
  type MyFestival,
  type MyOutcome,
  type MyState,
  type MyTimeline,
} from './rules';
