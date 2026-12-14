import type { MythicalSummonShardDrop } from '@/features/wiki/banners/types';

/** One outcome of a drop table; `chance` is a fraction of 1. */
export interface DropRate {
  chance: number;
  amount: number;
}

/** Converts mined drops (chance in percent) to drop rates. */
export function toDropRates(drops: MythicalSummonShardDrop[]): DropRate[] {
  return drops.map((drop) => ({
    chance: drop.chance / 100,
    amount: drop.quantity,
  }));
}

export function calculateExpectedValue(rates: DropRate[]): number {
  return rates.reduce((sum, rate) => sum + rate.chance * rate.amount, 0);
}
