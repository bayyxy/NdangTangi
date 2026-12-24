// src/app/(tabs)/index.tsx
// Beranda NdangTangi: Jam Digital Presisi, Alarm Bangun Pagi, Briefing & Agenda Harian

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Animated,
  AccessibilityInfo,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useAlarmStore } from '../../store/alarmStore';
import { useTaskStore } from '../../store/taskStore';
import { Alarm } from '../../types/alarm';
import { DailyTask, PRIORITY_CONFIG, CATEGORY_LABELS } from '../../types/task';
import { LocationMeta, WeatherCurrent } from '../../types/briefing';
import { getCurrentUserLocation } from '../../services/locationService';
import { fetchWeatherMalang } from '../../services/briefingService';
import { formatTime, getTimeUntil, formatDaysSummary } from '../../utils/helpers';
import { COLORS, HIT_SLOP, RADIUS } from '../../constants/theme';

const PROFILE_PHOTO_KEY = '@ndangtangi_profile_photo_v1';

type TaskFilter = 'all' | 'pending' | 'completed';

function getWeatherIconName(code?: number): keyof typeof Ionicons.glyphMap {
  if (code === undefined) return 'partly-sunny-outline';
  if (code >= 71) return 'thunderstorm-outline';
  if (code >= 51) return 'rainy-outline';
  if (code >= 1 && code <= 3) return 'cloudy-outline';
  return 'sunny-outline';
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { alarms, toggleAlarm, removeAlarm, loadAlarms } = useAlarmStore();
  const {
    tasks,
    isLoading: isLoadingTasks,
    error: taskError,
    toggleTask,
    loadTasks,
  } = useTaskStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeFilter, setActiveFilter] = useState<TaskFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [weatherInfo, setWeatherInfo] = useState<{
    weather: WeatherCurrent;
    location: LocationMeta;
  } | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem(PROFILE_PHOTO_KEY).then((uri) => {
        setPhotoUri(uri);
      });
    }, [])
  );

  const loadWeather = useCallback(async () => {
    setLoadingWeather(true);
    try {
      const location = await getCurrentUserLocation();
      const weather = await fetchWeatherMalang(
        location.latitude,
        location.longitude,
        location.locationName
      );
      setWeatherInfo({ weather, location });
    } finally {
      setLoadingWeather(false);
    }
  }, []);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined)?.trim() ||
    user?.email?.split('@')[0] ||
    'Bayu Adi Nugroho';
  const displaySubtitle = user?.email || 'Informatika UMM';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!reduced) {
        fadeAnim.setValue(0);
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }).start();
      }
    });
  }, [fadeAnim]);

  useEffect(() => {
    loadAlarms();
    loadTasks();
    loadWeather();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [loadAlarms, loadTasks, loadWeather, user?.id]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadAlarms(), loadTasks(), loadWeather()]);
    setRefreshing(false);
  }, [loadAlarms, loadTasks, loadWeather]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;
  const pendingTasks = totalTasks - completedTasks;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const filteredTasks = tasks.filter((task) => {
    if (activeFilter === 'pending') return !task.completed;
    if (activeFilter === 'completed') return task.completed;
    return true;
  });

  const activeAlarms = alarms.filter((a) => a.enabled);
  const nextAlarm: Alarm | null =
    activeAlarms.length > 0
      ? [...activeAlarms].sort((a, b) => {
          const nowMins = currentTime.getHours() * 60 + currentTime.getMinutes();
          const aDiff = (a.hour * 60 + a.minute - nowMins + 1440) % 1440 || 1440;
          const bDiff = (b.hour * 60 + b.minute - nowMins + 1440) % 1440 || 1440;
          return aDiff - bDiff;
        })[0]
      : null;

  const handleDeleteAlarm = (alarm: Alarm) => {
    Alert.alert('Hapus Alarm', `Yakin hapus alarm ${formatTime(alarm.hour, alarm.minute)}?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => removeAlarm(alarm.id) },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.accentText}
          colors={[COLORS.accentText]}
        />
      }
    >
      <Animated.View style={{ opacity: fadeAnim }}>
        {/* Header Pengguna */}
        <View style={styles.topHeader}>
          <TouchableOpacity
            style={styles.userProfile}
            onPress={() => router.push('/(tabs)/profile')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Buka halaman profil pengguna"
          >
            <View style={styles.avatarCircle}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarGlyph}>{initials || 'NT'}</Text>
              )}
            </View>
            <View style={styles.userTextCol}>
              <Text style={styles.greetingTitle} numberOfLines={1}>
                Halo, {displayName}
              </Text>
              <Text style={styles.greetingSubtitle} numberOfLines={1}>
                {displaySubtitle}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Kartu Cuaca GPS Real-Time (Tepat di Atas Jam Sekarang) */}
        <View style={styles.weatherHeroCard}>
          <TouchableOpacity
            style={styles.weatherHeroMain}
            onPress={() => router.push('/briefing')}
            activeOpacity={0.82}
            accessibilityRole="button"
            accessibilityLabel="Buka detail briefing cuaca dan kesiapan pagi"
          >
            <View style={styles.weatherIconBox}>
              <Ionicons
                name={getWeatherIconName(weatherInfo?.weather.weatherCode)}
                size={22}
                color={COLORS.accentText}
              />
            </View>

            <View style={styles.weatherTextCol}>
              <View style={styles.weatherTopRow}>
                <Text style={styles.weatherLocationText} numberOfLines={1}>
                  {weatherInfo ? weatherInfo.location.locationName : 'Mendeteksi lokasi GPS...'}
                </Text>
                {weatherInfo ? (
                  <View
                    style={[
                      styles.weatherGpsPill,
                      weatherInfo.location.source === 'gps'
                        ? styles.weatherGpsPillLive
                        : styles.weatherGpsPillFallback,
                    ]}
                  >
                    <Text
                      style={[
                        styles.weatherGpsPillText,
                        {
                          color:
                            weatherInfo.location.source === 'gps'
                              ? COLORS.success
                              : COLORS.warning,
                        },
                      ]}
                    >
                      {weatherInfo.location.source === 'gps' ? 'GPS' : 'Default'}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.weatherCondText} numberOfLines={1}>
                {weatherInfo
                  ? `${weatherInfo.weather.conditionLabel} • Kelembaban ${weatherInfo.weather.humidity}%`
                  : 'Memuat prakiraan cuaca Open-Meteo'}
              </Text>
            </View>

            {weatherInfo ? (
              <View style={styles.weatherTempCol}>
                <Text style={styles.weatherTempText}>{weatherInfo.weather.temperature}°C</Text>
                <Text style={styles.weatherDetailHint}>Briefing ›</Text>
              </View>
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.weatherRefreshBtn}
            onPress={loadWeather}
            disabled={loadingWeather}
            activeOpacity={0.8}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel="Perbarui lokasi GPS dan cuaca"
          >
            {loadingWeather ? (
              <ActivityIndicator size="small" color={COLORS.accentText} />
            ) : (
              <Ionicons name="locate-outline" size={18} color={COLORS.accentText} />
            )}
          </TouchableOpacity>
        </View>

        {/* Hero Utama: Jam Digital Presisi + Progres Harian Terpadu */}
        <View style={styles.heroBand}>
          <View style={styles.heroMetaRow}>
            <Text style={styles.heroDateText}>
              {currentTime.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </Text>
            <Text style={styles.heroLocationText}>WIB</Text>
          </View>

          <View style={styles.clockRow}>
            <Text style={styles.clockHours}>
              {formatTime(currentTime.getHours(), currentTime.getMinutes())}
            </Text>
            <Text style={styles.clockSeconds}>
              :{String(currentTime.getSeconds()).padStart(2, '0')}
            </Text>
          </View>

          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>Progres agenda hari ini</Text>
              <Text style={styles.progressPercentText}>{progressPercent}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
            </View>
            <View style={styles.progressCountsRow}>
              <Text style={styles.progressCountItem}>
                <Text style={styles.progressCountStrong}>{completedTasks}</Text> selesai
              </Text>
              <Text style={styles.progressDividerDot}>•</Text>
              <Text style={styles.progressCountItem}>
                <Text style={styles.progressCountStrong}>{pendingTasks}</Text> tersisa
              </Text>
              <Text style={styles.progressDividerDot}>•</Text>
              <Text style={styles.progressCountItem}>
                <Text style={styles.progressCountStrong}>{totalTasks}</Text> total
              </Text>
            </View>
          </View>
        </View>

        {/* Bagian Alarm Bangun Pagi */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Text style={styles.sectionMainTitle}>Alarm Bangun Pagi</Text>
            <Text style={styles.sectionSubText}>
              {activeAlarms.length > 0
                ? `${activeAlarms.length} alarm aktif siap berdering`
                : 'Belum ada alarm aktif'}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/add-alarm')}
            activeOpacity={0.8}
            style={styles.sectionActionBtn}
            accessibilityRole="button"
            accessibilityLabel="Atur alarm baru"
          >
            <Ionicons name="add" size={16} color={COLORS.accentText} />
            <Text style={styles.sectionActionText}>Atur Alarm</Text>
          </TouchableOpacity>
        </View>

        {nextAlarm ? (
          <View style={[styles.alarmCard, nextAlarm.enabled && styles.alarmCardActive]}>
            <TouchableOpacity
              style={styles.alarmCardBody}
              onPress={() =>
                router.push({ pathname: '/add-alarm', params: { alarmId: nextAlarm.id } })
              }
              onLongPress={() => handleDeleteAlarm(nextAlarm)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`Edit alarm pukul ${formatTime(nextAlarm.hour, nextAlarm.minute)}`}
            >
              <View style={styles.alarmLeft}>
                <View style={styles.alarmTimeRow}>
                  <Text style={styles.alarmBigTime}>
                    {formatTime(nextAlarm.hour, nextAlarm.minute)}
                  </Text>
                  <Text style={styles.alarmCountdown}>
                    {getTimeUntil(nextAlarm.hour, nextAlarm.minute)}
                  </Text>
                </View>
                <Text style={styles.alarmLabelText} numberOfLines={1}>
                  {nextAlarm.label || 'Alarm Bangun Pagi'}
                </Text>
                <View style={styles.alarmMetaRow}>
                  <View style={styles.challengeChip}>
                    <Text style={styles.challengeChipText}>
                      Misi {nextAlarm.challenge.type} ({nextAlarm.challenge.difficulty})
                    </Text>
                  </View>
                  <Text style={styles.alarmDaysSummary}>
                    {formatDaysSummary(nextAlarm.repeatDays)}
                  </Text>
                </View>
              </View>
              <Switch
                value={nextAlarm.enabled}
                onValueChange={() => toggleAlarm(nextAlarm.id)}
                trackColor={{ false: COLORS.border, true: COLORS.accent }}
                thumbColor={COLORS.textPrimary}
                accessibilityLabel="Aktifkan atau nonaktifkan alarm"
              />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.emptyAlarmBox}>
            <Text style={styles.emptyAlarmTitle}>Belum ada alarm bangun pagi</Text>
            <Text style={styles.emptyAlarmSub}>
              Pasang alarm dengan tantangan motorik agar bangun tepat waktu sebelum kuliah.
            </Text>
            <TouchableOpacity
              style={styles.primaryCtaBtn}
              onPress={() => router.push('/add-alarm')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Pasang alarm sekarang"
            >
              <Text style={styles.primaryCtaText}>Pasang Alarm</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.alarmCard}>
          <TouchableOpacity
            style={styles.alarmCardBody}
            onPress={() => router.push('/demo5')}
            activeOpacity={0.85}
            accessibilityRole="button">
            <View style={styles.alarmLeft}>
              <Text style={styles.alarmLabelText}>Document</Text>
              <Text style={styles.alarmDaysSummary}>
                Pilih dokumen 
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.alarmCard}>
          <TouchableOpacity
            style={styles.alarmCardBody}
            onPress={() => router.push('/notifications')}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Buka Pusat Push Notification"
          >
            <View style={styles.alarmLeft}>
              <Text style={styles.alarmLabelText}>Push Notification</Text>
              <Text style={styles.alarmDaysSummary}>
                Notifikasi lokal, terjadwal &amp; token push perangkat
              </Text>
            </View>
            <Ionicons name="notifications-outline" size={22} color={COLORS.accentText} />
          </TouchableOpacity>
        </View>

        {/* Bagian Agenda Harian */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleWrap}>
            <Text style={styles.sectionMainTitle}>Agenda Hari Ini</Text>
            <Text style={styles.sectionSubText}>Tarik layar ke bawah untuk sinkronisasi cloud</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/add-task')}
            activeOpacity={0.8}
            style={styles.sectionActionBtn}
            accessibilityRole="button"
            accessibilityLabel="Tambah agenda tugas baru"
          >
            <Ionicons name="add" size={16} color={COLORS.accentText} />
            <Text style={styles.sectionActionText}>Tulis Tugas</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterTabsRow}>
          {(['all', 'pending', 'completed'] as TaskFilter[]).map((f) => {
            const active = activeFilter === f;
            const label =
              f === 'all'
                ? `Semua (${totalTasks})`
                : f === 'pending'
                  ? `Dikerjakan (${pendingTasks})`
                  : `Selesai (${completedTasks})`;
            return (
              <TouchableOpacity
                key={f}
                style={[styles.filterTab, active && styles.filterTabActive]}
                onPress={() => setActiveFilter(f)}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.filterTabText, active && styles.filterTabTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {taskError ? (
          <View style={styles.cloudErrorBox}>
            <View style={styles.cloudErrorHeader}>
              <Ionicons name="alert-circle-outline" size={18} color={COLORS.dangerText} />
              <Text style={styles.cloudErrorTitle}>Sinkronisasi cloud terganggu</Text>
            </View>
            <Text style={styles.cloudErrorDesc}>{taskError}</Text>
            <TouchableOpacity
              style={styles.cloudRetryBtn}
              onPress={loadTasks}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Coba muat ulang agenda"
            >
              <Text style={styles.cloudRetryText}>Coba Muat Ulang</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoadingTasks && tasks.length === 0 ? (
          <View style={styles.emptyTaskBox}>
            <ActivityIndicator size="small" color={COLORS.accentText} />
            <Text style={styles.loadingStateText}>Memuat agenda dari Supabase...</Text>
          </View>
        ) : filteredTasks.length === 0 ? (
          <View style={styles.emptyTaskBox}>
            <Text style={styles.emptyTaskTitle}>
              {totalTasks === 0
                ? 'Belum ada agenda hari ini'
                : 'Tidak ada agenda di kategori ini'}
            </Text>
            <Text style={styles.emptyTaskSub}>
              {totalTasks === 0
                ? 'Tambahkan jadwal kuliah, praktikum, atau tugas agar tersimpan di akun cloud kamu.'
                : 'Coba buka tab Semua atau tambahkan agenda baru.'}
            </Text>
            {totalTasks === 0 ? (
              <TouchableOpacity
                style={styles.primaryCtaBtn}
                onPress={() => router.push('/add-task')}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Tambah agenda pertama"
              >
                <Text style={styles.primaryCtaText}>Tambah Agenda</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.secondaryCtaBtn}
                onPress={() => setActiveFilter('all')}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Tampilkan semua agenda"
              >
                <Text style={styles.secondaryCtaText}>Lihat Semua Agenda</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.tasksList}>
            {filteredTasks.map((task: DailyTask) => {
              const p = PRIORITY_CONFIG[task.priority];
              return (
                <View
                  key={task.id}
                  style={[styles.taskCard, task.completed && styles.taskCardCompleted]}
                >
                  <TouchableOpacity
                    style={styles.taskBodyPressable}
                    onPress={() => router.push(`/task/${task.id}`)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Buka detail agenda ${task.title}`}
                  >
                    <View style={styles.taskTimeCol}>
                      <Text style={[styles.taskStartTime, task.completed && styles.textMuted]}>
                        {task.startTime}
                      </Text>
                      {task.endTime ? (
                        <Text style={styles.taskEndTime}>{task.endTime}</Text>
                      ) : null}
                    </View>
                    <View style={styles.taskDivider} />
                    <View style={styles.taskMainCol}>
                      <View style={styles.taskMetaRow}>
                        <View
                          style={[
                            styles.taskPriorityTag,
                            { backgroundColor: p.bg, borderColor: p.border },
                          ]}
                        >
                          <Text style={[styles.taskPriorityText, { color: p.color }]}>
                            {p.label}
                          </Text>
                        </View>
                        <Text style={styles.taskCategoryText}>
                          {CATEGORY_LABELS[task.category]}
                        </Text>
                      </View>
                      <Text
                        style={[styles.taskTitleText, task.completed && styles.taskTitleCompleted]}
                        numberOfLines={1}
                      >
                        {task.title}
                      </Text>
                      {task.description ? (
                        <Text style={styles.taskDescText} numberOfLines={1}>
                          {task.description}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.checkboxHitArea}
                    onPress={() => toggleTask(task.id)}
                    activeOpacity={0.7}
                    hitSlop={HIT_SLOP}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: task.completed }}
                    accessibilityLabel={`Tandai ${task.title} sebagai ${task.completed ? 'belum selesai' : 'selesai'}`}
                  >
                    <View style={[styles.checkboxBox, task.completed && styles.checkboxBoxDone]}>
                      {task.completed ? (
                        <Ionicons name="checkmark" size={16} color={COLORS.textOnAccent} />
                      ) : null}
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerAuthor}>Bayu Adi Nugroho</Text>
          <Text style={styles.footerNim}>NIM: 202410370110193</Text>
        </View>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 36,
  },
  topHeader: {
    marginBottom: 14,
  },
  userProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarGlyph: {
    color: COLORS.textOnAccent,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  userTextCol: {
    flex: 1,
  },
  greetingTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  greetingSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  heroBand: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 28,
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  heroDateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  heroLocationText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
  },
  clockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 18,
  },
  clockHours: {
    fontSize: 52,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  clockSeconds: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  progressSection: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  progressPercentText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 8,
    backgroundColor: COLORS.surfaceRecessed,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: 8,
    backgroundColor: COLORS.success,
    borderRadius: 4,
  },
  progressCountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressCountItem: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  progressCountStrong: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  progressDividerDot: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  sectionTitleWrap: {
    flex: 1,
  },
  sectionMainTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  sectionSubText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  sectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  sectionActionText: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '800',
  },
  alarmCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 24,
  },
  alarmCardActive: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.accent,
  },
  alarmCardBody: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  alarmLeft: {
    flex: 1,
  },
  alarmTimeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  alarmBigTime: {
    color: COLORS.textPrimary,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  alarmCountdown: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
  },
  alarmLabelText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  alarmMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  challengeChip: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.xs,
  },
  challengeChipText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  alarmDaysSummary: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyAlarmBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyAlarmTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyAlarmSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 6,
    marginBottom: 16,
  },
  primaryCtaBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingHorizontal: 20,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    color: COLORS.textOnAccent,
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryCtaBtn: {
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    borderRadius: RADIUS.md,
    paddingHorizontal: 18,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  secondaryCtaText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  weatherHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 10,
    marginBottom: 14,
    gap: 8,
  },
  weatherHeroMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    minHeight: 46,
  },
  weatherIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.accentSoft,
    borderWidth: 1,
    borderColor: COLORS.accentBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTextCol: {
    flex: 1,
    gap: 3,
  },
  weatherTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weatherLocationText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    flexShrink: 1,
  },
  weatherGpsPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  weatherGpsPillLive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  weatherGpsPillFallback: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  weatherGpsPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  weatherCondText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  weatherTempCol: {
    alignItems: 'flex-end',
  },
  weatherTempText: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  weatherDetailHint: {
    color: COLORS.accentText,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  weatherRefreshBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceRecessed,
    borderWidth: 1,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterTabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTabTextActive: {
    color: COLORS.textOnAccent,
    fontWeight: '800',
  },
  cloudErrorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 14,
  },
  cloudErrorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cloudErrorTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  cloudErrorDesc: {
    color: COLORS.dangerText,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  cloudRetryBtn: {
    alignSelf: 'flex-start',
    marginTop: 12,
    backgroundColor: COLORS.danger,
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
  },
  cloudRetryText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyTaskBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
  },
  loadingStateText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 12,
  },
  emptyTaskTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyTaskSub: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
    lineHeight: 19,
  },
  tasksList: {
    gap: 10,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 10,
  },
  taskCardCompleted: {
    opacity: 0.72,
  },
  taskBodyPressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
  },
  taskTimeCol: {
    width: 54,
    alignItems: 'flex-start',
  },
  taskStartTime: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  taskEndTime: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  textMuted: {
    color: COLORS.textMuted,
  },
  taskDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  taskMainCol: {
    flex: 1,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  taskPriorityTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
    borderWidth: 1,
  },
  taskPriorityText: {
    fontSize: 10,
    fontWeight: '800',
  },
  taskCategoryText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  taskTitleText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  taskDescText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  checkboxHitArea: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.borderInteractive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxDone: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  footer: {
    alignItems: 'center',
    marginTop: 32,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  footerAuthor: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  footerNim: {
    color: COLORS.accentText,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
});
