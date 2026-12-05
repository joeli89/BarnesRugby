import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { radius, useTheme, type Theme } from '../theme';
import { PitchView } from './Pitch';
import { blockTimes, fmtClock, sessionEnd, todayIso, type Block, type Drill, type Session } from '../types';

/** Fallback pixels per minute when no height is given. */
const DEFAULT_PX = 2.4;
const MIN_PX = 1.3;
const GUTTER = 56;
const TOP_PAD = 12;
const BOTTOM_PAD = 16;
const GAP = 3;
const HOLD_MS = 280;
const SNAP_MINUTES = 5;
const HANDLE = 22;
const THUMB_RIGHT = HANDLE + 4; // keep the diagram clear of the resize grip

interface Slot {
  block: Block;
  drill: Drill | undefined;
  start: number;
  end: number;
  top: number;
  height: number;
}

/**
 * Where the dragged block (index `active`, moved by `dragY`) would land if dropped now:
 * the number of other blocks whose centre sits above the dragged block's centre.
 */
function targetIndex(tops: number[], heights: number[], active: number, dragY: number): number {
  'worklet';
  const centre = tops[active] + dragY + heights[active] / 2;
  let target = 0;
  let cursor = tops[0];
  for (let j = 0; j < tops.length; j += 1) {
    if (j === active) continue;
    const mid = cursor + heights[j] / 2;
    if (mid < centre) target += 1;
    cursor += heights[j] + GAP;
  }
  return target;
}

