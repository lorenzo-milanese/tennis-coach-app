import { useMemo, type ReactElement } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { Divider, List, Text, useTheme } from 'react-native-paper';

import { STROKES } from '@/lib/constants';
import type { Drill } from '@/lib/types';

export function filterDrills(drills: Drill[], stroke: string, query: string) {
  const q = query.trim().toLowerCase();
  return drills.filter(
    (d) =>
      (stroke === 'Tutti' || d.stroke === stroke) &&
      (!q || `${d.name} ${d.description} ${d.stroke} ${d.goal}`.toLowerCase().includes(q)),
  );
}

/** Elenco di esercizi raggruppati per colpo, come nella web app. */
export function DrillSections({
  drills,
  renderItem,
  header,
  footer,
  extra,
  bottomPad = 96,
}: {
  drills: Drill[];
  renderItem: (d: Drill) => ReactElement;
  header?: ReactElement;
  footer?: ReactElement;
  extra?: unknown;
  bottomPad?: number;
}) {
  const theme = useTheme();
  const sections = useMemo(() => {
    const order = [...STROKES, ...new Set(drills.map((d) => d.stroke).filter((s) => !STROKES.includes(s)))];
    return order
      .map((title) => ({ title, data: drills.filter((d) => d.stroke === title) }))
      .filter((s) => s.data.length);
  }, [drills]);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(d) => d.id}
      renderItem={({ item }) => renderItem(item)}
      renderSectionHeader={({ section }) => <List.Subheader style={{ backgroundColor: theme.colors.background }}>{section.title}</List.Subheader>}
      ItemSeparatorComponent={() => <Divider style={{ marginLeft: 104 }} />}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
            Nessun esercizio trovato.
          </Text>
        </View>
      }
      extraData={extra}
      stickySectionHeadersEnabled
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: bottomPad }}
    />
  );
}

const styles = StyleSheet.create({ empty: { padding: 48 } });
