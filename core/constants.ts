export const MASTERY_THRESHOLD = 0.95;

export const SUCCESS_BAND = { min: 0.75, max: 0.85 } as const;

export const BKT_DEFAULTS = {
  pInit: 0.2,
  pTransit: 0.15,
  pSlip: 0.1,
  pGuess: 0.2,
} as const;

export const SM2_DEFAULTS = {
  initialEase: 2.5,
  minEase: 1.3,
  firstIntervalDays: 1,
  secondIntervalDays: 6,
} as const;