function DraggableBlock({
  index,
  slot,
  tops,
  heights,
  active,
  dragY,
  resizing,
  resizeDelta,
  px,
  theme,
  onPress,
  onDrop,
  onResize,
}: {
  index: number;
  slot: Slot;
  tops: number[];
  heights: number[];
  active: SharedValue<number>;
  dragY: SharedValue<number>;
  /** index of the block whose bottom edge is being dragged, or -1 */
  resizing: SharedValue<number>;
  /** how much taller (px) the resizing block currently is */
  resizeDelta: SharedValue<number>;
  px: number;
  theme: Theme;
  onPress?: () => void;
  onDrop?: (from: number, to: number) => void;
  onResize?: (index: number, minutes: number) => void;
}) {
  const [previewMinutes, setPreviewMinutes] = useState<number | null>(null);
  const snapPx = px * SNAP_MINUTES;
  const minY = -tops[index];
  const maxY = tops[tops.length - 1] + heights[heights.length - 1] - tops[index] - heights[index];

  const haptic = (style: 'pick' | 'drop') => {
    if (style === 'pick') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const pan = Gesture.Pan()
    .activateAfterLongPress(HOLD_MS)
    .onStart(() => {
      active.value = index;
      dragY.value = 0;
      runOnJS(haptic)('pick');
    })
    .onUpdate((event) => {
      dragY.value = Math.min(maxY, Math.max(minY, event.translationY));
    })
    .onEnd(() => {
      const to = targetIndex(tops, heights, index, dragY.value);
      runOnJS(haptic)('drop');
      if (onDrop && to !== index) {
        // The list re-renders in the new order; snap so it lands where the finger left it.
        active.value = -1;
        dragY.value = 0;
        runOnJS(onDrop)(index, to);
      } else {
        active.value = -1;
        dragY.value = withTiming(0, { duration: 160 });
      }
    })
    .onFinalize(() => {
      if (active.value === index) {
        active.value = -1;
        dragY.value = withTiming(0, { duration: 160 });
      }
    });

  const tap = Gesture.Tap().onEnd((_event, success) => {
    if (success && onPress) runOnJS(onPress)();
  });

  const gesture = Gesture.Exclusive(pan, tap);

  const tick = () => Haptics.selectionAsync();
  const preview = (minutes: number | null) => setPreviewMinutes(minutes);

  const resize = Gesture.Pan()
    .onStart(() => {
      resizing.value = index;
      resizeDelta.value = 0;
    })
    .onUpdate((event) => {
      const minPx = SNAP_MINUTES * px;
      const raw = Math.max(minPx, slot.block.minutes * px + event.translationY);
      const snapped = Math.round(raw / snapPx) * snapPx;
      const delta = snapped - slot.block.minutes * px;
      if (delta !== resizeDelta.value) {
        resizeDelta.value = delta;
        runOnJS(tick)();
        runOnJS(preview)(Math.round(snapped / px));
      }
    })
    .onEnd(() => {
      const minutes = Math.max(SNAP_MINUTES, Math.round((slot.block.minutes * px + resizeDelta.value) / px));
      if (onResize && minutes !== slot.block.minutes) runOnJS(onResize)(index, minutes);
    })
    .onFinalize(() => {
      resizing.value = -1;
      resizeDelta.value = 0;
      runOnJS(preview)(null);
    });

  const style = useAnimatedStyle(() => {
    const r = resizing.value;
    if (r !== -1) {
      // Someone is dragging a bottom edge: that block grows, everything after it slides.
      if (r === index) {
        return {
          height: slot.height + resizeDelta.value,
          transform: [{ translateY: 0 }, { scale: 1 }],
          zIndex: 5,
          shadowOpacity: 0,
        };
      }
      return {
        height: slot.height,
        transform: [{ translateY: index > r ? resizeDelta.value : 0 }, { scale: 1 }],
        zIndex: 0,
        shadowOpacity: 0,
      };
    }

    const a = active.value;
    if (a === -1) {
      return { height: slot.height, transform: [{ translateY: 0 }, { scale: 1 }], zIndex: 0, shadowOpacity: 0 };
    }
    if (a === index) {
      return {
        height: slot.height,
        transform: [{ translateY: dragY.value }, { scale: withSpring(1.03, { damping: 18 }) }],
        zIndex: 10,
        shadowOpacity: 0.28,
      };
    }
    // Everyone else slides out of the way of where the dragged block would land.
    const target = targetIndex(tops, heights, a, dragY.value);
    const myOrder = index < a ? index : index - 1; // position among the others
    const shift = myOrder >= target ? heights[a] + GAP : 0;
    let stackedTop = tops[0];
    for (let j = 0; j < index; j += 1) {
      if (j !== a) stackedTop += heights[j] + GAP;
    }
    const translateY = stackedTop + shift - tops[index];
    return {
      height: slot.height,
      transform: [{ translateY: withTiming(translateY, { duration: 160 }) }, { scale: 1 }],
      zIndex: 0,
      shadowOpacity: 0,
    };
  });

  const minutes = previewMinutes ?? slot.block.minutes;
  const compact = minutes < 20;
  const end = slot.start + minutes;

  // Drill diagram on the right, sized to the block's current height so it
  // shrinks/grows live while resizing. Hidden when the block is too short.
  const blockHeight = minutes * px - GAP;
  const thumbHeight = Math.min(84, blockHeight - 14);
  const showThumb = !!slot.drill && thumbHeight >= 30;
  const thumbWidth = Math.round(thumbHeight * 1.5);
  const textInset = showThumb ? thumbWidth + THUMB_RIGHT + 8 : 0;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[
          styles.block,
          {
            top: slot.top,
            backgroundColor: theme.tintSoft,
            borderLeftColor: theme.tint,
            shadowColor: '#000',
          },
          style,
        ]}>
        <View style={{ paddingRight: textInset }}>
          <Text numberOfLines={compact ? 1 : 2} style={[styles.blockTitle, { color: theme.label }]}>
            {slot.drill?.name ?? 'Drill removed'}
          </Text>
          {!compact ? (
            <Text numberOfLines={1} style={[styles.blockTime, { color: theme.tint }]}>
              {fmtClock(slot.start)}–{fmtClock(end)}
              {previewMinutes !== null ? `  ·  ${minutes} min` : ''}
              {previewMinutes === null && slot.block.coaches?.length ? (
                <Text style={{ color: theme.secondary }}>  ·  {slot.block.coaches.join(', ')}</Text>
              ) : null}
            </Text>
          ) : null}
        </View>

        {showThumb && slot.drill ? (
          <View pointerEvents="none" style={[styles.thumb, { width: thumbWidth }]}>
            <PitchView layout={slot.drill.layout} style={{ width: thumbWidth, borderRadius: 6 }} />
          </View>
        ) : null}

        {onResize ? (
          <GestureDetector gesture={resize}>
            <View style={styles.handle} hitSlop={{ top: 10, left: 10, bottom: 10, right: 6 }}>
              {/* Two short diagonal lines, like a resize grip. */}
              <View style={[styles.grip, styles.gripLong, { backgroundColor: theme.tint }]} />
              <View style={[styles.grip, styles.gripShort, { backgroundColor: theme.tint }]} />
            </View>
          </GestureDetector>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

/**
 * A narrow, iOS-Calendar-style day view of one training session.
 * Only the hours the session covers are drawn. Long-press a drill to pick it up and reorder.
 */
export function Timeline({
  session,
  drills,
  onPressBlock,
  onReorder,
  onResize,
  onHoldEmpty,
  height: available,
}: {
  session: Session;
  drills: Drill[];
  onPressBlock?: (block: Block) => void;
  /** Called with the old and new index when a drill is dropped somewhere else. */
  onReorder?: (from: number, to: number) => void;
  /** Called when a block's bottom edge is dragged to a new length (snapped to 5 minutes). */
  onResize?: (index: number, minutes: number) => void;
  /** Called when someone holds the empty space after the last drill. */
  onHoldEmpty?: () => void;
  /** When given, the session stretches to fill this height. */
  height?: number;
}) {
  const theme = useTheme();
  const active = useSharedValue(-1);
  const dragY = useSharedValue(0);
  const resizing = useSharedValue(-1);
  const resizeDelta = useSharedValue(0);

  const rangeStart = Math.floor(session.start / 30) * 30;
  const lastEnd = sessionEnd(session);
  const end = Math.max(lastEnd + 30, session.start + 120);
  const rangeEnd = Math.ceil(end / 30) * 30;
  const minutes = rangeEnd - rangeStart;
  const PX = available ? Math.max(MIN_PX, (available - TOP_PAD - BOTTOM_PAD) / minutes) : DEFAULT_PX;
  const height = minutes * PX;

  const ticks: number[] = [];
  for (let t = rangeStart; t <= rangeEnd; t += 30) ticks.push(t);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNow = session.date === todayIso() && nowMinutes >= rangeStart && nowMinutes <= rangeEnd;

  const slots: Slot[] = useMemo(
    () =>
      blockTimes(session).map(({ block, start, end: blockEnd }) => ({
        block,
        drill: drills.find((item) => item.id === block.drillId),
        start,
        end: blockEnd,
        top: (start - rangeStart) * PX,
        height: Math.max(22, block.minutes * PX - GAP),
      })),
    [session, drills, rangeStart, PX]
  );
  const tops = slots.map((slot) => slot.top);
  const heights = slots.map((slot) => slot.height);

  return (
    <View style={{ height: height + TOP_PAD + BOTTOM_PAD, paddingTop: TOP_PAD }}>
      {ticks.map((t) => {
        const y = (t - rangeStart) * PX;
        const isHour = t % 60 === 0;
        return (
          <View key={t} style={[styles.tick, { top: y }]} pointerEvents="none">
            <Text
              style={[
                styles.tickLabel,
                { color: isHour ? theme.secondary : theme.tertiary, fontSize: isHour ? 12 : 11 },
              ]}>
              {fmtClock(t)}
            </Text>
            <View
              style={[styles.tickLine, { backgroundColor: theme.separator, opacity: isHour ? 1 : 0.55 }]}
            />
          </View>
        );
      })}

      {onHoldEmpty ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a drill here"
          accessibilityHint="Hold to add a drill after the last one"
          delayLongPress={350}
          onLongPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onHoldEmpty();
          }}
          style={({ pressed }) => [
            styles.empty,
            {
              top: (lastEnd - rangeStart) * PX + GAP,
              height: Math.max(0, (rangeEnd - lastEnd) * PX - GAP),
              backgroundColor: pressed ? theme.tintSoft : 'transparent',
            },
          ]}>
          {slots.length === 0 ? (
            <Text style={[styles.emptyHint, { color: theme.tertiary }]}>Hold here to add the first drill</Text>
          ) : null}
        </Pressable>
      ) : null}

      {slots.map((slot, index) => (
        <DraggableBlock
          key={slot.block.id}
          index={index}
          slot={slot}
          tops={tops}
          heights={heights}
          active={active}
          dragY={dragY}
          resizing={resizing}
          resizeDelta={resizeDelta}
          px={PX}
          theme={theme}
          onPress={onPressBlock ? () => onPressBlock(slot.block) : undefined}
          onDrop={onReorder}
          onResize={onResize}
        />
      ))}

      {showNow ? (
        <View style={[styles.now, { top: (nowMinutes - rangeStart) * PX }]} pointerEvents="none">
          <View style={[styles.nowBadge, { backgroundColor: theme.destructive }]}>
            <Text style={styles.nowText}>{fmtClock(nowMinutes)}</Text>
          </View>
          <View style={[styles.nowLine, { backgroundColor: theme.destructive }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  tickLabel: {
    width: GUTTER - 8,
    textAlign: 'right',
    marginTop: -7,
    fontVariant: ['tabular-nums'],
    fontWeight: '500',
  },
  tickLine: { flex: 1, height: StyleSheet.hairlineWidth, marginLeft: 8 },
  block: {
    position: 'absolute',
    left: GUTTER + 4,
    right: 0,
    borderLeftWidth: 3,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    justifyContent: 'center',
    gap: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
  },
  blockTitle: { fontSize: 15, fontWeight: '600' },
  thumb: {
    position: 'absolute',
    right: THUMB_RIGHT,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  handle: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: HANDLE + 6,
    height: HANDLE + 6,
    overflow: 'hidden',
  },
  grip: {
    position: 'absolute',
    height: 2,
    borderRadius: 1,
    opacity: 0.6,
    transform: [{ rotate: '-45deg' }],
  },
  gripLong: { width: 18, right: 1, bottom: 10 },
  gripShort: { width: 9, right: 1, bottom: 5 },
  empty: {
    position: 'absolute',
    left: GUTTER + 4,
    right: 0,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHint: { fontSize: 14, fontWeight: '500' },
  blockTime: { fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  now: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  nowBadge: {
    width: GUTTER - 6,
    alignItems: 'center',
    paddingVertical: 2,
    borderRadius: radius.pill,
    marginTop: -1,
  },
  nowText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', fontVariant: ['tabular-nums'] },
  nowLine: { flex: 1, height: 2, marginLeft: 2 },
});
