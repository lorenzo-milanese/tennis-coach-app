import { memo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, Text, TouchableRipple, useTheme } from 'react-native-paper';

import type { Drill } from '@/lib/types';
import { Court } from './Court';

function DrillRowBase({
  drill,
  subtitle,
  right,
  onPress,
  onLongPress,
  fav,
}: {
  drill: Drill;
  subtitle: string;
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  fav?: boolean;
}) {
  const theme = useTheme();
  return (
    <TouchableRipple onPress={onPress} onLongPress={onLongPress} accessibilityRole="button">
      <View style={styles.row}>
        <View style={styles.thumb}>
          <Court scheme={drill.scheme} variant="thumb" />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="bodyLarge" numberOfLines={2}>
            {drill.name}
          </Text>
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {fav && <Icon source="star" size={18} color={theme.colors.tertiary} />}
        {right}
      </View>
    </TouchableRipple>
  );
}

export const DrillRow = memo(DrillRowBase);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 16, paddingRight: 16, minHeight: 72, paddingVertical: 8 },
  thumb: { width: 72, height: 36, borderRadius: 6, overflow: 'hidden' },
});
