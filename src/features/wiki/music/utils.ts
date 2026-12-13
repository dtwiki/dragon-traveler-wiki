import type { MusicTrack } from './types.ts';

export function matchesMusicSearch(track: MusicTrack, search: string): boolean {
  const query = search.trim().toLocaleLowerCase();
  return (
    !query ||
    [track.name, track.description ?? ''].some((text) =>
      text.toLocaleLowerCase().includes(query),
    )
  );
}

/** Pauses every other audio element, so only one track plays at a time. */
export function pauseOtherAudio(current: HTMLAudioElement): void {
  for (const audio of document.querySelectorAll('audio')) {
    if (audio !== current) audio.pause();
  }
}
