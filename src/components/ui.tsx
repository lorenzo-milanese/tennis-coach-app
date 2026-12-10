import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurTargetView, BlurView } from 'expo-blur';
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FONT, usePalette } from '@/lib/theme';

/** Apple-style (Liquid Glass) building blocks shared by every screen. */

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Weight = keyof typeof FONT;

export function T({
  size = 17,
  weight = 'regular',
  color,
  style,
  ...rest
}: TextProps & { size?: number; weight?: Weight; color?: string; style?: StyleProp<TextStyle> }) {
  const p = usePalette();
  return (
    <Text
      {...rest}
      style={[{ fontFamily: FONT[weight], fontSize: size, lineHeight: Math.round(size * 1.3), color: color ?? p.text, letterSpacing: size >= 20 ? -0.4 : -0.1 }, style]}
    />
  );
}

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color?: string }) {
  const p = usePalette();
  return <Ionicons name={name} size={size} color={color ?? p.tint} />;
}

/**
 * Glass needs to know what lies behind it to blur it on Android: a GlassScreen
 * wraps the content in a blur target and shows its overlay (floating bars and
 * buttons) on top. Glass outside a GlassScreen is drawn as frosted, without blur.
 */
const GlassCtx = createContext<RefObject<ComponentRef<typeof View> | null> | null>(null);

export function GlassScreen({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  const target = useRef<ComponentRef<typeof View> | null>(null);
  return (
    <View style={{ flex: 1 }}>
      <BlurTargetView ref={target} style={{ flex: 1 }}>
        {children}
      </BlurTargetView>
      <GlassCtx.Provider value={target}>{overlay}</GlassCtx.Provider>
    </View>
  );
}

export function Glass({
  radius,
  style,
  contentStyle,
  children,
}: {
  radius: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const p = usePalette();
  const target = useContext(GlassCtx);
  return (
    <View style={[styles.glassShadow, { borderRadius: radius }, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}>
        {target && (
          <BlurView
            blurTarget={target}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={p.dark ? 45 : 55}
            tint={p.dark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
        )}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: target ? p.glassTint : p.glassSolid }]} />
      </View>
      <View style={[{ flex: 1, borderRadius: radius, borderWidth: 1, borderColor: p.glassBorder }, contentStyle]}>{children}</View>
    </View>
  );
}

/** Round (icon) or capsule (text) glass button; prominent ones are filled with the tint. */
export function GlassButton({
  icon,
  label,
  onPress,
  prominent,
  disabled,
  accessibilityLabel,
  size = 44,
  iconColor,
}: {
  iconColor?: string;
  icon?: IconName;
  label?: string;
  onPress?: () => void;
  prominent?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  size?: number;
}) {
  const p = usePalette();
  const fg = prominent && !disabled ? p.onTint : disabled ? p.tertiary : p.text;
  const inner: StyleProp<ViewStyle> = [styles.gbtn, { paddingHorizontal: label ? 16 : 0 }];
  const content = (
    <>
      {icon && <Ionicons name={icon} size={label ? 20 : 22} color={!disabled && iconColor ? iconColor : fg} />}
      {!!label && (
        <T size={16} weight={prominent ? 'semibold' : 'medium'} color={fg} numberOfLines={1}>
          {label}
        </T>
      )}
    </>
  );
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => pressed && { opacity: 0.75, transform: [{ scale: 0.95 }] }}
    >
      {prominent ? (
        <View
          style={[
            styles.gbtnSolid,
            styles.tintShadow,
            { height: size, minWidth: size, paddingHorizontal: label ? 16 : 0, borderRadius: size / 2, backgroundColor: disabled ? p.fill : p.tint },
          ]}
        >
          {content}
        </View>
      ) : (
        <Glass radius={size / 2} style={{ height: size, minWidth: size }} contentStyle={inner}>
          {content}
        </Glass>
      )}
    </Pressable>
  );
}

/** Top bar: text or icon buttons on the sides, optional small centred title. */
export function NavBar({ left, title, right }: { left?: ReactNode; title?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.nav, { paddingTop: insets.top }]}>
      <View style={styles.navSide}>{left}</View>
      {!!title && (
        <View style={styles.navTitle} pointerEvents="none">
          <T weight="semibold" numberOfLines={1}>
            {title}
          </T>
        </View>
      )}
      <View style={[styles.navSide, { justifyContent: 'flex-end' }]}>{right}</View>
    </View>
  );
}

