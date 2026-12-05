import * as Haptics from 'expo-haptics';
import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { radius, spacing, useTheme } from '../theme';
import { uid, type Layout, type MarkerKind, type StrokeKind } from '../types';
import { MarkerDot, PITCH_ASPECT, PitchSurface, positionFor } from './Pitch';

type Tool = MarkerKind | `line:${StrokeKind}` | 'erase';

const TOOLS: { tool: Tool; label: string; glyph: string }[] = [
  { tool: 'attack', label: 'Attack', glyph: 'X' },
  { tool: 'defence', label: 'Defence', glyph: 'O' },
  { tool: 'cone', label: 'Cone', glyph: '▲' },
  { tool: 'ball', label: 'Ball', glyph: '●' },
  { tool: 'line:run', label: 'Run', glyph: '→' },
  { tool: 'line:pass', label: 'Pass', glyph: '⇢' },
  { tool: 'erase', label: 'Erase', glyph: '⌫' },
];

const MIN_STEP = 6;

function distanceToStroke(points: number[], x: number, y: number): number {
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < points.length; i += 2) {
    const dx = points[i] - x;
    const dy = points[i + 1] - y;
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return best;
}

export function PitchEditor({
  layout,
  onChange,
}: {
  layout: Layout;
  onChange: (next: Layout) => void;
}) {
  const theme = useTheme();
  const [tool, setTool] = useState<Tool>('attack');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [drafting, setDrafting] = useState<number[] | null>(null);
  const history = useRef<Layout[]>([]);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const dot = Math.max(26, size.width * 0.072);
  const drawing = tool.startsWith('line:');

  const commit = useCallback(
    (next: Layout) => {
      history.current = [...history.current.slice(-19), layout];
      onChange(next);
    },
    [layout, onChange]
  );

  const tap = Gesture.Tap()
    .runOnJS(true)
    .maxDistance(12)
    .onEnd((event) => {
      if (size.width === 0 || drawing) return;
      const x = event.x / size.width;
      const y = event.y / size.height;

      if (tool === 'erase') {
        const hit = layout.strokes.find((stroke) => distanceToStroke(stroke.points, x, y) < 0.05);
        if (hit) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          commit({ ...layout, strokes: layout.strokes.filter((s) => s.id !== hit.id) });
        }
        return;
      }

      Haptics.selectionAsync();
      commit({
        ...layout,
        markers: [...layout.markers, { id: uid(), kind: tool as MarkerKind, x, y }],
      });
    });

  const draw = Gesture.Pan()
    .runOnJS(true)
    .enabled(drawing)
    .minDistance(2)
    .onBegin((event) => {
      if (size.width === 0) return;
      setDrafting([event.x / size.width, event.y / size.height]);
    })
    .onUpdate((event) => {
      setDrafting((current) => {
        if (!current) return current;
        const x = event.x / size.width;
        const y = event.y / size.height;
        const lastX = current[current.length - 2] * size.width;
        const lastY = current[current.length - 1] * size.height;
        if (Math.hypot(event.x - lastX, event.y - lastY) < MIN_STEP) return current;
        return [...current, x, y];
      });
    })
    .onFinalize(() => {
      setDrafting((current) => {
        if (current && current.length >= 4) {
          const kind = tool === 'line:pass' ? 'pass' : 'run';
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          commit({ ...layout, strokes: [...layout.strokes, { id: uid(), points: current, kind }] });
        }
        return null;
      });
    });

  const canvas = Gesture.Exclusive(draw, tap);

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const undo = () => {
    const previous = history.current.pop();
    if (!previous) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onChange(previous);
  };

  const clear = () => {
    if (layout.markers.length === 0 && layout.strokes.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    commit({ markers: [], strokes: [] });
  };

  const preview: Layout = drafting
    ? { ...layout, strokes: [...layout.strokes, { id: 'drafting', points: drafting, kind: tool === 'line:pass' ? 'pass' : 'run' }] }
    : layout;

  return (
    <View style={styles.wrap}>
      <GestureDetector gesture={canvas}>
        <View
          onLayout={onLayout}
          style={[
            styles.surface,
            { aspectRatio: PITCH_ASPECT, backgroundColor: theme.pitch, borderColor: theme.separator },
          ]}>
          {size.width > 0 ? (
            <PitchSurface layout={preview} width={size.width} height={size.height}>
              {layout.markers.map((marker) => {
                const drag = Gesture.Pan()
                  .runOnJS(true)
                  .onBegin(() => {
                    dragStart.current = { x: marker.x, y: marker.y };
                  })
                  .onUpdate((event) => {
                    const start = dragStart.current;
                    if (!start) return;
                    const x = Math.min(1, Math.max(0, start.x + event.translationX / size.width));
                    const y = Math.min(1, Math.max(0, start.y + event.translationY / size.height));
                    onChange({
                      ...layout,
                      markers: layout.markers.map((m) => (m.id === marker.id ? { ...m, x, y } : m)),
                    });
                  })
                  .onFinalize(() => {
                    dragStart.current = null;
                  });

                const remove = Gesture.Tap()
                  .runOnJS(true)
                  .enabled(tool === 'erase')
                  .onEnd(() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    commit({
                      ...layout,
                      markers: layout.markers.filter((m) => m.id !== marker.id),
                    });
                  });

                return (
                  <GestureDetector key={marker.id} gesture={Gesture.Exclusive(remove, drag)}>
                    <View style={positionFor(marker, size.width, size.height, dot)}>
                      <MarkerDot kind={marker.kind} size={dot} />
                    </View>
                  </GestureDetector>
                );
              })}
            </PitchSurface>
          ) : null}
        </View>
      </GestureDetector>

      <View style={[styles.toolbar, { backgroundColor: theme.card, borderColor: theme.separator }]}>
        {TOOLS.map((item) => {
          const active = tool === item.tool;
          return (
            <Pressable
              key={item.tool}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                Haptics.selectionAsync();
                setTool(item.tool);
              }}
              style={({ pressed }) => [
                styles.tool,
                {
                  backgroundColor: active ? theme.tint : pressed ? theme.cardPressed : 'transparent',
                },
              ]}>
              <Text
                allowFontScaling={false}
                style={[styles.toolGlyph, { color: active ? '#FFFFFF' : theme.label }]}>
                {item.glyph}
              </Text>
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                style={[styles.toolLabel, { color: active ? '#FFFFFF' : theme.secondary }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={undo}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: pressed ? theme.cardPressed : theme.card, borderColor: theme.separator },
          ]}>
          <Text style={[styles.actionText, { color: theme.label }]}>Undo</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={clear}
          style={({ pressed }) => [
            styles.action,
            { backgroundColor: pressed ? theme.cardPressed : theme.card, borderColor: theme.separator },
          ]}>
          <Text style={[styles.actionText, { color: theme.destructive }]}>Clear</Text>
        </Pressable>
      </View>

      <Text style={[styles.hint, { color: theme.tertiary }]}>
        Tap to place. Drag to move. Pick Run or Pass, then draw a line.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  surface: {
    width: '100%',
    borderRadius: radius.card,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  toolbar: {
    flexDirection: 'row',
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 4,
    gap: 2,
  },
  tool: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: radius.control - 4,
    gap: 1,
  },
  toolGlyph: { fontSize: 17, fontWeight: '800' },
  toolLabel: { fontSize: 10, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: radius.control,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionText: { fontSize: 16, fontWeight: '600' },
  hint: { fontSize: 13, textAlign: 'center' },
});
