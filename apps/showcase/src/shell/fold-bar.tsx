import { Text, useMedia, useTheme, View, XStack } from '@kinora/ui/design';
import type { Settings } from '../lib/settings';
import { FoldButtons, TurnGlyph } from './fold-buttons';
import { HINGES } from './phone';

interface FoldBarProps {
  turned: boolean;
  onTurn: () => void;
  slider: (node: HTMLInputElement | null) => void;
  start: number;
  value: Settings['fold'];
  /** Shows the angle. The stage writes it on every frame. */
  readout: (node: HTMLSpanElement | null) => void;
  onChoose: (value: Settings['fold']) => void;
  onDrag: (angle: number) => void;
  onRelease: (angle: number) => void;
}

/** Everything that moves the foldable, in one bar under it: turn, three poses, and the hinge itself. */
export function FoldBar({ turned, onTurn, slider, start, value, readout, onChoose, onDrag, onRelease }: FoldBarProps) {
  const theme = useTheme();
  const { gtSm } = useMedia();
  const line = <View w={1} h={22} bg="color-6" />;
  return (
    <XStack items="center" justify="center" flexWrap="wrap" rowGap={4} columnGap={10} px="3" py="1.5" rounded="8" bg="background-strong" style={{ maxWidth: '100%', boxShadow: `0 0 0 1px ${theme['border-color']}, 0 10px 30px -14px ${theme['shadow-color']}` }}>
      <style>{css(theme.color ?? '#000', theme['color-6'] ?? '#ccc')}</style>
      <View w={40} h={36} items="center" justify="center" rounded="full" bg="transparent hover:color-3" onPress={onTurn} accessibilityRole="button" accessibilityLabel="Turn the device" aria-pressed={turned}>
        <TurnGlyph color={theme.color ?? '#000'} />
      </View>
      {line}
      <FoldButtons value={value} onChange={onChoose} />
      {gtSm ? line : null}
      <XStack items="center" gap="2.5" pl="1">
        <input
          ref={slider}
          className="fold-slider"
          type="range"
          min={0}
          max={180}
          step={1}
          defaultValue={start}
          aria-label="Drag to fold"
          onChange={(e) => onDrag(Number(e.target.value))}
          onPointerUp={(e) => { onRelease(Number(e.currentTarget.value)); e.currentTarget.blur(); }}
          onKeyUp={(e) => onRelease(Number(e.currentTarget.value))}
        />
        <Text w={38} fontSize="3" color="muted" fontVariant={['tabular-nums']} style={{ textAlign: 'right' }}><span ref={readout}>{`${start}°`}</span></Text>
      </XStack>
    </XStack>
  );
}

const css = (ink: string, rail: string) => {
  const thumb = 'box-sizing:border-box;width:32px;height:22px;border:0;border-radius:11px;background:#fff;box-shadow:0 0 0 .5px rgba(0,0,0,.16),0 2px 7px rgba(0,0,0,.24);transition:transform .16s cubic-bezier(.2,.8,.3,1.2)';
  // The mark on the rail is where the phone stands half open.
  const half = `calc(16px + (100% - 32px) * ${HINGES.half.angle / 180})`;
  const track = `height:5px;border-radius:3px;background:radial-gradient(circle 2.5px at ${half} 50%,${ink} 97%,transparent),linear-gradient(${ink},${ink}) 0/calc(16px + (100% - 32px) * var(--at,1)) 100% no-repeat,${rail}`;
  return `.fold-slider{appearance:none;-webkit-appearance:none;width:230px;height:36px;margin:0;background:none;cursor:grab;touch-action:none;outline:none}
.fold-slider:active{cursor:grabbing}
.fold-slider::-webkit-slider-runnable-track{${track}}
.fold-slider::-moz-range-track{${track}}
.fold-slider::-webkit-slider-thumb{-webkit-appearance:none;margin-top:-8.5px;${thumb}}
.fold-slider::-moz-range-thumb{${thumb}}
.fold-slider:active::-webkit-slider-thumb{transform:scale(1.14)}
.fold-slider:active::-moz-range-thumb{transform:scale(1.14)}
.fold-slider:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px #fff,0 0 0 4px #0064e0}`;
};