export function NavButton({
  label,
  icon,
  onPress,
  bold,
  disabled,
  accessibilityLabel,
  color,
}: {
  label?: string;
  icon?: IconName;
  onPress?: () => void;
  bold?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  color?: string;
}) {
  const p = usePalette();
  const c = disabled ? p.tertiary : (color ?? p.tint);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.4 }]}
    >
      {icon && (
        <Ionicons
          name={icon}
          size={!label ? 25 : icon === 'chevron-back' ? 28 : 22}
          color={c}
          style={label ? (icon === 'chevron-back' ? { marginLeft: -6 } : { marginRight: 5 }) : undefined}
        />
      )}
      {!!label && (
        <T weight={bold ? 'semibold' : 'regular'} color={c}>
          {label}
        </T>
      )}
    </Pressable>
  );
}

export function BackButton({ label = 'Indietro', onPress }: { label?: string; onPress: () => void }) {
  return <GlassButton icon="chevron-back" onPress={onPress} accessibilityLabel={`Torna a ${label}`} />;
}

/** Top bar floating over the content of a GlassScreen. */
export function FloatingNavBar(props: { left?: ReactNode; title?: string; right?: ReactNode }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }} pointerEvents="box-none">
      <NavBar {...props} />
    </View>
  );
}

/** Space at the bottom of a tab's list, so the last rows scroll above the floating tab bar. */
export function useTabBarSpace() {
  return useSafeAreaInsets().bottom + 104;
}

/** Space at the top of a scrolling list that sits under a FloatingNavBar. */
export function useNavBarHeight() {
  return useSafeAreaInsets().top + 60;
}

export function LargeTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  const p = usePalette();
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 2 }}>
      <T size={32} weight="bold" style={{ lineHeight: 38 }}>
        {children}
      </T>
      {!!sub && (
        <T size={15} color={p.secondary}>
          {sub}
        </T>
      )}
    </View>
  );
}

export function GroupHeader({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View style={[{ marginHorizontal: 34, marginTop: 24, marginBottom: 7 }, style]}>
      <T size={14} weight="semibold" color={p.secondary}>
        {children}
      </T>
    </View>
  );
}

export function GroupFooter({ children }: { children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ marginHorizontal: 34, marginTop: 7 }}>
      <T size={13} color={p.secondary}>
        {children}
      </T>
    </View>
  );
}

/** Inset grouped card; puts a hairline between its rows. */
export function Group({ children, inset = 18, style }: { children: ReactNode; inset?: number; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[{ marginHorizontal: 16, backgroundColor: p.card, borderRadius: 22, overflow: 'hidden' }, style]}>
      {items.map((child, i) => (
        <View key={child.key ?? i}>
          {i > 0 && <Separator inset={inset} />}
          {child}
        </View>
      ))}
    </View>
  );
}

export function Separator({ inset = 18 }: { inset?: number }) {
  const p = usePalette();
  return <View style={{ marginLeft: inset, height: StyleSheet.hairlineWidth, backgroundColor: p.separator }} />;
}

/** A row of a grouped list. */
export function Row({
  title,
  value,
  icon,
  chevron,
  check,
  onPress,
  tint,
  destructive,
  center,
  children,
  accessibilityLabel,
}: {
  title?: string;
  value?: string;
  icon?: IconName;
  chevron?: boolean;
  check?: boolean;
  onPress?: () => void;
  tint?: boolean;
  destructive?: boolean;
  center?: boolean;
  children?: ReactNode;
  accessibilityLabel?: string;
}) {
  const p = usePalette();
  const color = destructive ? p.destructive : tint ? p.tint : p.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={check !== undefined ? { selected: check } : undefined}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: p.pressed }]}
    >
      {icon && <Ionicons name={icon} size={22} color={destructive ? p.destructive : p.tint} />}
      {children ?? (
        <T style={{ flex: 1, textAlign: center ? 'center' : 'left' }} color={color} numberOfLines={2}>
          {title}
        </T>
      )}
      {!!value && (
        <T color={p.secondary} style={{ flexShrink: 1, textAlign: 'right' }} numberOfLines={2}>
          {value}
        </T>
      )}
      {check && <Ionicons name="checkmark" size={22} color={p.tint} />}
      {chevron && <Ionicons name="chevron-forward" size={18} color={p.tertiary} />}
    </Pressable>
  );
}

/** Text field that sits inside a Group. */
export function Field(props: TextInputProps & { label?: string }) {
  const p = usePalette();
  const { label, style, multiline, ...rest } = props;
  return (
    <View style={[styles.field, multiline && { alignItems: 'flex-start' }]}>
      {!!label && (
        <T style={{ width: 110, paddingTop: multiline ? 1 : 0 }} numberOfLines={1}>
          {label}
        </T>
      )}
      <TextInput
        placeholderTextColor={p.tertiary}
        selectionColor={p.tint}
        cursorColor={p.tint}
        multiline={multiline}
        {...rest}
        style={[
          { flex: 1, fontFamily: FONT.regular, fontSize: 17, color: p.text, padding: 0, minHeight: 24 },
          multiline && { minHeight: 110, textAlignVertical: 'top', lineHeight: 23 },
          style,
        ]}
      />
    </View>
  );
}

