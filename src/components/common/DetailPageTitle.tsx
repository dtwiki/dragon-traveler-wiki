import { useDarkMode } from '@/hooks';
import { formatPageTitle, setPageTitle } from '@/utils/document-head';
import { Title } from '@mantine/core';
import { useEffect, useRef, type ReactNode } from 'react';

export default function DetailPageTitle({ children }: { children: ReactNode }) {
  const isDark = useDarkMode();
  const ref = useRef<HTMLHeadingElement>(null);

  // The breadcrumbs also title the page after their last crumb, which can be
  // shorter than the heading (a gear set's crumb is "Attack", its heading
  // "Attack Set"). This effect runs after theirs on every render, so the
  // document title always matches the heading.
  useEffect(() => {
    const text = ref.current?.textContent?.trim();
    if (text && document.title !== formatPageTitle(text)) setPageTitle(text);
  });

  return (
    <Title
      ref={ref}
      order={1}
      c={isDark ? 'white' : 'dark'}
      fz={{ base: '1.5rem', sm: '2.125rem' }}
      style={{ lineHeight: 1.2, wordBreak: 'break-word' }}
    >
      {children}
    </Title>
  );
}
