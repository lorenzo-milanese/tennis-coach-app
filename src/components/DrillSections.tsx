import { useMemo, type ReactElement } from 'react';
import { SectionList, View } from 'react-native';

import { STROKES } from '@/lib/constants';
import { usePalette } from '@/lib/theme';
import type { Drill } from '@/lib/types';
import { GroupHeader, T } from './ui';

export function filterDrills(drills: Drill[], stroke: string, query: string) {
  const q = query.trim().toLowerCase();
  return drills.filter(
    (d) =>
      (stroke === 'Tutti' || d.stroke === stroke) &&
      (!q || `${d.name} ${d.description} ${d.stroke} ${d.goal}`.toLowerCase().includes(q)),
  );
}

/** Drill list grouped by stroke, one rounded card per stroke. */
export function DrillSections({
  drills,
  renderItem,
  header,
  footer,
  extra,
  bottomPad = 32,
}: {
  drills: Drill[];
  renderItem: (d: Drill, first: boolean) => ReactElement;
  header?: ReactElement;
  footer?: ReactElement;
  extra?: unknown;
  bottomPad?: number;
}) {
  const p = usePalette();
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
      renderItem={({ item, index, section }) => (
        <View
          style={{
            marginHorizontal: 16,
            overflow: 'hidden',
            borderTopLeftRadius: index === 0 ? 12 : 0,
            borderTopRightRadius: index === 0 ? 12 : 0,
            borderBottomLeftRadius: index === section.data.length - 1 ? 12 : 0,
            borderBottomRightRadius: index === section.data.length - 1 ? 12 : 0,
          }}
        >
          {renderItem(item, index === 0)}
        </View>
      )}
      renderSectionHeader={({ section }) => <GroupHeader style={{ marginTop: 18 }}>{section.title}</GroupHeader>}
      ListHeaderComponent={header}
      ListFooterComponent={footer}
      ListEmptyComponent={
        <View style={{ padding: 48 }}>
          <T color={p.secondary} style={{ textAlign: 'center' }}>
            Nessun esercizio trovato.
          </T>
        </View>
      }
      extraData={extra}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: bottomPad }}
    />
  );
}
