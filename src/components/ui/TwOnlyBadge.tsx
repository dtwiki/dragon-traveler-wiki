import { memo } from 'react';
import ExplainedBadge from '@/components/ui/ExplainedBadge';
import { TW_ONLY_EXPLANATION } from '@/utils/region';

interface TwOnlyBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Opens the explanation on click; see `ExplainedBadge`. */
  interactive?: boolean;
}

/** Marks an entry that only exists on the TW/CN server so far. */
function TwOnlyBadge({ size = 'sm', interactive = false }: TwOnlyBadgeProps) {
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
