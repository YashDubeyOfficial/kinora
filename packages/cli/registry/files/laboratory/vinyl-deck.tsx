/**
 * @title Vinyl Deck
 * @category Controls
 * @description Put a finger on the record and it stops dead. Push it round, let go, and it finds its speed again.
 * @tags skia, music, gesture
 * @keep the light staying still while the label turns, which is what makes it look like vinyl
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface VinylDeckProps {
  /** Turns each minute. @default 33 */
  rpm?: number;
}

export function VinylDeck({ rpm = 33 }: VinylDeckProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const angle = useSharedValue(0);
  const speed = useSharedValue(0);
  const played = useSharedValue(0.12);
  const held = useSharedValue(false);
  const [cx, cy, R] = [size.width / 2, size.height * 0.47, Math.min(size.width * 0.42, size.height * 0.36)];
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    const goal = reduced ? 0 : (rpm / 60) * Math.PI * 2;
    if (held.value) speed.value *= 0.8;
    else {
      speed.value += (goal - speed.value) * Math.min(1, dt * 3);
      angle.value += speed.value * dt;
    }
    // The arm walks inward as the record turns, and backward if you turn it back.
    played.value = (played.value + (speed.value * dt) / 260 + 1) % 1;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      if (Math.hypot(e.x - cx, e.y - cy) < R) held.value = true;
    },
    onUpdate: (e) => {
      'worklet';
      if (!held.value) return;
      const [dx, dy] = [e.x - cx, e.y - cy];
      const turn = (dx * e.changeY - dy * e.changeX) / Math.max(900, dx * dx + dy * dy);
      angle.value += turn;
      speed.value = turn * 60;
    },
    onFinalize: () => {
      'worklet';
      held.value = false;
    },
  });
  const [disc, groove, sheen, label, art, art2, spindle, metal, metalDark, plate] = ['#171518', '#2a272c', '#ffffff', theme['accent-9'], mix(series[2], '#ffffff', 0.1), mix(series[4], '#ffffff', 0.1), '#f4f1ee', '#c9c6c8', '#8d898c', theme['color-4']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [a, k] = [angle.value, played.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setColor(plate);
      canvas.drawCircle(cx, cy + 6, R + 10, paint);
      paint.setColor(disc);
      canvas.drawCircle(cx, cy, R, paint);
      paint.setStyle(1);
      paint.setColor(groove);
      paint.setStrokeWidth(1);
      for (let i = 0; i < 20; i++) canvas.drawCircle(cx, cy, R * (0.42 + i * 0.028) + (i % 5 === 0 ? 1.5 : 0), paint);
      // Two soft wedges of light that do not turn.
      paint.setStyle(0);
      paint.setColor(sheen);
      for (const base of [-0.9, Math.PI - 0.9]) {
        for (let i = 0; i < 6; i++) {
          const half = 0.34 - i * 0.052;
          paint.setAlphaf(0.022);
          const path = Skia.PathBuilder.Make().moveTo(cx, cy);
          for (let s = 0; s <= 8; s++) path.lineTo(cx + Math.cos(base - half + (s / 8) * half * 2) * R * 0.985, cy + Math.sin(base - half + (s / 8) * half * 2) * R * 0.985);
          canvas.drawPath(path.close().build(), paint);
        }
      }
      paint.setAlphaf(1);
      canvas.save();
      canvas.translate(cx, cy);
      canvas.rotate((a * 180) / Math.PI, 0, 0);
      const r = R * 0.36;
      canvas.clipPath(Skia.PathBuilder.Make().addCircle(0, 0, r).build(), 1, true);
      paint.setColor(label);
      canvas.drawCircle(0, 0, r, paint);
      paint.setColor(art);
      canvas.drawCircle(r * 0.5, -r * 0.35, r * 0.42, paint);
      paint.setColor(art2);
      canvas.drawCircle(-r * 0.4, r * 0.9, r * 0.85, paint);
      canvas.restore();
      paint.setColor(spindle);
      canvas.drawCircle(cx, cy, 5, paint);
      // The arm swings from the lip of the record toward the label.
      const [px, py] = [cx + R * 0.94, cy - R * 1.12];
      const reach = R * (0.95 - k * 0.5);
      const long = R * 1.42;
      const far = Math.hypot(px - cx, py - cy);
      const toward = Math.atan2(cy - py, cx - px);
      const bend = Math.acos(Math.max(-1, Math.min(1, (long * long + far * far - reach * reach) / (2 * long * far))));
      const way = toward - bend;
      const [tx, ty] = [px + Math.cos(way) * long, py + Math.sin(way) * long];
      paint.setStrokeCap(1);
      paint.setColor(metalDark);
      canvas.drawCircle(px, py, 21, paint);
      paint.setColor(metal);
      canvas.drawCircle(px, py, 15, paint);
      paint.setStrokeWidth(6);
      canvas.drawLine(px - Math.cos(way) * 26, py - Math.sin(way) * 26, tx, ty, paint);
      paint.setStrokeWidth(15);
      paint.setColor(metalDark);
      canvas.drawLine(tx - Math.cos(way) * 13, ty - Math.sin(way) * 13, tx + Math.cos(way + 0.2) * 6, ty + Math.sin(way + 0.2) * 6, paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Record player. Hold the record to stop it, drag to turn it." hint="Hold it, push it, let go" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
