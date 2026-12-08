import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { AmbientPresetId } from '../theme/presets';

const SUPPORTED = new Set<string>(['snow', 'green', 'ocean', 'latte', 'sakura', 'meteor', 'starry', 'aurora', 'smoke']);

// Lightweight deterministic PRNG so particle distribution looks balanced from frame 0
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawSnowflake(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    ctx.moveTo(0, 0);
    ctx.lineTo(x, y);
    if (r > 5) {
      const bx = Math.cos(a) * r * 0.58;
      const by = Math.sin(a) * r * 0.58;
      const bl = r * 0.28;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.65) * bl, by + Math.sin(a + 0.65) * bl);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.65) * bl, by + Math.sin(a - 0.65) * bl);
    }
  }
  ctx.stroke();
}

function drawPetal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.9, -r * 0.55, r * 0.85, r * 0.65, 0, r);
  ctx.bezierCurveTo(-r * 0.85, r * 0.65, -r * 0.9, -r * 0.55, 0, -r);
  ctx.fill();
}

function drawLeaf(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.15);
  ctx.quadraticCurveTo(r * 0.95, -r * 0.15, 0, r * 1.15);
  ctx.quadraticCurveTo(-r * 0.95, -r * 0.15, 0, -r * 1.15);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.85);
  ctx.lineTo(0, r * 0.95);
  ctx.stroke();
}

function drawBean(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.68, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.78);
  ctx.bezierCurveTo(r * 0.22, -r * 0.25, -r * 0.22, r * 0.25, 0, r * 0.78);
  ctx.stroke();
}