export function SearchField({ value, onChangeText }: { value: string; onChangeText: (t: string) => void }) {
  const p = usePalette();
  return (
    <View style={[styles.search, { backgroundColor: p.dark ? p.card : p.fill }]}>
      <Ionicons name="search" size={18} color={p.secondary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder="Cerca"
        placeholderTextColor={p.secondary}
        selectionColor={p.tint}
        cursorColor={p.tint}
        returnKeyType="search"
        style={{ flex: 1, fontFamily: FONT.regular, fontSize: 17, color: p.text, padding: 0 }}
      />
      {!!value && (
        <Pressable onPress={() => onChangeText('')} hitSlop={10} accessibilityLabel="Cancella la ricerca">
          <Ionicons name="close-circle" size={18} color={p.tertiary} />
        </Pressable>
      )}
    </View>
  );
}

/** Horizontal filter capsules. */
export function Capsules({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  const p = usePalette();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 10 }}
      keyboardShouldPersistTaps="handled"
    >
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [styles.capsule, { backgroundColor: on ? p.tint : p.card }, pressed && { opacity: 0.7 }]}
          >
            <T size={15} weight="medium" color={on ? p.onTint : p.text}>
              {o}
            </T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** iOS segmented control. */
export function Segmented<V extends string>({ options, value, onChange }: { options: V[]; value: V; onChange: (v: V) => void }) {
  const p = usePalette();
  return (
    <View style={[styles.segTrack, { backgroundColor: p.track }]}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            onPress={() => onChange(o)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.seg, on && [styles.segOn, { backgroundColor: p.thumb }]]}
          >
            <T size={13} weight={on ? 'semibold' : 'medium'} numberOfLines={1}>
              {o}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FilledButton({
  label,
  onPress,
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.filled, !disabled && styles.tintShadow, { backgroundColor: disabled ? p.fill : p.tint }, pressed && { opacity: 0.85 }, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={disabled ? p.tertiary : p.onTint} />}
      <T weight="semibold" color={disabled ? p.tertiary : p.onTint}>
        {label}
      </T>
    </Pressable>
  );
}

/** Bar fixed at the bottom of a screen (buttons or toolbar items). */
export function BottomBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        { backgroundColor: p.bar, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.barBorder, paddingTop: 8, paddingHorizontal: 16 },
        { paddingBottom: Math.max(insets.bottom, 10) },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export type SheetAction = { label: string; onPress: () => void; destructive?: boolean; icon?: IconName; checked?: boolean; note?: string };

/** Action sheet sliding from the bottom, with a separate Cancel button. */
export function ActionSheet({
  visible,
  title,
  message,
  actions,
  onCancel,
}: {
  visible: boolean;
  title?: string;
  message?: string;
  actions: SheetAction[];
  onCancel: () => void;
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay }]} onPress={onCancel} accessibilityLabel="Chiudi" />
      <View style={{ position: 'absolute', left: 8, right: 8, bottom: Math.max(insets.bottom, 8) + 4, gap: 8 }}>
        <View style={{ backgroundColor: p.card, borderRadius: 28, overflow: 'hidden', maxHeight: 460 }}>
          {(!!title || !!message) && (
            <View style={{ paddingHorizontal: 16, paddingVertical: 13, alignItems: 'center', gap: 2 }}>
              {!!title && (
                <T size={13} weight="semibold" color={p.secondary} style={{ textAlign: 'center' }}>
                  {title}
                </T>
              )}
              {!!message && (
                <T size={13} color={p.secondary} style={{ textAlign: 'center' }}>
                  {message}
                </T>
              )}
            </View>
          )}
          <ScrollView bounces={false}>
            {actions.map((a, i) => (
              <View key={`${i}-${a.label}`}>
                {(i > 0 || !!title || !!message) && <Separator inset={0} />}
                <Pressable
                  onPress={a.onPress}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.sheetBtn, pressed && { backgroundColor: p.pressed }]}
                >
                  {a.icon && <Ionicons name={a.icon} size={20} color={a.destructive ? p.destructive : p.tint} />}
                  <View style={{ alignItems: 'center' }}>
                    <T size={19} color={a.destructive ? p.destructive : p.tint} weight={a.checked ? 'semibold' : 'regular'} numberOfLines={1}>
                      {a.label}
                    </T>
                    {!!a.note && (
                      <T size={12} color={p.secondary} numberOfLines={1}>
                        {a.note}
                      </T>
                    )}
                  </View>
                  {a.checked && <Ionicons name="checkmark" size={20} color={p.tint} />}
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
        <Pressable
          onPress={onCancel}
          accessibilityRole="button"
          style={({ pressed }) => [styles.sheetBtn, { backgroundColor: pressed ? p.pressed : p.card, borderRadius: 28 }]}
        >
          <T size={19} weight="semibold" color={p.tint}>
            Annulla
          </T>
        </Pressable>
      </View>
    </Modal>
  );
}

