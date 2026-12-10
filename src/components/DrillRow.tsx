import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '@/lib/theme';
import type { Drill } from '@/lib/types';
import { Court } from './Court';
import { T } from './ui';

/** Drill row inside a grouped list: court thumbnail, name, details. */
function DrillRowBase({
  drill,
  subtitle,
  right,
  onPress,
  onLongPress,
  fav,
  first,
  chevron = true,
  left,
}: {
  drill: Drill;
  subtitle: string;
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  fav?: boolean;
  first?: boolean;
  chevron?: boolean;
  left?: ReactNode;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.pressed : p.card }]}
    >
      {left}
      <View style={styles.thumb}>
        <Court scheme={drill.scheme} variant="thumb" />
      </View>
      <View style={[styles.body, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.separator }]}>
        <View style={{ flex: 1, gap: 1 }}>
          <T size={16} numberOfLines={2}>
            {drill.name}
          </T>
          <T size={14} color={p.secondary} numberOfLines={1}>
            {subtitle}
          </T>
        </View>
        {fav && <Ionicons name="star" size={15} color={p.star} accessibilityLabel="Preferito" />}
        {right}
        {chevron && !right && <Ionicons name="chevron-forward" size={18} color={p.tertiary} />}
      </View>
    </Pressable>
  );
}

export const DrillRow = memo(DrillRowBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 14 },
  thumb: { width: 64, height: 34, borderRadius: 9, overflow: 'hidden' },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 60, paddingVertical: 10, paddingRight: 14 },
});
