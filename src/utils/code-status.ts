import type { Code } from '@/features/wiki/codes/types';

type MaybeCodeStatus = Pick<Code, 'active'> | null | undefined;

export function isCodeActive(code: MaybeCodeStatus): boolean {
  return code?.active !== false;
}

export function isCodeExpired(code: MaybeCodeStatus): boolean {
  return !isCodeActive(code);
}
