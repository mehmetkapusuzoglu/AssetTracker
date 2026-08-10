import React from 'react';
import Svg, {Circle, Path, Rect} from 'react-native-svg';
import Icon from 'react-native-vector-icons/Feather';
import {getTypeMeta} from '@/types';

type Props = {
  type: string;
  size?: number;
  color?: string;
};

/** Type icons with custom SVGs where Feather lacks a good glyph (gold coin, etc.). */
export function AssetTypeIcon({type, size = 16, color}: Props) {
  const meta = getTypeMeta(type);
  const stroke = color || meta.color;
  const key = type.toLowerCase();

  if (key === 'gold') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth={2} />
        <Circle cx="12" cy="12" r="5.25" stroke={stroke} strokeWidth={1.5} />
        <Circle cx="12" cy="12" r="1.75" fill={stroke} />
      </Svg>
    );
  }

  if (key === 'silver') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="7" stroke={stroke} strokeWidth={2} />
        <Path
          d="M12 9v6M9.5 12h5"
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (key === 'cash') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Rect
          x="3"
          y="6"
          width="18"
          height="12"
          rx="2"
          stroke={stroke}
          strokeWidth={2}
        />
        <Circle cx="12" cy="12" r="2.5" stroke={stroke} strokeWidth={2} />
        <Path
          d="M7 12h.01M17 12h.01"
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return <Icon name={meta.icon as any} size={size} color={stroke} />;
}
