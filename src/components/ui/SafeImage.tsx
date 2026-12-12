import type { ImageProps } from '@mantine/core';
import { Box, Image } from '@mantine/core';
import { useState, type SyntheticEvent } from 'react';
import { IoImageOutline } from 'react-icons/io5';
import { useAssetAvailability } from '@/hooks/use-asset-manifest';

export interface SafeImageProps extends ImageProps {
  alt?: string;
  fallbackSrc?: string;
  loading?: 'lazy' | 'eager';
  onLoad?: (event: SyntheticEvent<HTMLImageElement, Event>) => void;
  /**
   * Show the shared missing-image placeholder, at the image's size, when the
   * file is not published or fails to load. Turn it off for overlaid layers and
   * inline icons, which should simply disappear.
   */
  placeholder?: boolean;
}

function placeholderIconSize(...sides: unknown[]): number {
  const numeric = sides.filter(
    (side): side is number => typeof side === 'number',
  );
  if (numeric.length === 0) return 20;
  return Math.min(40, Math.max(10, Math.round(Math.min(...numeric) * 0.4)));
}

/**
 * An image that is never requested unless the asset manifest lists it, and
 * that shows one shared placeholder instead of a broken image.
 */
export default function SafeImage({
  src,
  alt,
  fallbackSrc,
  loading,
  className,
  onLoad,
  onError,
  placeholder = true,
  ...props
}: SafeImageProps) {
  const [displaySrc, setDisplaySrc] = useState(src);
  const [isLoading, setIsLoading] = useState(Boolean(src));
  const [failed, setFailed] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(src);
  if (src !== loadedSrc) {
    setLoadedSrc(src);
    setDisplaySrc(src);
    setIsLoading(Boolean(src));
    setFailed(false);
  }

  const availability = useAssetAvailability(displaySrc);
  const fallbackAvailability = useAssetAvailability(fallbackSrc);
  const useFallback =
    availability === 'missing' &&
    Boolean(fallbackSrc) &&
    displaySrc !== fallbackSrc;
  const shownSrc = useFallback ? fallbackSrc : displaySrc;
  const shownAvailability = useFallback ? fallbackAvailability : availability;

  if (!src) return null;

  const pending = shownAvailability === 'pending';
  if (pending || shownAvailability === 'missing' || failed || !shownSrc) {
    const { w, h, mah, radius, style } = props;
    if (!pending && (!placeholder || h === undefined)) return null;
    const width = w ?? h;
    return (
      <Box
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        aria-busy={pending || undefined}
        className={[
          className,
          pending ? 'dt-safe-media--loading' : 'dt-safe-media--missing',
        ]
          .filter(Boolean)
          .join(' ')}
        w={width}
        h={h}
        mah={mah}
        bdrs={radius}
        style={style}
      >
        {!pending && (
          <IoImageOutline aria-hidden size={placeholderIconSize(width, h)} />
        )}
      </Box>
    );
  }

  return (
    <Image
      src={shownSrc}
      alt={alt}
      loading={loading}
      aria-busy={isLoading || undefined}
      className={[className, isLoading ? 'dt-safe-media--loading' : '']
        .filter(Boolean)
        .join(' ')}
      onLoad={(event: SyntheticEvent<HTMLImageElement, Event>) => {
        setIsLoading(false);
        onLoad?.(event);
      }}
      onError={(event: SyntheticEvent<HTMLImageElement, Event>) => {
        onError?.(event);
        if (fallbackSrc && shownSrc !== fallbackSrc) {
          setIsLoading(true);
          setDisplaySrc(fallbackSrc);
          return;
        }
        setIsLoading(false);
        setFailed(true);
      }}
      {...props}
    />
  );
}
