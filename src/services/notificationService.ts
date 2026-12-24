// src/services/notificationService.ts
// Modul 6: Layanan Notifikasi Lokal, Terjadwal, Remote Push Token & Deep Linking

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alarm } from '../types/alarm';
import { DailyTask } from '../types/task';

const ALARM_NOTIF_MAP_KEY = '@ndangtangi_alarm_notif_map_v1';
const TASK_NOTIF_MAP_KEY = '@ndangtangi_task_notif_map_v1';

export const DEFAULT_CHANNEL_ID = 'default';
export const ALARM_CHANNEL_ID = 'alarm';

export interface PushRegistrationResult {
  token: string | null;
  permissionStatus: string;
  isPhysicalDevice: boolean;
  error?: string;
}

// Konfigurasi perilaku notifikasi saat aplikasi berada di foreground (SDK 58)
export function configureForegroundNotificationHandler(): void {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Menyiapkan saluran notifikasi Android (wajib untuk Android 8.0+ / API 26+)
export async function setupNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: 'Pengingat & Info Umum',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF5500',
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
    name: 'Alarm Bangun Pagi',
    importance: AndroidImportance.MAX,
    vibrationPattern: [0, 500, 250, 500],
    lightColor: '#FF5500',
    sound: 'default',
  });
}

// Meminta izin notifikasi dan mengambil ExponentPushToken unik perangkat
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  if (Platform.OS === 'web') {
    return {
      token: null,
      permissionStatus: 'denied',
      isPhysicalDevice: false,
      error: 'Push notification tidak didukung di browser web.',
    };
  }

  // Android 13+ mewajibkan channel dibuat sebelum meminta izin notifikasi
  await setupNotificationChannels();

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return {
      token: null,
      permissionStatus: finalStatus,
      isPhysicalDevice: Device.isDevice,
      error: 'Izin notifikasi ditolak oleh pengguna.',
    };
  }

  if (!Device.isDevice) {
    return {
      token: null,
      permissionStatus: finalStatus,
      isPhysicalDevice: false,
      error:
        'Berjalan di emulator/simulator. Perangkat fisik diperlukan untuk mendapatkan ExponentPushToken.',
    };
  }

  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

    const pushTokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );

    return {
      token: pushTokenData.data,
      permissionStatus: finalStatus,
      isPhysicalDevice: true,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Gagal mengambil ExponentPushToken.';
    return {
      token: null,
      permissionStatus: finalStatus,
      isPhysicalDevice: true,
      error: message,
    };
  }
}

// Memastikan izin notifikasi lokal sebelum menjadwalkan
async function ensureLocalPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await setupNotificationChannels();
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// 1. Notifikasi lokal instan (trigger: null)
export async function triggerInstantNotification(
  title: string,
  body: string,
  data: Record<string, unknown> = {}
): Promise<string | null> {
  const allowed = await ensureLocalPermission();
  if (!allowed) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      data,
    },
    trigger: null,
  });
}

// 2. Notifikasi lokal tertunda (dalam hitungan detik)
export async function scheduleDelayedNotification(
  title: string,
  body: string,
  seconds: number,
  data: Record<string, unknown> = {}
): Promise<string | null> {
  const allowed = await ensureLocalPermission();
  if (!allowed) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, Math.round(seconds)),
      channelId: DEFAULT_CHANNEL_ID,
    },
  });
}

// 3. Notifikasi harian berulang pada jam & menit tertentu (Codelab 1)
export async function scheduleDailyReminder(
  title: string,
  body: string,
  hour: number,
  minute: number,
  data: Record<string, unknown> = {}
): Promise<string | null> {
  const allowed = await ensureLocalPermission();
  if (!allowed) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      data,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: DEFAULT_CHANNEL_ID,
    },
  });
}

// 4. Membatalkan satu notifikasi terjadwal tertentu berdasarkan ID (Codelab 2)
export async function cancelScheduledNotification(notificationId: string): Promise<void> {
  if (Platform.OS === 'web' || !notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Abaikan jika ID sudah tidak terdaftar di OS
  }
}

