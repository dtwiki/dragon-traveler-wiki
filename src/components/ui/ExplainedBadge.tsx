import { Badge, Popover, Text, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { memo } from 'react';
import { TAG_BADGE_STYLE } from '@/constants/styles';

export interface ExplainedBadgeProps {
  label: string;
  explanation: string;
  color: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /**
   * Opens the explanation on click, tap or keyboard. Leave off inside links,
   * such as list cards, where a nested button is not allowed; those keep a
   * hover tooltip.
   */
  interactive?: boolean;
}

/** A badge whose meaning is explained in a tooltip, or a popover on detail pages. */
function ExplainedBadge({
  label,
  explanation,
  color,
  size = 'sm',
  interactive = false,
}: ExplainedBadgeProps) {
  if (interactive) {
    return (
      <ExplainedBadgePopover
        label={label}
        explanation={explanation}
        color={color}
        size={size}
      />
    );
  }

  return (
    <Tooltip label={explanation} multiline maw={260} withArrow>
      <Badge variant="light" size={size} color={color} style={TAG_BADGE_STYLE}>
        {label}
      </Badge>
    </Tooltip>
  );
}

function ExplainedBadgePopover({
  label,
  explanation,
  color,
  size,
}: Required<Omit<ExplainedBadgeProps, 'interactive'>>) {
  const [opened, { toggle, close }] = useDisclosure(false);
  return (
    <Popover
      opened={opened}
      onDismiss={close}
      width={260}
      withArrow
      shadow="md"
      position="bottom"
    >
      <Popover.Target>
        <Badge
          component="button"
          type="button"
          variant="light"
          size={size}
          color={color}
          style={{ ...TAG_BADGE_STYLE, cursor: 'pointer' }}
          aria-expanded={opened}
          onClick={toggle}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
        >
          {label}
        </Badge>
      </Popover.Target>
      <Popover.Dropdown>
        <Text size="sm">{explanation}</Text>
      </Popover.Dropdown>
    </Popover>
  );
}

export default memo(ExplainedBadge);
