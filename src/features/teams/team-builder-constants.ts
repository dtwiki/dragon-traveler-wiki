export const MAX_ROSTER_SIZE = 6;
export const GRID_SIZE = 9;

export const ROW_COLORS = ['red', 'orange', 'blue'] as const;
export const ROW_STRIP_LABELS = ['Front', 'Middle', 'Back'] as const;
/** The classes that can stand in each row, as `getValidRows` allows. */
export const ROW_CLASS_HINTS = [
  'Guardian · Warrior · Assassin',
  'Warrior · Priest · Mage · Archer · Assassin',
  'Priest · Mage · Archer · Assassin',
] as const;
export const ROW_LABELS = [
  'the front row',
  'the middle row',
  'the back row',
] as const;
