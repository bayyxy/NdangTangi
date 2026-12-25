import { GestureHandlerRootView } from 'react-native-gesture-handler';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  ActivityIndicator,
  Text,
  StyleSheet,
  AppState,
  Platform,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Stack, router, useSegments } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { useAlarmStore } from '../store/alarmStore';
import { RepeatDay } from '../types/alarm';
import BiometricLockScreen from '../components/BiometricLockScreen';
import {
  authenticateWithBiometrics,
  getBiometricCapabilities,
  getBiometricLockEnabled,
  subscribeBiometricPreference,
} from '../services/biometricService';
import {
  configureForegroundNotificationHandler,
  routeFromNotificationData,
  setupNotificationChannels,
  syncPushTokenOnLogin,
} from '../services/notificationService';

// Konfigurasi handler notifikasi foreground di top-level (Modul 6)
configureForegroundNotificationHandler();

const DAY_INDEX_MAP: RepeatDay[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function RootLayoutNav() {
  const { session, user, isLoading, signOut } = useAuth();
  const segments = useSegments(); // Deteksi segmen rute aktif
  const { activeAlarm, setActiveAlarm, loadAlarms } = useAlarmStore();
  const lastTriggered = useRef<string>('');
  const wasAlarmActive = useRef<boolean>(false);

  // State gerbang kunci biometrik (expo-local-authentication)
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isBiometricLocked, setIsBiometricLocked] = useState(false);
  const [biometricLabel, setBiometricLabel] = useState('Biometrik');
  const [unlocking, setUnlocking] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');
  const isPromptingRef = useRef(false);
  const initialLockCheckedRef = useRef(false);
  const lastHandledResponseIdRef = useRef<string | null>(null);
  const lastNotificationResponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    let mounted = true;
    Promise.all([getBiometricLockEnabled(), getBiometricCapabilities()]).then(([enabled, cap]) => {
      if (!mounted) return;
      setBiometricEnabled(enabled);
      setBiometricLabel(cap.primaryLabel);
      if (enabled && session && !initialLockCheckedRef.current) {
        initialLockCheckedRef.current = true;
        setIsBiometricLocked(true);
      }
    });

    const unsub = subscribeBiometricPreference((enabled) => {
      setBiometricEnabled(enabled);
      if (!enabled) {
        setIsBiometricLocked(false);
        setLockError(null);
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [session]);

  useEffect(() => {
    if (!session) {
      setIsBiometricLocked(false);
      setLockError(null);
      initialLockCheckedRef.current = false;
    }
  }, [session]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      // Hanya kunci ulang saat benar-benar kembali dari background (bukan inactive dari dialog biometrik)
      if (
        prevState === 'background' &&
        nextState === 'active' &&
        biometricEnabled &&
        session &&
        !isPromptingRef.current
      ) {
        setLockError(null);
        setIsBiometricLocked(true);
      }
    });

    return () => sub.remove();
  }, [biometricEnabled, session]);

  const handleBiometricUnlock = useCallback(async () => {
    if (isPromptingRef.current) return;
    isPromptingRef.current = true;
    setUnlocking(true);
    setLockError(null);
    try {
      const result = await authenticateWithBiometrics(
        'Verifikasi identitas untuk membuka NdangTangi'
      );
      if (result.success) {
        setIsBiometricLocked(false);
      } else {
        setLockError(result.message);
      }
    } finally {
      setUnlocking(false);
      isPromptingRef.current = false;
    }
  }, []);

  const handleLockSignOutFallback = useCallback(async () => {
    setIsBiometricLocked(false);
    setLockError(null);
    await signOut();
  }, [signOut]);

  // [NOTIFIKASI] Auto-sync token push saat sesi login aktif
  useEffect(() => {
    if (Platform.OS === 'web' || isLoading || !session) return;
    void syncPushTokenOnLogin();
  }, [session, isLoading]);

  // [NOTIFIKASI] Listener Foreground, Background Tap & Cold-Start (Modul 6)
  useEffect(() => {
    if (Platform.OS === 'web') return;
    setupNotificationChannels();

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      if (__DEV__) {
        console.log(
          '[Notification Foreground]:',
          notification.request.content.title,
          notification.request.content.data
        );
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const id = response.notification.request.identifier;
      if (lastHandledResponseIdRef.current === id) return;
      lastHandledResponseIdRef.current = id;

      if (!session || isLoading) return;
      const data = response.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      routeFromNotificationData(data);
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [session, isLoading]);

  // Penanganan Cold-Start saat aplikasi dibuka dari ketukan notifikasi ketika mati total
  useEffect(() => {
    if (Platform.OS === 'web' || isLoading || !session || !lastNotificationResponse) return;

    const id = lastNotificationResponse.notification.request.identifier;
    if (lastHandledResponseIdRef.current === id) return;
    lastHandledResponseIdRef.current = id;

    if (
      lastNotificationResponse.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER
    ) {
      const data = lastNotificationResponse.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      routeFromNotificationData(data);
    }
  }, [lastNotificationResponse, isLoading, session]);

  // [ROUTE GUARD] Lindungi rute berdasarkan status sesi
  useEffect(() => {
    if (isLoading) return; // Tunggu cek token selesai 

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login'); // Belum login -> paksa ke login
    } else if (session && inAuthGroup) {
      router.replace('/(tabs)'); // Sudah login -> langsung ke beranda
    }
  }, [session, isLoading, segments]);

  useEffect(() => {
    loadAlarms();

    const interval = setInterval(() => {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      const todayKey = DAY_INDEX_MAP[now.getDay()];
      const timeStr = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${h}:${m}`;

      const activeStore = useAlarmStore.getState().activeAlarm;
      if (!activeStore && lastTriggered.current !== timeStr) {
        const allAlarms = useAlarmStore.getState().alarms;
        const matching = allAlarms.find(
          (a) =>
            a.enabled &&
            a.hour === h &&
            a.minute === m &&
            (a.repeatDays.length === 0 || a.repeatDays.includes(todayKey))
        );

        if (matching) {
          lastTriggered.current = timeStr;
          setActiveAlarm({ alarmId: matching.id, triggeredAt: Date.now() });
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [loadAlarms, setActiveAlarm]);

  useEffect(() => {
    if (isLoading || !session) return;

    if (activeAlarm && !wasAlarmActive.current) {
      wasAlarmActive.current = true;
      if (segments[0] !== 'alarm-ringing') {
        router.push('/alarm-ringing');
      }
    } else if (!activeAlarm && wasAlarmActive.current) {
      wasAlarmActive.current = false;
    }
  }, [activeAlarm, isLoading, session, segments]);

  // [LOADING SHIELD] Tampilkan spinner saat membaca token SecureStore
  if (isLoading) {
    return (
      <View style={styles.splashLoading}>
        <ActivityIndicator size="large" color="#FF5500" />
        <Text style={styles.splashText}>Memverifikasi sesi aman...</Text>
      </View>
    );
  }

  return (
    <View style={styles.rootContainer}>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0B0C10' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#0B0C10' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />

        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-alarm"
          options={{ title: 'Atur Alarm', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="add-task"
          options={{ title: 'Tambah Agenda Tugas', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="task/[id]"
          options={{ title: 'Detail Agenda', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="alarm-ringing"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="briefing/index"
          options={{ title: 'Briefing & Cuaca Pagi', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="briefing/[id]"
          options={{ title: 'Detail Kesiapan Pagi', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="demo5"
          options={{ title: 'Document Picker', headerBackTitle: 'Kembali' }}
        />
        <Stack.Screen
          name="notifications"
          options={{ title: 'Push Notification', headerBackTitle: 'Kembali' }}
        />
      </Stack>

      {session && isBiometricLocked && !activeAlarm ? (
        <BiometricLockScreen
          userEmail={user?.email}
          biometricLabel={biometricLabel}
          authenticating={unlocking}
          errorMessage={lockError}
          onUnlock={handleBiometricUnlock}
          onSignOutFallback={handleLockSignOutFallback}
        />
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {/* [AUTH PROVIDER] Bungkus seluruh rute dengan status sesi global */}
        <AuthProvider>
          <StatusBar style="light" />
          <RootLayoutNav />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#0B0C10',
  },
  splashLoading: {
    flex: 1,
    backgroundColor: '#0B0C10',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  splashText: {
    color: '#8E97A8',
    fontSize: 13,
    fontWeight: '600',
  },
});
