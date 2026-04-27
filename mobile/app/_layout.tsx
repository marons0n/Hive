import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { CustomToast } from '../components/CustomToast';

import { UserProvider } from '../contexts/UserContext';

import { PaperProvider } from 'react-native-paper';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: 'splash',
};

export default function RootLayout() {
  return (
    <UserProvider>
      <ThemeProvider value={DefaultTheme}>
        <PaperProvider>
          <Stack>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="splash" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="dark" />
          <CustomToast />
        </PaperProvider>
      </ThemeProvider>
    </UserProvider>
  );
}