// 5. Membatalkan seluruh notifikasi terjadwal & membersihkan tray
export async function clearAllNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  await AsyncStorage.multiRemove([ALARM_NOTIF_MAP_KEY, TASK_NOTIF_MAP_KEY]);
}

// Helper penyimpanan peta ID (entityId -> notificationId)
async function readIdMap(storageKey: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function writeIdMap(
  storageKey: string,
  map: Record<string, string>
): Promise<void> {
  await AsyncStorage.setItem(storageKey, JSON.stringify(map));
}

// Integrasi Alarm: jadwalkan notifikasi harian untuk alarm aktif
export async function scheduleAlarmNotification(alarm: Alarm): Promise<string | null> {
  await cancelAlarmNotification(alarm.id);
  if (!alarm.enabled || Platform.OS === 'web') return null;

  const allowed = await ensureLocalPermission();
  if (!allowed) return null;

  const timeLabel = `${String(alarm.hour).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`;
  const notifId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Alarm ${timeLabel} • NdangTangi`,
      body: alarm.label || 'Waktunya bangun dan selesaikan misi alarm!',
      sound: 'default',
      data: {
        screen: '/(tabs)',
        alarmId: alarm.id,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: alarm.hour,
      minute: alarm.minute,
      channelId: ALARM_CHANNEL_ID,
    },
  });

  const map = await readIdMap(ALARM_NOTIF_MAP_KEY);
  map[alarm.id] = notifId;
  await writeIdMap(ALARM_NOTIF_MAP_KEY, map);
  return notifId;
}

export async function cancelAlarmNotification(alarmId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const map = await readIdMap(ALARM_NOTIF_MAP_KEY);
  const notifId = map[alarmId];
  if (notifId) {
    await cancelScheduledNotification(notifId);
    delete map[alarmId];
    await writeIdMap(ALARM_NOTIF_MAP_KEY, map);
  }
}

// Integrasi Daily Task: jadwalkan pengingat lokal & batalkan saat selesai/dihapus
export async function scheduleTaskReminder(task: DailyTask): Promise<string | null> {
  await cancelTaskReminder(task.id);
  if (!task.reminderEnabled || task.completed || Platform.OS === 'web') return null;

  const parts = task.startTime.split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return null;
  }

  const allowed = await ensureLocalPermission();
  if (!allowed) return null;

  const targetDate = new Date();
  targetDate.setHours(parts[0], parts[1], 0, 0);
  if (targetDate.getTime() <= Date.now()) {
    targetDate.setDate(targetDate.getDate() + 1);
  }

  const notifId = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Pengingat Agenda (${task.startTime})`,
      body: task.title,
      sound: 'default',
      data: {
        screen: `/task/${task.id}`,
        taskId: task.id,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: targetDate,
      channelId: DEFAULT_CHANNEL_ID,
    },
  });

  const map = await readIdMap(TASK_NOTIF_MAP_KEY);
  map[task.id] = notifId;
  await writeIdMap(TASK_NOTIF_MAP_KEY, map);
  return notifId;
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  const map = await readIdMap(TASK_NOTIF_MAP_KEY);
  const notifId = map[taskId];
  if (notifId) {
    await cancelScheduledNotification(notifId);
    delete map[taskId];
    await writeIdMap(TASK_NOTIF_MAP_KEY, map);
  }
}

// Codelab 3: Dispatcher perutean payload notifikasi ke layar yang sesuai
export function routeFromNotificationData(data: Record<string, unknown> | undefined): void {
  if (!data) {
    router.push('/(tabs)');
    return;
  }

  const rawScreen = typeof data.screen === 'string' ? data.screen.trim() : '';
  if (rawScreen.startsWith('/')) {
    router.push(rawScreen as never);
    return;
  }

  if (typeof data.taskId === 'string' && data.taskId.trim()) {
    router.push(`/task/${data.taskId.trim()}` as never);
    return;
  }

  if (typeof data.alarmId === 'string' && data.alarmId.trim()) {
    router.push({ pathname: '/add-alarm', params: { alarmId: data.alarmId.trim() } });
    return;
  }

  router.push('/(tabs)');
}
