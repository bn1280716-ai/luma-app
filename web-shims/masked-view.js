import React from 'react';
import { View } from 'react-native';

function gradientFromMask(el) {
  if (!el || !el.props || !Array.isArray(el.props.colors) || !el.props.colors.length) return null;
  const { colors, locations, start, end } = el.props;
  let dir = 'to bottom';
  if (start && end) {
    const dx = (end.x ?? 0) - (start.x ?? 0);
    const dy = (end.y ?? 1) - (start.y ?? 0);
    if (Math.abs(dx) > Math.abs(dy)) dir = dx >= 0 ? 'to right' : 'to left';
    else dir = dy >= 0 ? 'to bottom' : 'to top';
  }
  const stops = colors.map((c, i) => {
    const loc = Array.isArray(locations) && typeof locations[i] === 'number'
      ? ` ${(locations[i] * 100).toFixed(1)}%`
      : '';
    return `${c}${loc}`;
  });
  return `linear-gradient(${dir}, ${stops.join(', ')})`;
}

export default function MaskedView({ maskElement, style, children, ...rest }) {
  const mask = gradientFromMask(maskElement);
  const maskStyle = mask ? { WebkitMaskImage: mask, maskImage: mask } : null;
  return React.createElement(View, { ...rest, style: [style, maskStyle] }, children);
}
