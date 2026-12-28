/**
 * @title Pull Cord
 * @category Controls
 * @description A lamp on a string. Pull the cord, feel it give, and the room changes from day to night.
 * @tags skia, physics, switch
 * @keep the click happening on the pull, not on the release
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, spring, useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface PullCordProps {
  /** @default true */
  defaultOn?: boolean;
  onChange?: (on: boolean) => void;
}

export function PullCord({ defaultOn = true, onChange }: PullCordProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const [on, setOn] = useState(defaultOn);
  const lit = useSharedValue(defaultOn ? 1 : 0);
  const state = useSharedValue(defaultOn);
  const cord = useSharedValue({ x: 0, y: 0, vx: 0, vy: 0 });
  const finger = useSharedValue({ on: false, x: 0, y: 0, used: false });
  const swing = useSharedValue({ a: 0, v: 0 });
  const tell = (now: boolean) => {
    setOn(now);
    onChange?.(now);
  };
  const flip = () => {
    'worklet';
    state.value = !state.value;
    lit.value = withSpring(state.value ? 1 : 0, spring('quick'));
    scheduleOnRN(tell, state.value);
  };
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(24, timeSincePreviousFrame ?? 16) / 1000;
    const [c, f, s] = [cord.value, finger.value, swing.value];
    const goal = f.on ? { x: f.x, y: f.y } : { x: 0, y: 0 };
    const vx = (c.vx + (goal.x - c.x) * (f.on ? 420 : 60) * dt) * (1 - (f.on ? 22 : 1.6) * dt);
    const vy = (c.vy + (goal.y - c.y) * (f.on ? 420 : 380) * dt) * (1 - (f.on ? 22 : 7) * dt);
    cord.value = { x: c.x + vx * dt, y: c.y + vy * dt, vx, vy };
    // The lamp leans a little toward whoever is pulling.
    const v = (s.v + ((f.on ? -c.x * 0.0011 : 0) - s.a) * 40 * dt) * (1 - 1.8 * dt);
    swing.value = { a: s.a + v * dt, v };
  });
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      const y = Math.max(-6, Math.min(96, e.translationY * 0.6));
      const used = finger.value.used || y > 52;
      if (used && !finger.value.used) flip();
      finger.value = { on: true, x: Math.max(-90, Math.min(90, e.translationX * 0.6)), y, used };
    },
    onFinalize: () => {
      'worklet';
      finger.value = { on: false, x: 0, y: 0, used: false };
    },
  });
  const warm = '#ffd27a';
  const [day, night, floor, floorNight, shade, shadeNight, metal, bulb, cone, rug, rugNight, pot, potNight, leaf, leafNight] = [mix(theme['accent-9'], '#fff3d6', 0.82), '#151326', mix(theme['accent-9'], '#e9c9a0', 0.7), '#0e0c1a', theme['accent-9'], mix(theme['accent-9'], '#151326', 0.7), '#3a3440', '#fff6da', warm, series[1], mix(series[1], '#0e0c1a', 0.8), series[2], mix(series[2], '#151326', 0.82), mix(series[1], '#1d5a3a', 0.4), mix(series[1], '#0e0c1a', 0.86)].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [k, c, s] = [Math.max(0, Math.min(1, lit.value)), cord.value, swing.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      const ground = h * 0.78;
      // Everything is drawn dark first, then again lit, faded by the light.
      const both = (light: Float32Array, dark: Float32Array, draw: () => void) => {
        'worklet';
        paint.setColor(dark);
        draw();
        paint.setColor(light);
        paint.setAlphaf(k);
        draw();
        paint.setAlphaf(1);
      };
      both(day, night, () => {
        'worklet';
        canvas.drawRect(Skia.XYWHRect(0, 0, w, h), paint);
      });
      both(floor, floorNight, () => {
        'worklet';
        canvas.drawRect(Skia.XYWHRect(0, ground, w, h - ground), paint);
      });
      both(rug, rugNight, () => {
        'worklet';
        canvas.drawOval(Skia.XYWHRect(w * 0.16, ground + 18, w * 0.68, 62), paint);
      });
      both(leaf, leafNight, () => {
        'worklet';
        for (let i = 0; i < 5; i++) {
          canvas.save();
          canvas.translate(w * 0.17, ground - 58);
          canvas.rotate((i - 2) * 27, 0, 0);
          canvas.drawOval(Skia.XYWHRect(-11, -88, 22, 90), paint);
          canvas.restore();
        }
      });
      both(pot, potNight, () => {
        'worklet';
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(w * 0.17 - 34, ground - 62).lineTo(w * 0.17 + 34, ground - 62).lineTo(w * 0.17 + 24, ground + 8).lineTo(w * 0.17 - 24, ground + 8).close().build(), paint);
      });
      canvas.save();
      canvas.translate(w / 2, -10);
      canvas.rotate((s.a * 180) / Math.PI, 0, 0);
      const hang = h * 0.24;
      paint.setColor(cone);
      for (const [spread, alpha] of [[1.5, 0.1], [1.15, 0.14], [0.8, 0.16]]) {
        paint.setAlphaf(alpha * k);
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(-70, hang + 62).lineTo(70, hang + 62).lineTo(70 + w * 0.3 * spread, h).lineTo(-70 - w * 0.3 * spread, h).close().build(), paint);
      }
      paint.setAlphaf(1);
      paint.setColor(metal);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(4);
      canvas.drawLine(0, 0, 0, hang, paint);
      paint.setColor(k > 0.4 ? bulb : metal);
      canvas.drawCircle(0, hang + 62, 24, paint);
      paint.setColor(cone);
      paint.setAlphaf(0.35 * k);
      canvas.drawCircle(0, hang + 66, 44, paint);
      paint.setAlphaf(1);
      // The cord hangs from inside the shade and stretches when pulled.
      const [ex, ey] = [46 + c.x, hang + 190 + c.y];
      paint.setColor(metal);
      paint.setStrokeWidth(3);
      paint.setStyle(1);
      canvas.drawPath(Skia.PathBuilder.Make().moveTo(46, hang + 50).quadTo(46 + c.x * 0.25, (hang + 50 + ey) / 2 + Math.max(0, -c.y) * 0.5, ex, ey).build(), paint);
      paint.setStyle(0);
      both(shade, shadeNight, () => {
        'worklet';
        canvas.drawPath(Skia.PathBuilder.Make().moveTo(-34, hang - 10).lineTo(34, hang - 10).quadTo(44, hang - 8, 50, hang + 4).lineTo(92, hang + 62).lineTo(-92, hang + 62).lineTo(-50, hang + 4).quadTo(-44, hang - 8, -34, hang - 10).close().build(), paint);
        canvas.drawCircle(ex, ey + 9, 11, paint);
      });
      canvas.restore();
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label={`Lamp, ${on ? 'on' : 'off'}. Pull down to switch it.`} hint="Pull the cord" hintColor={on ? '#5a3a20' : '#ffffff99'} background={on ? mix(theme['accent-9'], '#fff3d6', 0.82) : '#151326'}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
