import { memo } from 'react';
import ExplainedBadge from '@/components/ui/ExplainedBadge';
import {
  comingToGlobalExplanation,
  getRegionStatus,
  TW_ONLY_EXPLANATION,
} from '@/utils/region';

interface TwOnlyBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Opens the explanation on click; see `ExplainedBadge`. */
  interactive?: boolean;
  /** Announced global release date; turns the badge into "Coming to Global". */
  globalReleaseDate?: string | null;
}

/**
 * Marks an entry that only exists on the TW/CN server so far, or that is
 * scheduled for the global server when `globalReleaseDate` is given.
 */
function TwOnlyBadge({
  size = 'sm',
  interactive = false,
  globalReleaseDate,
}: TwOnlyBadgeProps) {
  if (
    globalReleaseDate &&
    getRegionStatus(false, globalReleaseDate) === 'coming-to-global'
  ) {
    return (
      <ExplainedBadge
        label="Coming to Global"
        explanation={comingToGlobalExplanation(globalReleaseDate)}
        color="blue"
        size={size}
        interactive={interactive}
      />
    );
  }
  return (
    <ExplainedBadge
      label="TW / CN"
      explanation={TW_ONLY_EXPLANATION}
      color="gray"
      size={size}
      interactive={interactive}
    />
  );
}

export default memo(TwOnlyBadge);
