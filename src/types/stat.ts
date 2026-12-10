/** A stat bonus as the data files publish it, e.g. ATK +3% or HP +5,780. */
export interface Stat {
  stat: string;
  value: number;
  percent: boolean;
}
