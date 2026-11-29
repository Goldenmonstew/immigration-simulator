import { defaultBalance } from '../../default-balance';

// 游戏设定，不是政策数字。All values here are fictional game balancing in
// ringgit. Policy figures (passes, fees, referees) come from policy-data.
export const myBalance = {
  ...defaultBalance,
  // No winter near Kuala Lumpur: hot all year, wettest in the monsoon
  // transitions (spring and autumn), never snow.
  weatherWeights: {
    1: [40, 30, 30, 0],
    2: [30, 25, 45, 0],
    3: [50, 25, 25, 0],
    4: [30, 25, 45, 0],
  } as Record<1 | 2 | 3 | 4, number[]>,
  livingCosts: 27_000,
  householdCostContribution: { spouse: 5_000 } as Record<string, number>,
  /** Annual pay the household lives on besides the assessed salary. */
  householdIncome: { spouse: 93_600 } as Record<string, number>,
  livingCostAnnualIncrease: 600,
  rentRisePerQuarter: 450,
  cheapHousingSaving: 1_500,
  plotAnnualRent: 60,
  housingDeposit: 5_000,
  housingMoveCost: 800,
  housingRent: 3_600,
  lifestyleReserve: { ep: 20_000, spouse: 12_000 } as Record<string, number>,
  furnishings: {
    'reading-chair': { price: 450, mood: 1, health: 1 },
    'warm-curtains': { price: 120, mood: 1, health: 0 },
    'desk-lamp': { price: 90, mood: 0, health: 1 },
  } as Record<string, { price: number; mood: number; health: number }>,
  prices: {
    seed: 3,
    produce: 2,
    milo: 4,
    kuih: 3,
    tarts: 25,
    flowers: 15,
    festival: 8,
  },
  food: {
    cropMood: 1,
    cropHealth: 1,
    fishHealth: 2,
    teaMood: 2,
    sweetMood: 3,
    mealMood: 4,
    mealHealth: 4,
  },
  cropDays: 3,
  recipeMinutes: 40,
  workMoney: 450,
  workCareer: 3,
  overtimeMoney: 350,
  overtimeCareer: 3,
  overtimeMood: -4,
  overtimeHealth: -3,
  classCost: 20,
  classMalay: 3,
  studyMalay: 1,
  malayDecay: 1,
  /** In-game readiness for the community Malay conversation test. */
  malayTestScore: 50,
  restMood: 3,
  restHealth: 4,
  napMood: 2,
  napHealth: 2,
  gpCost: 40,
  gpHealth: 6,
  relaxCost: 12,
  relaxMood: 3,
  coffeeCost: 6,
  coffeeMood: 2,
  footballMood: 3,
  benchMood: 2,
  boardMood: 1,
  clubFee: 120,
  festivalMood: 3,
  festivalStart: 600,
  /** New Year's Eve: the countdown can be joined from 21:00 until midnight. */
  newYearStart: 1260,
  marketStroll: 4,
  travelMood: 14,
  travelCostPerMonth: 5_000,
  fishingJunkChance: 0.12,
  routineMoodTarget: 72,
  routineHealthTarget: 68,
  /** Tax left to pay after monthly payroll deductions, per year. */
  taxBalance: { ep: 900, spouse: 0 } as Record<string, number>,
  /**
   * Months before expiry when the game starts reminding about a renewal, and
   * the spouse pass's filing window, which no source sets (game setting).
   */
  renewalWindowMonths: 6,
  routineEventMoneyLimit: 1_500,
};
