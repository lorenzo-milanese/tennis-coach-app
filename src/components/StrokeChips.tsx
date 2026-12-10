import { ScrollView, StyleSheet } from 'react-native';
import { Chip } from 'react-native-paper';

import { STROKES } from '@/lib/constants';

export function StrokeChips({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      {['Tutti', ...STROKES].map((c) => (
        <Chip key={c} mode="outlined" selected={c === value} showSelectedCheck={false} onPress={() => onChange(c)} style={c === value ? styles.on : undefined}>
          {c}
        </Chip>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  on: {},
});
