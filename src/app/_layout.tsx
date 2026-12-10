import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { useColorScheme, View } from 'react-native';
import { ActivityIndicator, PaperProvider, Snackbar } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DataProvider, ToastCtx, useData } from '@/lib/store';
import { darkTheme, lightTheme } from '@/lib/theme';

function Root() {
  const { ready } = useData();
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  if (!ready)
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator />
      </View>
    );
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: theme.colors.background },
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
  const theme = scheme === 'dark' ? darkTheme : lightTheme;
  const [msg, setMsg] = useState('');
  const [visible, setVisible] = useState(false);
  const toast = useCallback((m: string) => {
    setMsg(m);
    setVisible(true);
  }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <ToastCtx.Provider value={toast}>
          <DataProvider>
            <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
            <Root />
            <Snackbar visible={visible} onDismiss={() => setVisible(false)} duration={2000} wrapperStyle={{ bottom: 72 }}>
              {msg}
            </Snackbar>
          </DataProvider>
        </ToastCtx.Provider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
