import React from 'react';
import { Platform } from 'react-native';
import { WebAmbient } from './WebAmbient';

// Lớp hiệu ứng nền của bộ màu (Snow: tuyết rơi, Sakura: hoa rơi, Green: lá rơi, Ocean, Latte, Meteor, Starry, Aurora, Smoke).
// Native dùng Skia, web dùng HTML5 Canvas nhẹ máy.
const impl = Platform.OS === 'web' ? null : (require('../theme/effects/Ambient') as typeof import('../theme/effects/Ambient'));

export function AmbientEffect({ paused }: { paused?: boolean }) {
  if (Platform.OS === 'web') return <WebAmbient paused={paused} />;
  if (!impl) return null;
  // Cảnh nền đứng yên (Sakura, Mưa sao băng) + phần chuyển động
  return (
    <>
      <impl.ThemeScene />
      <impl.AmbientEffect paused={paused} />
    </>
  );
}
