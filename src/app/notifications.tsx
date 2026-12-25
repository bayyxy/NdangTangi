// src/app/notifications.tsx
// Modul 6: Pusat Push Notification — Lokal, Terjadwal, ExponentPushToken & Deep Linking

import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import {
  registerForPushNotificationsAsync,
  triggerInstantNotification,
  scheduleDelayedNotification,
  scheduleDailyReminder,
  cancelScheduledNotification,
  clearAllNotifications,
  routeFromNotificationData,
  sendRemotePushNotification,
  getCachedPushToken,
} from '../services/notificationService';
import { COLORS, RADIUS } from '../constants/theme';

interface ForegroundLog {
  title: string;
  body: string;
  data: Record<string, unknown>;
  receivedAt: string;
}

export default function NotificationsScreen() {
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<string>('belum dicek');
  const [pushError, setPushError] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);
  const [sendingRemote, setSendingRemote] = useState(false);
  const [copied, setCopied] = useState(false);

  const [lastNotifId, setLastNotifId] = useState<string | null>(null);
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [lastForeground, setLastForeground] = useState<ForegroundLog | null>(null);

  const refreshQueueCount = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      const list = await Notifications.getAllScheduledNotificationsAsync();
      setScheduledCount(list.length);
    } catch {
      setScheduledCount(0);
    }
  }, []);

  useEffect(() => {
    refreshQueueCount();
    getCachedPushToken().then((cached) => {
      if (cached) setExpoPushToken(cached);
    });
    if (Platform.OS === 'web') return;

    Notifications.getPermissionsAsync().then(({ status }) => {
      setPermissionStatus(status);
    });

    const sub = Notifications.addNotificationReceivedListener((notification) => {
      const { title, body, data } = notification.request.content;
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

      setLastForeground({
        title: title ?? '(Tanpa Judul)',
        body: body ?? '',
        data: (data as Record<string, unknown>) ?? {},
        receivedAt: timeStr,
      });
      refreshQueueCount();
    });

    return () => {
      sub.remove();
    };
  }, [refreshQueueCount]);

  const handleRegisterPush = async () => {
    if (registering) return;
    setRegistering(true);
    setPushError(null);
    setCopied(false);

    try {
      const result = await registerForPushNotificationsAsync();
      setPermissionStatus(result.permissionStatus);
      setExpoPushToken(result.token);
      if (result.error) {
        setPushError(result.error);
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleCopyToken = async () => {
    if (!expoPushToken) return;
    await Clipboard.setStringAsync(expoPushToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendRemotePush = async () => {
    if (!expoPushToken || sendingRemote) return;
    setSendingRemote(true);
    try {
      const res = await sendRemotePushNotification(
        expoPushToken,
        'NdangTangi • Remote Push Otomatis',
        'Dikirim langsung via Expo Push API! Ketuk untuk membuka Briefing.',
        { screen: '/briefing' }
      );
      Alert.alert(res.ok ? 'Terkirim' : 'Gagal', res.message);
    } finally {
      setSendingRemote(false);
    }
  };

  const handleInstant = async () => {
    if (Platform.OS === 'web') {
      Alert.alert(
        'Tidak Tersedia di Web',
        'Notifikasi lokal Expo hanya berjalan di perangkat Android atau iOS.'
      );
      return;
    }

    try {
      const id = await triggerInstantNotification(
        'NdangTangi • Notifikasi Instan',
        'Banner foreground aktif! Pengingat lokal berhasil dipicu.',
        { screen: '/(tabs)' }
      );
      if (!id) {
        Alert.alert('Izin Diperlukan', 'Aktifkan izin notifikasi di pengaturan HP terlebih dahulu.');
        return;
      }
      setLastNotifId(id);
      await refreshQueueCount();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim notifikasi lokal.';
      Alert.alert('Error Notifikasi', msg);
    }
  };

  const handleDelayed5s = async () => {
    const id = await scheduleDelayedNotification(
      'Pengingat Belajar (5 Detik)',
      'Ketuk notifikasi ini untuk langsung membuka Briefing Pagi.',
      5,
      { screen: '/briefing' }
    );
    if (!id) {
      Alert.alert('Izin Diperlukan', 'Aktifkan izin notifikasi di perangkat terlebih dahulu.');
      return;
    }
    setLastNotifId(id);
    await refreshQueueCount();
    Alert.alert(
      'Terjadwal (5 Detik)',
      `ID: ${id}\nCoba tutup atau minimalkan aplikasi untuk menguji background/cold-start tap!`
    );
  };

  const handleDailyReminder = async () => {
    const id = await scheduleDailyReminder(
      'Waktunya Kuliah Pagi! ⏰',
      'Cek jadwal tugas dan cuaca kampus hari ini di NdangTangi.',
      7,
      0,
      { screen: '/briefing' }
    );
    if (!id) {
      Alert.alert('Izin Diperlukan', 'Aktifkan izin notifikasi di perangkat terlebih dahulu.');
      return;
    }
    setLastNotifId(id);
    await refreshQueueCount();
    Alert.alert('Alarm Harian Terjadwal', `Notifikasi harian pukul 07:00 aktif (ID: ${id}).`);
  };

  const handleCancelLast = async () => {
    if (!lastNotifId) return;
    await cancelScheduledNotification(lastNotifId);
    setLastNotifId(null);
    await refreshQueueCount();
    Alert.alert('Dibatalkan', 'Notifikasi terjadwal terakhir berhasil dibatalkan.');
  };

  const handleClearAll = async () => {
    await clearAllNotifications();
    setLastNotifId(null);
    await refreshQueueCount();
    Alert.alert('Dibersihkan', 'Semua notifikasi terjadwal dan tray telah dihapus.');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Bagian 1: Notifikasi Lokal & Terjadwal */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>1. Notifikasi Lokal & Terjadwal</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{scheduledCount} antrean</Text>
          </View>
        </View>
        <Text style={styles.cardSub}>
          Uji notifikasi offline instan, timer tertunda 5 detik dengan payload deep-link, serta
          pengingat harian pukul 07:00.
        </Text>

        <View style={styles.btnStack}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={handleInstant}
            activeOpacity={0.85}
          >
            <Ionicons name="flash-outline" size={18} color={COLORS.textOnAccent} />
            <Text style={styles.primaryBtnText}>Kirim Notifikasi Sekarang</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleDelayed5s}
            activeOpacity={0.85}
          >
            <Ionicons name="time-outline" size={18} color={COLORS.textPrimary} />
            <Text style={styles.secondaryBtnText}>Jadwalkan 5 Detik (Deep Link Briefing)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={handleDailyReminder}
            activeOpacity={0.85}
          >
            <Ionicons name="repeat-outline" size={18} color={COLORS.textPrimary} />
            <Text style={styles.secondaryBtnText}>Jadwal Harian Pukul 07:00</Text>
          </TouchableOpacity>
        </View>

        {lastNotifId ? (
          <View style={styles.idBox}>
            <Text style={styles.idLabel}>ID Notifikasi Terakhir:</Text>
            <Text style={styles.idValue} numberOfLines={1}>
              {lastNotifId}
            </Text>
            <TouchableOpacity
              style={styles.cancelOneBtn}
              onPress={handleCancelLast}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelOneBtnText}>Batalkan ID Ini</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.dangerOutlineBtn}
          onPress={handleClearAll}
          activeOpacity={0.8}
        >
          <Ionicons name="trash-outline" size={16} color={COLORS.dangerText} />
          <Text style={styles.dangerOutlineText}>Batalkan & Bersihkan Semua Notifikasi</Text>
        </TouchableOpacity>
      </View>

      {/* Bagian 2: Remote Push & ExponentPushToken */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>2. Remote Push & Token Perangkat</Text>
          <View
            style={[
              styles.statusBadge,
              permissionStatus === 'granted' ? styles.badgeOk : styles.badgeWarn,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                { color: permissionStatus === 'granted' ? COLORS.success : COLORS.warning },
              ]}
            >
              Izin: {permissionStatus}
            </Text>
          </View>
        </View>

        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Tipe Perangkat</Text>
            <Text style={styles.metaValue}>
              {Device.isDevice ? 'Perangkat Fisik' : 'Emulator / Simulator'}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Platform</Text>
            <Text style={styles.metaValue}>{Platform.OS.toUpperCase()}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, registering && styles.btnDisabled]}
          onPress={handleRegisterPush}
          disabled={registering}
          activeOpacity={0.85}
        >
          {registering ? (
            <ActivityIndicator size="small" color={COLORS.textOnAccent} />
          ) : (
            <>
              <Ionicons name="key-outline" size={18} color={COLORS.textOnAccent} />
              <Text style={styles.primaryBtnText}>Daftar & Ambil ExponentPushToken</Text>
            </>
          )}
        </TouchableOpacity>

        {expoPushToken ? (
          <View style={styles.tokenBox}>
            <Text style={styles.tokenLabel}>ExponentPushToken:</Text>
            <Text style={styles.tokenValue} selectable>
              {expoPushToken}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={handleCopyToken}
                activeOpacity={0.85}
              >
                <Ionicons
                  name={copied ? 'checkmark-outline' : 'copy-outline'}
                  size={16}
                  color={COLORS.accentText}
                />
                <Text style={styles.copyBtnText}>
                  {copied ? 'Token Tersalin!' : 'Salin Token'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.copyBtn, sendingRemote && styles.btnDisabled]}
                onPress={handleSendRemotePush}
                disabled={sendingRemote}
                activeOpacity={0.85}
              >
                <Ionicons name="paper-plane-outline" size={16} color={COLORS.accentText} />
                <Text style={styles.copyBtnText}>
                  {sendingRemote ? 'Mengirim...' : 'Kirim Remote Push Langsung'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {pushError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={COLORS.dangerText} />
            <Text style={styles.errorText}>{pushError}</Text>
          </View>
        ) : null}

        <Text style={styles.helperNote}>
          Uji pengiriman jarak jauh melalui expo.dev/notifications atau HTTP POST ke
          exp.host/--/api/v2/push/send dengan payload {'{ "screen": "/briefing" }'}.
        </Text>
      </View>

      {/* Bagian 3: Receiver Foreground & Uji Deep Linking */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>3. Listener Foreground & Deep Linking</Text>
        <Text style={styles.cardSub}>
          Notifikasi yang masuk saat aplikasi terbuka akan tercatat di sini beserta payload datanya.
        </Text>

        {lastForeground ? (
          <View style={styles.logBox}>
            <Text style={styles.logTime}>Diterima pukul {lastForeground.receivedAt}</Text>
            <Text style={styles.logTitle}>{lastForeground.title}</Text>
            <Text style={styles.logBody}>{lastForeground.body}</Text>
            <Text style={styles.logJson}>{JSON.stringify(lastForeground.data, null, 2)}</Text>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => routeFromNotificationData(lastForeground.data)}
              activeOpacity={0.85}
            >
              <Ionicons name="navigate-outline" size={16} color={COLORS.textPrimary} />
              <Text style={styles.secondaryBtnText}>Jalankan Routing Payload Ini</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyLogBox}>
            <Text style={styles.emptyLogText}>
              Belum ada notifikasi masuk saat layar ini dibuka. Coba tekan &quot;Kirim Notifikasi
              Sekarang&quot; di atas.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 40, gap: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    flex: 1,
  },
  cardSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 14,
  },
  countPill: {
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  countPillText: {
    color: COLORS.accentText,
    fontSize: 11,
    fontWeight: '700',
  },
  btnStack: { gap: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  btnDisabled: { opacity: 0.7 },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  idBox: {
    marginTop: 14,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
    gap: 6,
  },
  idLabel: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  idValue: { color: COLORS.textPrimary, fontSize: 12, fontFamily: 'monospace' },
  cancelOneBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  cancelOneBtnText: { color: COLORS.warning, fontSize: 12, fontWeight: '700' },
  dangerOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    minHeight: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  dangerOutlineText: { color: COLORS.dangerText, fontSize: 12, fontWeight: '700' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  badgeOk: { backgroundColor: COLORS.successSoft, borderColor: COLORS.successBorder },
  badgeWarn: { backgroundColor: COLORS.warningSoft, borderColor: COLORS.warningBorder },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  metaList: { gap: 8, marginBottom: 14 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaLabel: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '600' },
  metaValue: { color: COLORS.textPrimary, fontSize: 12, fontWeight: '700' },
  tokenBox: {
    marginTop: 14,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.sm,
    padding: 12,
    gap: 8,
  },
  tokenLabel: { color: COLORS.success, fontSize: 11, fontWeight: '800' },
  tokenValue: { color: COLORS.textPrimary, fontSize: 12, fontFamily: 'monospace' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.xs,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  copyBtnText: { color: COLORS.accentText, fontSize: 12, fontWeight: '700' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.sm,
    padding: 10,
  },
  errorText: { flex: 1, color: COLORS.dangerText, fontSize: 12, fontWeight: '600' },
  helperNote: {
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 12,
  },
  logBox: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 12,
    gap: 6,
  },
  logTime: { color: COLORS.accentText, fontSize: 11, fontWeight: '700' },
  logTitle: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '800' },
  logBody: { color: COLORS.textSecondary, fontSize: 12 },
  logJson: {
    color: COLORS.info,
    fontSize: 11,
    fontFamily: 'monospace',
    backgroundColor: COLORS.bg,
    padding: 8,
    borderRadius: RADIUS.xs,
    marginVertical: 4,
  },
  emptyLogBox: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    padding: 14,
  },
  emptyLogText: {
    color: COLORS.textMuted,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
