import { ScrollView, StyleSheet } from 'react-native';
import { Chip, useTheme } from 'react-native-paper';

import { STROKES } from '@/lib/constants';

export function StrokeChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const theme = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      {['Tutti', ...STROKES].map((c) => (
        <Chip key={c} mode="outlined" selected={c === value} showSelectedCheck={false} onPress={() => onChange(c)} style={c === value ? { backgroundColor: theme.colors.secondaryContainer, borderColor: theme.colors.secondaryContainer } : undefined}>
          {c}
        </Chip>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
});
