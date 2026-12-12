import { Anchor, Stack, Text } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

interface ExpandableTextProps {
  children: ReactNode;
  size?: string;
  ta?: React.CSSProperties['textAlign'];
  /** Lines shown while collapsed. */
  lines?: number;
  dimmed?: boolean;
  style?: CSSProperties;
}

export default function ExpandableText({
  children,
  size = 'sm',
  ta,
  lines = 2,
  dimmed = true,
  style,
}: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [isClamped, setIsClamped] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!expanded && ref.current) {
      setIsClamped(ref.current.scrollHeight > ref.current.clientHeight);
    }
  }, [children, expanded, lines]);

  return (
    <Stack gap={2}>
      <Text
        ref={ref}
        size={size}
        c={dimmed ? 'dimmed' : undefined}
        lineClamp={expanded ? undefined : lines}
        ta={ta}
        style={style}
      >
        {children}
      </Text>
      {(isClamped || expanded) && (
        <Anchor
          component="button"
          type="button"
          size="xs"
          ta={ta ?? 'left'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.nativeEvent.stopImmediatePropagation();
            setExpanded((v) => !v);
          }}
        >
          {expanded ? 'Show less' : 'Show more'}
        </Anchor>
      )}
    </Stack>
  );
}
