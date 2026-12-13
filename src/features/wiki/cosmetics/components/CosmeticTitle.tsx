import { getTitleLayers } from '@/assets';
import SafeImage from '@/components/ui/SafeImage';
import { Box } from '@mantine/core';
import { useMemo } from 'react';
import { cosmeticTitleHeight, TITLE_LAYOUT as T } from '../layout';
import { parseTitleText, titlePlainText } from '../utils';

interface CosmeticTitleProps {
  slug: string;
  titleText: string;
  /** Rendered width in pixels; the height follows the prefab's ratio. */
  width: number;
}

/** A player title as the game draws it: plate, icon and coloured label. */
export default function CosmeticTitle({
  slug,
  titleText,
  width,
}: CosmeticTitleProps) {
  const scale = width / T.width;
  const layers = getTitleLayers(slug);
  const segments = useMemo(() => parseTitleText(titleText), [titleText]);
  const label = useMemo(() => titlePlainText(titleText), [titleText]);
  const fontUnits = Math.min(
    T.maxFontUnits,
    T.label.width / (Math.max(label.length, 1) * T.glyphWidthRatio),
  );
  const px = (units: number) => units * scale;

  return (
    <Box
      role="img"
      aria-label={label}
      pos="relative"
      w={width}
      h={cosmeticTitleHeight(width)}
      style={{ flexShrink: 0 }}
    >
      <SafeImage
        src={layers.base}
        alt=""
        placeholder={false}
        w={px(T.plate.width)}
        h={px(T.plate.height)}
        fit="fill"
        loading="lazy"
        style={{
          position: 'absolute',
          left: px(T.centerX - T.plate.width / 2),
          top: px(T.centerY - T.plate.height / 2),
        }}
      />
      <SafeImage
        src={layers.icon}
        alt=""
        placeholder={false}
        w={px(T.icon.size)}
        h={px(T.icon.size)}
        fit="contain"
        loading="lazy"
        style={{
          position: 'absolute',
          left: px(T.centerX + T.icon.offsetX - T.icon.size / 2),
          top: px(T.centerY - T.icon.size / 2),
        }}
      />
      <Box
        aria-hidden
        style={{
          position: 'absolute',
          left: px(T.centerX + T.label.offsetX - T.label.width / 2),
          top: px(T.centerY + T.label.offsetY - T.label.height / 2),
          width: px(T.label.width),
          height: px(T.label.height),
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: px(fontUnits),
          fontWeight: 700,
          lineHeight: 1,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
        }}
      >
        {segments.map((segment, index) => (
          <span key={index} style={{ color: segment.color }}>
            {segment.text}
          </span>
        ))}
      </Box>
    </Box>
  );
}