function drawFish(ctx: CanvasRenderingContext2D, r: number, dir: number) {
  ctx.save();
  ctx.scale(dir, 1);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.3, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-r * 1.15, 0);
  ctx.lineTo(-r * 2.05, -r * 0.58);
  ctx.lineTo(-r * 1.85, 0);
  ctx.lineTo(-r * 2.05, r * 0.58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function WebAmbient({ paused }: { paused?: boolean }) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const preset = theme.preset;
  const onMedia = theme.background.type !== 'preset' && !!theme.background.uri;
  const isAmbient =
    Platform.OS === 'web' &&
    theme.style !== 'pop' &&
    SUPPORTED.has(preset) &&
    !!theme.effects.ambient[preset as AmbientPresetId] &&
    !(preset === 'smoke' && onMedia);

  useEffect(() => {
    if (!isAmbient || paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = window.innerWidth;
    let H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rand = rng(preset.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const count = preset === 'starry' || preset === 'meteor' ? 68 : preset === 'aurora' || preset === 'smoke' ? 5 : 34;

    const items = Array.from({ length: count }, (_, i) => ({
      x: rand() * W,
      y: rand() * H,
      r:
        preset === 'snow'
          ? 2.2 + rand() * 5.8
          : preset === 'sakura'
            ? 5 + rand() * 6.5
            : preset === 'green'
              ? 6 + rand() * 7
              : preset === 'latte'
                ? 5.5 + rand() * 6
                : preset === 'ocean'
                  ? i < 5
                    ? 9 + rand() * 7
                    : 2.5 + rand() * 6.5
                  : 0.9 + rand() * 2.1,
      vx: (rand() - 0.5) * 26,
      vy: 18 + rand() * 38,
      phase: rand() * Math.PI * 2,
      spin: (rand() - 0.5) * 1.4,
      alpha: 0.28 + rand() * 0.55,
      colorIdx: Math.floor(rand() * 4),
      dir: rand() > 0.5 ? 1 : -1,
    }));

    const meteors = Array.from({ length: 4 }, (_, i) => ({
      t0: i * 1.8 + rand() * 1.2,
      period: 4.5 + rand() * 3.5,
      x: (0.25 + rand() * 0.75) * W,
      y: rand() * H * 0.42,
      len: 95 + rand() * 110,
      speed: 520 + rand() * 260,
    }));

    const SAKURA_PAL = ['#FFB7CE', '#FF99B8', '#FFD6E5', '#F472B6'];
    const LEAF_PAL = ['#22C55E', '#4ADE80', '#16A34A', '#86EFAC'];
    const BEAN_PAL = ['#6F4E37', '#8B5E3C', '#5C3D28', '#A67B5B'];
    const FISH_PAL = ['rgba(56,189,248,0.28)', 'rgba(125,211,252,0.24)', 'rgba(14,165,233,0.26)', 'rgba(186,230,253,0.22)'];
    const AURORA_PAL = ['rgba(30,215,96,0.20)', 'rgba(56,189,248,0.18)', 'rgba(168,85,247,0.16)', 'rgba(20,184,166,0.18)', 'rgba(99,102,241,0.14)'];
    const SMOKE_PAL = ['rgba(139,92,246,0.16)', 'rgba(56,189,248,0.14)', 'rgba(236,72,153,0.13)', 'rgba(30,215,96,0.12)', 'rgba(148,163,184,0.12)'];

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, W, H);

      if (preset === 'snow') {
        const col = onMedia ? '#FFFFFF' : '#7F9FC4';
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        for (const p of items) {
          p.y += p.vy * dt;
          p.x += (Math.sin(elapsed * 1.1 + p.phase) * 22 + p.vx * 0.25) * dt;
          if (p.y > H + 16) { p.y = -16; p.x = rand() * W; }
          if (p.x < -16) p.x = W + 16;
          if (p.x > W + 16) p.x = -16;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          if (p.r > 4.2) {
            ctx.rotate(elapsed * p.spin + p.phase);
            drawSnowflake(ctx, p.r);
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      } else if (preset === 'sakura') {
        for (const p of items) {
          p.y += p.vy * 0.9 * dt;
          p.x += (Math.sin(elapsed * 1.4 + p.phase) * 32 - 14) * dt;
          if (p.y > H + 20) { p.y = -20; p.x = rand() * (W + 80); }
          if (p.x < -24) p.x = W + 24;
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.9;
          ctx.fillStyle = SAKURA_PAL[p.colorIdx];
          ctx.translate(p.x, p.y);
          ctx.rotate(elapsed * p.spin + p.phase);
          ctx.scale(1, 0.55 + 0.45 * Math.cos(elapsed * 2.1 + p.phase));
          drawPetal(ctx, p.r);
          ctx.restore();
        }
      } else if (preset === 'green') {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1;
        for (const p of items) {
          p.y += p.vy * 0.82 * dt;
          p.x += Math.sin(elapsed * 1.2 + p.phase) * 28 * dt;
          if (p.y > H + 24) { p.y = -24; p.x = rand() * W; }
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.72;
          ctx.fillStyle = LEAF_PAL[p.colorIdx];
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(elapsed * 1.3 + p.phase) * 0.7 + p.phase);
          drawLeaf(ctx, p.r);
          ctx.restore();
        }
      } else if (preset === 'latte') {
        ctx.strokeStyle = 'rgba(255,244,230,0.45)';
        ctx.lineWidth = 1.2;
        for (const p of items) {
          p.y += p.vy * 0.55 * dt;
          p.x += Math.sin(elapsed * 0.75 + p.phase) * 18 * dt;
          if (p.y > H + 24) { p.y = -24; p.x = rand() * W; }
          ctx.save();
          ctx.globalAlpha = p.alpha * 0.52;
          ctx.fillStyle = BEAN_PAL[p.colorIdx];
          ctx.translate(p.x, p.y);
          ctx.rotate(elapsed * p.spin * 0.6 + p.phase);
          drawBean(ctx, p.r);
          ctx.restore();
        }
      } else if (preset === 'ocean') {
        for (let i = 0; i < items.length; i++) {
          const p = items[i];
          if (i < 5) {
            // Gentle swimming fish
            p.x += p.dir * (22 + p.vy * 0.4) * dt;
            p.y += Math.sin(elapsed * 1.3 + p.phase) * 10 * dt;
            if (p.dir > 0 && p.x > W + 50) p.x = -50;
            if (p.dir < 0 && p.x < -50) p.x = W + 50;
            ctx.save();
            ctx.fillStyle = FISH_PAL[p.colorIdx];
            ctx.translate(p.x, p.y);
            drawFish(ctx, p.r, p.dir);
            ctx.restore();
          } else {
            // Rising oxygen bubbles
            p.y -= p.vy * 0.95 * dt;
            p.x += Math.sin(elapsed * 1.8 + p.phase) * 14 * dt;
            if (p.y < -18) { p.y = H + 18; p.x = rand() * W; }
            ctx.save();
            ctx.globalAlpha = p.alpha * 0.65;
            ctx.strokeStyle = onMedia ? '#E0F2FE' : '#7DD3FC';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.beginPath();
            ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, Math.max(1, p.r * 0.26), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (preset === 'starry' || preset === 'meteor') {
        for (const p of items) {
          if (preset === 'starry') {
            p.x -= (3 + p.r * 2.5) * dt;
            if (p.x < -4) p.x = W + 4;
          }
          const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(elapsed * (1.8 + p.r) + p.phase));
          ctx.fillStyle = '#E2E8F0';
          ctx.globalAlpha = p.alpha * tw;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (preset === 'meteor') {
          for (const m of meteors) {
            const local = (elapsed + m.t0) % m.period;
            if (local < 0.85) {
              const prog = local / 0.85;
              const mx = m.x - prog * m.speed * 0.85;
              const my = m.y + prog * m.speed * 0.52;
              const fade = Math.sin(prog * Math.PI);
              const grad = ctx.createLinearGradient(mx, my, mx + m.len * 0.85, my - m.len * 0.52);
              grad.addColorStop(0, `rgba(255,255,255,${(0.95 * fade).toFixed(2)})`);
              grad.addColorStop(0.35, `rgba(125,211,252,${(0.55 * fade).toFixed(2)})`);
              grad.addColorStop(1, 'rgba(125,211,252,0)');
              ctx.strokeStyle = grad;
              ctx.lineWidth = 2.2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(mx, my);
              ctx.lineTo(mx + m.len * 0.85, my - m.len * 0.52);
              ctx.stroke();
            }
          }
        }
      } else if (preset === 'aurora' || preset === 'smoke') {
        const pal = preset === 'aurora' ? AURORA_PAL : SMOKE_PAL;
        for (let i = 0; i < items.length; i++) {
          const cx = W * (0.18 + 0.64 * (i / Math.max(1, items.length - 1))) + Math.sin(elapsed * 0.35 + i * 1.4) * W * 0.14;
          const cy =
            preset === 'aurora'
              ? H * (0.18 + 0.08 * Math.cos(elapsed * 0.4 + i))
              : H * (0.25 + 0.5 * ((i % 3) / 2)) + Math.cos(elapsed * 0.28 + i) * H * 0.12;
          const rad = Math.max(W, H) * (preset === 'aurora' ? 0.38 : 0.44);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0, pal[i % pal.length]);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [isAmbient, paused, preset, onMedia]);

  if (!isAmbient) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: paused ? 0 : 1, zIndex: 0 }]}>
      <canvas
        ref={canvasRef}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />
    </View>
  );
}
