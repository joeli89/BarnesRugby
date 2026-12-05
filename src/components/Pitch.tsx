import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Svg, { Line, Polygon, Polyline, Rect } from 'react-native-svg';

import { radius, useTheme, type Theme } from '../theme';
import type { Layout, Marker, MarkerKind, Stroke } from '../types';

export const PITCH_ASPECT = 3 / 2;

export function markerColor(kind: MarkerKind, theme: Theme): string {
  switch (kind) {
    case 'attack':
      return theme.attack;
    case 'defence':
      return theme.defence;
    case 'cone':
      return theme.cone;
    case 'ball':
      return theme.ball;
  }
}

export function markerGlyph(kind: MarkerKind): string {
  switch (kind) {
    case 'attack':
      return 'X';
    case 'defence':
      return 'O';
    case 'cone':
      return '▲';
    case 'ball':
      return '●';
  }
}

export function MarkerDot({ kind, size }: { kind: MarkerKind; size: number }) {
  const theme = useTheme();
  const color = markerColor(kind, theme);
  const filled = kind === 'cone' || kind === 'ball';

  // Thumbnail scale: a glyph in an 8pt circle is noise, a solid dot still reads.
  if (size < 12) {
    const tiny = kind === 'cone' || kind === 'ball' ? size * 0.75 : size;
    return (
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <View
          style={{
            width: tiny,
            height: tiny,
            borderRadius: tiny / 2,
            backgroundColor: color,
            borderWidth: kind === 'attack' || kind === 'defence' ? 1 : 0,
            borderColor: theme.card,
          }}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: filled ? 'transparent' : theme.card,
          borderWidth: filled ? 0 : 2,
          borderColor: color,
        },
      ]}>
      <Text
        allowFontScaling={false}
        style={{
          color,
          fontSize: size * (filled ? 0.78 : 0.56),
          lineHeight: size * (filled ? 0.9 : 0.72),
          fontWeight: '800',
        }}>
        {markerGlyph(kind)}
      </Text>
    </View>
  );
}

function arrowHead(points: number[], w: number, h: number, size: number) {
  if (points.length < 4) return null;
  const x2 = points[points.length - 2] * w;
  const y2 = points[points.length - 1] * h;
  const x1 = points[points.length - 4] * w;
  const y1 = points[points.length - 3] * h;
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const spread = 0.42;
  const p = (offset: number) =>
    `${x2 - size * Math.cos(angle + offset)},${y2 - size * Math.sin(angle + offset)}`;
  return `${x2},${y2} ${p(spread)} ${p(-spread)}`;
}

function StrokePath({ stroke, w, h, color }: { stroke: Stroke; w: number; h: number; color: string }) {
  const pointString = useMemo(() => {
    const parts: string[] = [];
    for (let i = 0; i < stroke.points.length; i += 2) {
      parts.push(`${stroke.points[i] * w},${stroke.points[i + 1] * h}`);
    }
    return parts.join(' ');
  }, [stroke.points, w, h]);

  const compact = w < 120;
  const head = arrowHead(stroke.points, w, h, compact ? Math.max(3.5, w * 0.05) : Math.max(9, w * 0.028));

  return (
    <>
      <Polyline
        points={pointString}
        fill="none"
        stroke={color}
        strokeWidth={compact ? 1.2 : 2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={stroke.kind === 'pass' ? (compact ? '2.5,2.5' : '7,6') : undefined}
      />
      {head ? <Polygon points={head} fill={color} /> : null}
    </>
  );
}

export function PitchSurface({
  layout,
  width,
  height,
  children,
}: {
  layout: Layout;
  width: number;
  height: number;
  children?: React.ReactNode;
}) {
  const theme = useTheme();
  const compact = width < 120;
  const inset = compact ? Math.max(3, width * 0.05) : Math.max(10, width * 0.03);
  const lineWidth = compact ? 0.8 : 2;

  return (
    <>
      <Svg width={width} height={height}>
        <Rect x={0} y={0} width={width} height={height} fill={theme.pitch} />
        <Rect
          x={inset}
          y={inset}
          width={width - inset * 2}
          height={height - inset * 2}
          stroke={theme.pitchLine}
          strokeWidth={lineWidth}
          fill="none"
        />
        <Line
          x1={width / 2}
          y1={inset}
          x2={width / 2}
          y2={height - inset}
          stroke={theme.pitchLine}
          strokeWidth={lineWidth}
        />
        <Line
          x1={width * 0.25}
          y1={inset}
          x2={width * 0.25}
          y2={height - inset}
          stroke={theme.pitchLine}
          strokeWidth={compact ? 0.6 : 1.5}
          strokeDasharray={compact ? '2,3' : '5,7'}
        />
        <Line
          x1={width * 0.75}
          y1={inset}
          x2={width * 0.75}
          y2={height - inset}
          stroke={theme.pitchLine}
          strokeWidth={compact ? 0.6 : 1.5}
          strokeDasharray={compact ? '2,3' : '5,7'}
        />
        {layout.strokes.map((stroke) => (
          <StrokePath key={stroke.id} stroke={stroke} w={width} h={height} color={theme.stroke} />
        ))}
      </Svg>
      {children}
    </>
  );
}

export function positionFor(marker: Marker, width: number, height: number, size: number): ViewStyle {
  return {
    position: 'absolute',
    left: marker.x * width - size / 2,
    top: marker.y * height - size / 2,
  };
}

/** Read-only pitch. Used in the list rows and on the session screen. */
export function PitchView({ layout, style }: { layout: Layout; style?: ViewStyle }) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  };

  const dot = size.width < 120 ? Math.max(6, size.width * 0.1) : Math.max(16, size.width * 0.062);

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.surface,
        { aspectRatio: PITCH_ASPECT, backgroundColor: theme.pitch, borderColor: theme.separator },
        style,
      ]}>
      {size.width > 0 ? (
        <PitchSurface layout={layout} width={size.width} height={size.height}>
          {layout.markers.map((marker) => (
            <View key={marker.id} style={positionFor(marker, size.width, size.height, dot)}>
              <MarkerDot kind={marker.kind} size={dot} />
            </View>
          ))}
        </PitchSurface>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    width: '100%',
    borderRadius: radius.card,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