export type AlertAction = { label: string; onPress: () => void; destructive?: boolean; bold?: boolean; disabled?: boolean };

/** Centred alert, with optional content (for example text fields). */
export function Alert({
  visible,
  title,
  message,
  children,
  actions,
  onDismiss,
}: {
  visible: boolean;
  title: string;
  message?: string;
  children?: ReactNode;
  actions: AlertAction[];
  onDismiss: () => void;
}) {
  const p = usePalette();
  const row = actions.length === 2;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: p.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
        <View style={{ width: 300, backgroundColor: p.dark ? '#2C2C2E' : '#F7F7F7', borderRadius: 28, overflow: 'hidden' }}>
          <View style={{ padding: 18, paddingBottom: 16, gap: 6, alignItems: 'center' }}>
            <T weight="semibold" style={{ textAlign: 'center' }}>
              {title}
            </T>
            {!!message && (
              <T size={14} style={{ textAlign: 'center', lineHeight: 19 }}>
                {message}
              </T>
            )}
            {children && <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 6 }}>{children}</View>}
          </View>
          <View style={{ flexDirection: row ? 'row' : 'column', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.separator }}>
            {actions.map((a, i) => (
              <Pressable
                key={a.label}
                onPress={a.onPress}
                disabled={a.disabled}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.alertBtn,
                  row ? { flex: 1 } : null,
                  i > 0 && (row ? { borderLeftWidth: StyleSheet.hairlineWidth } : { borderTopWidth: StyleSheet.hairlineWidth }),
                  { borderColor: p.separator },
                  pressed && { backgroundColor: p.pressed },
                ]}
              >
                <T weight={a.bold ? 'semibold' : 'regular'} color={a.disabled ? p.tertiary : a.destructive ? p.destructive : p.tint}>
                  {a.label}
                </T>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** Text field for alerts. */
export function AlertField(props: TextInputProps) {
  const p = usePalette();
  return (
    <TextInput
      placeholderTextColor={p.tertiary}
      selectionColor={p.tint}
      cursorColor={p.tint}
      {...props}
      style={[
        {
          fontFamily: FONT.regular,
          fontSize: 15,
          color: p.text,
          backgroundColor: p.dark ? '#1C1C1E' : '#FFFFFF',
          borderRadius: 12,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: p.separator,
          paddingHorizontal: 12,
          paddingVertical: 9,
        },
        props.style,
      ]}
    />
  );
}

/** Short message that appears above the bottom bar and fades away. */
export function Toast({ message, visible, onHide }: { message: string; visible: boolean; onHide: () => void }) {
  const [opacity] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!visible) return;
    opacity.setValue(0);
    Animated.sequence([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.delay(1700),
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(({ finished }) => finished && onHide());
  }, [visible, message, opacity, onHide]);
  if (!visible) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.toast, { opacity, bottom: insets.bottom + 96 }]}>
      <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
      <Text style={{ color: '#FFFFFF', fontFamily: FONT.medium, fontSize: 15 }}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  nav: { minHeight: 56, flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 14, paddingBottom: 4 },
  navSide: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 10 },
  navTitle: { position: 'absolute', left: 110, right: 110, bottom: 4, height: 48, alignItems: 'center', justifyContent: 'center' },
  gbtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  gbtnSolid: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  glassShadow: { elevation: 6, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  tintShadow: { elevation: 6, shadowColor: '#7A2A0E', shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  navBtn: { minHeight: 44, minWidth: 44, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18, paddingVertical: 13, minHeight: 48 },
  search: { marginHorizontal: 16, marginTop: 4, height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  capsule: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 19 },
  segTrack: { flexDirection: 'row', borderRadius: 18, padding: 3, height: 36 },
  seg: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 15, paddingHorizontal: 4 },
  segOn: { elevation: 2, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  filled: { height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  sheetBtn: { minHeight: 57, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
  alertBtn: { minHeight: 46, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(40,40,42,0.94)',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 22,
  },
});
