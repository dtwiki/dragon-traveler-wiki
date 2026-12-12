import { memo } from 'react';
import ExplainedBadge from '@/components/ui/ExplainedBadge';

const EXPLANATION =
  'Unofficial machine translation from the TW client. It will be replaced by official English when this releases globally.';

interface MachineTranslatedBadgeProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Opens the explanation on click; see `ExplainedBadge`. */
  interactive?: boolean;
}

function MachineTranslatedBadge({
  size = 'sm',
  interactive = false,
}: MachineTranslatedBadgeProps) {
  return (
    <ExplainedBadge
      label="Machine-translated"
      explanation={EXPLANATION}
      color="yellow"
      size={size}
      interactive={interactive}
    />
  );
}

export default memo(MachineTranslatedBadge);
