import MachineTranslatedBadge from '@/components/ui/MachineTranslatedBadge';
import TwOnlyBadge from '@/components/ui/TwOnlyBadge';

const SIZE_BY_CONTEXT = { list: 'sm', detail: 'lg' } as const;

interface RegionBadgesProps {
  isGlobal?: boolean | null;
  /** Announced global release date of a TW/CN-only entry, if any. */
  globalReleaseDate?: string | null;
  machineTranslated?: boolean | null;
  /** `list` for cards and table rows, `detail` for page heroes. */
  context?: keyof typeof SIZE_BY_CONTEXT;
}

/**
 * Flags entries that are not on the global server yet, and machine-translated
 * text. Global entries show nothing, since global is the default.
 */
export default function RegionBadges({
  isGlobal,
  globalReleaseDate,
  machineTranslated,
  context = 'list',
}: RegionBadgesProps) {
  const size = SIZE_BY_CONTEXT[context];
  const interactive = context === 'detail';
  return (
    <>
      {isGlobal === false && (
        <TwOnlyBadge
          size={size}
          interactive={interactive}
          globalReleaseDate={globalReleaseDate}
        />
      )}
      {machineTranslated && (
        <MachineTranslatedBadge size={size} interactive={interactive} />
      )}
    </>
  );
}
