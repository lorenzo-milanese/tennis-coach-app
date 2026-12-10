import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Toast } from '@/components/ui';
import { DataProvider, ToastCtx, useData } from '@/lib/store';
import { darkTheme, lightTheme, usePalette } from '@/lib/theme';

function Root() {
  const { ready } = useData();
  const p = usePalette();
  if (!ready)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: p.bg }}>
        <ActivityIndicator color={p.tint} />
      </View>
    );
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'ios_from_right',
        contentStyle: { backgroundColor: p.bg },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="drill/edit" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="session/pick" options={{ animation: 'slide_from_bottom' }} />
    </Stack>
  );
}

export default function Layout() {
  const scheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const [msg, setMsg] = useState('');
  const [visible, setVisible] = useState(false);
  const toast = useCallback((m: string) => {
    setMsg(m);
    setVisible(true);
  }, []);
  const hide = useCallback(() => setVisible(false), []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={scheme === 'dark' ? darkTheme : lightTheme}>
        <ToastCtx.Provider value={toast}>
          <DataProvider>
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
            <Root />
            <Toast message={msg} visible={visible} onHide={hide} />
          </DataProvider>
        </ToastCtx.Provider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
