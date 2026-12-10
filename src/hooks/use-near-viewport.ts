import { useCallback, useEffect, useState } from 'react';

/**
 * Reports once an element has come within `rootMargin` of the viewport and
 * stays true afterwards, so callers can defer fetching data for content below
 * the fold without unloading it again when it scrolls away.
 */
export function useNearViewport<T extends Element>(rootMargin = '600px') {
  const [element, setElement] = useState<T | null>(null);
  const [near, setNear] = useState(false);
  const ref = useCallback((node: T | null) => setElement(node), []);

  useEffect(() => {
    if (near || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, near, rootMargin]);

  return { ref, near };
}
